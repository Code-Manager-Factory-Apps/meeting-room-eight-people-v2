import * as THREE from 'three';

/**
 * Builds the view beyond the meeting-room window wall.  The near garden lives
 * just outside the glass (negative Z); the apartment block and evening sky
 * sit well behind it so the view still reads as a third-floor courtyard.
 */
export function buildExterior(scene) {
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'Dusk courtyard and neighbouring building';

  const mats = makeMaterials();
  addSky(exteriorGroup);
  addCourtyardGround(exteriorGroup, mats);
  addNeighbourBuilding(exteriorGroup, mats);
  addCourtyardLighting(exteriorGroup, mats);
  addTerrace(exteriorGroup, mats, -2.15, -7.45, 0.25);
  addTerrace(exteriorGroup, mats, 2.45, -8.35, -0.2);
  addTree(exteriorGroup, mats, -5.15, -7.25, 2.15, 5.2);
  addTree(exteriorGroup, mats, 5.35, -6.8, 2.05, 5.7);
  addTree(exteriorGroup, mats, 0.05, -10.15, 1.65, 4.65);
  addPlantersAndShrubs(exteriorGroup, mats);
  addDistantCourtyardDetails(exteriorGroup, mats);

  scene.add(exteriorGroup);
  return { exteriorGroup };
}

function makeMaterials() {
  const standard = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({
    color, roughness, ...extra,
  });
  return {
    ground: standard('#343846', 0.96),
    path: standard('#56515a', 0.9),
    pathAlt: standard('#625a60', 0.93),
    grass: standard('#293b38', 1),
    soil: standard('#29272b', 1),
    concrete: standard('#414451', 0.92),
    concreteLight: standard('#686773', 0.82),
    facade: standard('#303646', 0.92),
    facadeAlt: standard('#39404e', 0.91),
    darkMetal: standard('#171f2b', 0.55, { metalness: 0.55 }),
    metal: standard('#535965', 0.42, { metalness: 0.72 }),
    wood: standard('#694a3c', 0.75),
    woodLight: standard('#8b624a', 0.7),
    leafDark: standard('#263b35', 0.98),
    leafMid: standard('#365047', 0.97),
    leafLight: standard('#4d6251', 0.97),
    leafWarm: standard('#6b6351', 0.97),
    trunk: standard('#40352f', 1),
    ceramic: standard('#5b5657', 0.9),
    glass: standard('#182a3b', 0.22, { metalness: 0.15, emissive: '#0a1725', emissiveIntensity: 0.22 }),
    windowWarm: new THREE.MeshStandardMaterial({
      color: '#ffc987', roughness: 0.38, emissive: '#ff9d49', emissiveIntensity: 1.18,
    }),
    windowSoft: new THREE.MeshStandardMaterial({
      color: '#f4c98f', roughness: 0.45, emissive: '#d7803b', emissiveIntensity: 0.72,
    }),
    windowCool: new THREE.MeshStandardMaterial({
      color: '#8394a7', roughness: 0.42, emissive: '#42607d', emissiveIntensity: 0.28,
    }),
    lampGlass: new THREE.MeshStandardMaterial({
      color: '#ffe2a8', roughness: 0.25, emissive: '#ffad4c', emissiveIntensity: 2.7,
    }),
    lampMetal: standard('#2a2930', 0.48, { metalness: 0.65 }),
    planter: standard('#55515a', 0.87),
    planterLip: standard('#777078', 0.8),
  };
}

function addSky(parent) {
  const skyGeometry = new THREE.SphereGeometry(58, 64, 40);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new THREE.Color('#172345') },
      upper: { value: new THREE.Color('#343e68') },
      middle: { value: new THREE.Color('#74718b') },
      horizon: { value: new THREE.Color('#d28c80') },
      glow: { value: new THREE.Color('#f3b08a') },
      sunsetDir: { value: new THREE.Vector3(-0.58, 0.15, 0.80).normalize() },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 zenith;
      uniform vec3 upper;
      uniform vec3 middle;
      uniform vec3 horizon;
      uniform vec3 glow;
      uniform vec3 sunsetDir;
      varying vec3 vDirection;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float h = clamp(vDirection.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = mix(horizon, middle, smoothstep(0.03, 0.25, h));
        c = mix(c, upper, smoothstep(0.25, 0.58, h));
        c = mix(c, zenith, smoothstep(0.58, 0.98, h));
        float sun = pow(max(dot(normalize(vDirection), normalize(sunsetDir)), 0.0), 22.0);
        float halo = pow(max(dot(normalize(vDirection), normalize(sunsetDir)), 0.0), 4.5);
        c = mix(c, glow, clamp(halo * 0.54 + sun * 0.55, 0.0, 0.68));
        vec2 cloudUv = vec2(atan(vDirection.z, vDirection.x) * 2.1, h * 18.0);
        float clouds = noise(cloudUv + vec2(noise(cloudUv * 0.42) * 0.8, 0.0));
        float cloudBand = smoothstep(0.37, 0.73, clouds) * (1.0 - smoothstep(0.24, 0.67, h));
        c = mix(c, vec3(0.69, 0.56, 0.62), cloudBand * 0.19);
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.name = 'Procedural violet and peach dusk sky';
  sky.position.set(0, -5, -12);
  sky.renderOrder = -10;
  parent.add(sky);

  // A soft low sun glow is painted into the sky dome shader; these tiny,
  // restrained stars only become visible in the darker upper portion.
  const starMaterial = new THREE.MeshBasicMaterial({ color: '#e5d9d4', transparent: true, opacity: 0.42 });
  const starGeo = new THREE.SphereGeometry(0.025, 5, 4);
  for (let i = 0; i < 32; i += 1) {
    const theta = 0.35 + ((i * 37) % 100) / 100 * 1.0;
    const phi = ((i * 61) % 100) / 100 * Math.PI * 2;
    const p = new THREE.Vector3(
      42 * Math.sin(theta) * Math.cos(phi),
      42 * Math.cos(theta),
      -12 + 42 * Math.sin(theta) * Math.sin(phi),
    );
    if (p.y < 8) continue;
    const star = new THREE.Mesh(starGeo, starMaterial);
    star.position.copy(p);
    parent.add(star);
  }
}

function addCourtyardGround(parent, m) {
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), m.ground);
  slab.rotation.x = -Math.PI / 2;
  slab.position.set(0, -0.075, -13.1);
  slab.receiveShadow = true;
  slab.name = 'Courtyard paving beyond window wall';
  parent.add(slab);

  // Broad inset walking surface with large, subtly varied stone joints.
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 5.1), m.path);
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(0, -0.035, -7.35);
  walk.receiveShadow = true;
  parent.add(walk);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 11; col += 1) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.61, 0.025, 1.63), (row + col) % 4 === 0 ? m.pathAlt : m.path);
      tile.position.set(-8.1 + col * 1.64 + (row % 2) * 0.18, -0.018, -9.0 + row * 1.7);
      tile.receiveShadow = true;
      parent.add(tile);
    }
  }

  // Narrow grass borders soften the hard paving and ground the planted beds.
  for (const x of [-7.0, 7.0]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 8.6), m.grass);
    bed.position.set(x, 0.0, -8.5);
    bed.receiveShadow = true;
    parent.add(bed);
    const edging = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 8.8), m.concreteLight);
    edging.position.set(x + (x < 0 ? 1.28 : -1.28), 0.035, -8.5);
    parent.add(edging);
  }
}

function addNeighbourBuilding(parent, m) {
  const building = new THREE.Group();
  building.name = 'Five-storey neighbouring courtyard facade';
  const width = 17.8;
  const height = 13.7;
  const frontZ = -16.6;
  const baseY = -0.05;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.78), m.facade);
  body.position.set(0.15, baseY + height / 2, frontZ - 0.36);
  body.castShadow = true;
  body.receiveShadow = true;
  building.add(body);

  // Horizontal floor bands and end piers articulate the full facade.
  for (let level = 0; level <= 5; level += 1) {
    const y = baseY + 0.35 + level * 2.48;
    const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, 0.16, 0.98), level % 2 ? m.concrete : m.concreteLight);
    band.position.set(0.15, y, frontZ - 0.04);
    band.castShadow = true;
    building.add(band);
  }
  for (let pier = 0; pier <= 9; pier += 1) {
    const x = -8.65 + pier * 1.96;
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.13, height - 0.6, 0.28), pier % 2 ? m.facadeAlt : m.concrete);
    column.position.set(x, baseY + height / 2, frontZ + 0.12);
    building.add(column);
  }

  const windowWidths = [1.12, 1.26, 1.13, 1.32, 1.18, 1.24, 1.1, 1.27];
  for (let floor = 0; floor < 5; floor += 1) {
    const y = 0.58 + floor * 2.48;
    for (let bay = 0; bay < 8; bay += 1) {
      const x = -7.75 + bay * 2.22;
      const w = windowWidths[bay];
      const lit = ((floor * 7 + bay * 5 + 2) % 9) < 6;
      const glassMat = lit ? (((floor + bay) % 3 === 0) ? m.windowSoft : m.windowWarm) : m.windowCool;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.57), glassMat);
      pane.position.set(x, y + 0.35, frontZ + 0.132);
      pane.name = lit ? 'Warm occupied apartment window' : 'Cool dusk-reflecting apartment window';
      building.add(pane);

      const frameZ = frontZ + 0.16;
      const jambMat = m.darkMetal;
      addBox(building, w + 0.13, 0.075, 0.09, x, y - 0.48, frameZ, m.concreteLight);
      addBox(building, 0.045, 1.64, 0.055, x - w / 2 - 0.015, y + 0.35, frameZ, jambMat);
      addBox(building, 0.045, 1.64, 0.055, x + w / 2 + 0.015, y + 0.35, frameZ, jambMat);
      addBox(building, 0.04, 1.57, 0.055, x, y + 0.35, frameZ + 0.012, jambMat);
      addBox(building, w + 0.1, 0.05, 0.06, x, y + 1.17, frameZ, m.darkMetal);

      // Some lit apartments reveal a quiet curtain edge or a warm interior wall.
      if (lit && (floor + bay) % 2 === 0) {
        const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.42), m.windowSoft);
        curtain.position.set(x - w * 0.36, y + 0.35, frontZ + 0.145);
        building.add(curtain);
      }
      if ((floor * 3 + bay) % 4 === 0) {
        const balcony = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.09, 0.58), m.concreteLight);
        balcony.position.set(x, y - 0.62, frontZ + 0.42);
        building.add(balcony);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.035, 0.045), m.metal);
        rail.position.set(x, y - 0.12, frontZ + 0.69);
        building.add(rail);
        for (let k = 0; k < 5; k += 1) {
          const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.46, 0.025), m.metal);
          baluster.position.set(x - w * 0.44 + k * (w * 0.22), y - 0.36, frontZ + 0.69);
          building.add(baluster);
        }
      }
    }
  }

  // Street-level lobby and shopfronts add a grounded base below the apartments.
  const lobby = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.95), m.glass);
  lobby.position.set(-4.75, 0.93, frontZ + 0.15);
  building.add(lobby);
  for (let i = 0; i < 3; i += 1) {
    addBox(building, 0.055, 2.02, 0.07, -7.4 + i * 1.78, 0.93, frontZ + 0.18, m.darkMetal);
  }
  addBox(building, 4.8, 0.11, 0.13, -4.75, 1.93, frontZ + 0.18, m.concreteLight);

  // Rooftop parapet and a few small service housings break the skyline.
  addBox(building, width + 0.2, 0.48, 0.9, 0.15, baseY + height + 0.18, frontZ - 0.08, m.concrete);
  for (const [x, w, h] of [[-5.8, 2.0, 0.7], [-1.4, 2.5, 1.0], [4.1, 1.9, 0.62]]) {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.9), m.facadeAlt);
    unit.position.set(x, baseY + height + 0.48 + h / 2, frontZ - 0.34);
    building.add(unit);
    addBox(building, w * 0.72, 0.07, 0.7, x, baseY + height + 0.48 + h, frontZ - 0.32, m.darkMetal);
  }
  parent.add(building);
}

function addCourtyardLighting(parent, m) {
  // Warm pools from contemporary bollards and discreet wall lanterns.
  for (const [x, z] of [[-4.1, -5.5], [4.15, -5.8], [-6.0, -10.6], [6.1, -10.5]]) {
    const post = new THREE.Group();
    post.position.set(x, 0, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 1.12, 10), m.lampMetal);
    stem.position.y = 0.58;
    post.add(stem);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.12, 12), m.lampMetal);
    cap.position.y = 1.18;
    post.add(cap);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.13, 12), m.lampGlass);
    lens.position.y = 1.12;
    post.add(lens);
    parent.add(post);
  }
}

function addTerrace(parent, m, x, z, rotation) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  group.name = 'Warm-lit outdoor cafe table and chairs';

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.095, 40), m.woodLight);
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.615, 0.027, 8, 40), m.wood);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.79;
  group.add(rim);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.63, 16), m.darkMetal);
  stem.position.y = 0.405;
  group.add(stem);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 20), m.darkMetal);
  foot.position.y = 0.075;
  group.add(foot);

  const chairAngles = [Math.PI * 0.13, Math.PI * 0.63, Math.PI * 1.13, Math.PI * 1.63];
  chairAngles.forEach((angle, index) => addCafeChair(group, m, angle, index));

  // A small amber lantern and a ceramic cup make each table read as in use.
  const lantern = new THREE.Group();
  lantern.position.set(0.18, 0.81, -0.11);
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.055, 16), m.lampMetal);
  lantern.add(lanternBase);
  const lanternGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.23, 12), m.lampGlass);
  lanternGlow.position.y = 0.14;
  lantern.add(lanternGlow);
  const lanternTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.055, 16), m.lampMetal);
  lanternTop.position.y = 0.27;
  lantern.add(lanternTop);
  group.add(lantern);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.095, 14), m.ceramic);
  cup.position.set(-0.22, 0.86, 0.12);
  group.add(cup);
  parent.add(group);
}

function addCafeChair(parent, m, angle, index) {
  const radius = 1.05;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const chair = new THREE.Group();
  chair.position.set(x, 0, z);
  chair.rotation.y = -angle + Math.PI / 2;
  const frame = index % 2 ? m.darkMetal : m.metal;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.075, 0.52), m.wood);
  seat.position.y = 0.47;
  chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.075), m.woodLight);
  back.position.set(0, 0.78, -0.225);
  chair.add(back);
  for (const legX of [-0.22, 0.22]) {
    for (const legZ of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.027, 0.46, 8), frame);
      leg.position.set(legX, 0.23, legZ);
      chair.add(leg);
    }
  }
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.045, 0.055), frame);
  backRail.position.set(0, 0.47, -0.23);
  chair.add(backRail);
  parent.add(chair);
}

function addTree(parent, m, x, z, radius, height) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.name = 'Courtyard tree with layered dusk foliage';
  const trunkHeight = height * 0.58;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.075, radius * 0.13, trunkHeight, 10), m.trunk);
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  tree.add(trunk);
  const branchDirections = [
    [-0.42, 0.7, 0.2], [0.42, 0.64, -0.12], [0.12, 0.72, 0.4], [-0.12, 0.78, -0.43],
  ];
  branchDirections.forEach(([dx, dy, dz], i) => {
    const start = new THREE.Vector3(0, trunkHeight * (0.53 + i * 0.06), 0);
    const end = new THREE.Vector3(dx * radius * 1.05, trunkHeight + dy * radius * 0.75, dz * radius * 1.05);
    addBranch(tree, start, end, radius * 0.036, m.trunk);
  });

  const crownY = trunkHeight + radius * 0.54;
  const clusters = [
    [0, 0, 0, 0.73, m.leafMid], [-0.52, -0.18, 0.04, 0.57, m.leafDark],
    [0.53, -0.12, 0.08, 0.58, m.leafLight], [-0.18, 0.26, 0.46, 0.53, m.leafMid],
    [0.22, 0.22, -0.48, 0.57, m.leafDark], [-0.15, 0.5, -0.02, 0.52, m.leafWarm],
    [0.62, 0.23, -0.22, 0.42, m.leafMid], [-0.67, 0.16, -0.24, 0.43, m.leafLight],
  ];
  clusters.forEach(([cx, cy, cz, scale, material]) => {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * scale, 2), material);
    crown.position.set(cx * radius, crownY + cy * radius, cz * radius);
    crown.scale.set(1.05, 0.82, 0.95);
    crown.rotation.set(cy * 0.42, cx * 0.31, cz * 0.24);
    crown.castShadow = true;
    tree.add(crown);
  });
  parent.add(tree);
}

function addBranch(parent, start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius, direction.length(), 7), material);
  branch.position.copy(start).add(end).multiplyScalar(0.5);
  branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(branch);
}

function addPlantersAndShrubs(parent, m) {
  const planterSpecs = [
    [-3.9, -6.75, 1.1, 0.82], [3.95, -7.2, 1.05, 0.78],
    [-0.35, -5.15, 1.45, 0.68], [0.45, -9.85, 1.5, 0.72],
    [-8.1, -7.25, 1.45, 0.88], [8.05, -8.15, 1.35, 0.82],
  ];
  planterSpecs.forEach(([x, z, width, depth], index) => {
    const pot = new THREE.Group();
    pot.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.68, depth), m.planter);
    body.position.y = 0.34;
    body.castShadow = true;
    body.receiveShadow = true;
    pot.add(body);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.1, depth + 0.08), m.planterLip);
    lip.position.y = 0.68;
    pot.add(lip);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(width - 0.13, 0.05, depth - 0.13), m.soil);
    soil.position.y = 0.735;
    pot.add(soil);
    for (let i = 0; i < 7; i += 1) {
      const sx = (pseudo(i + index * 13) - 0.5) * width * 0.78;
      const sz = (pseudo(i + index * 19 + 5) - 0.5) * depth * 0.62;
      const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19 + pseudo(i + 8) * 0.15, 1), i % 3 ? m.leafMid : m.leafLight);
      shrub.position.set(sx, 0.89 + pseudo(i + 12) * 0.16, sz);
      shrub.scale.set(0.9, 1.25, 0.9);
      shrub.castShadow = true;
      pot.add(shrub);
    }
    parent.add(pot);
  });

  // Low continuous hedge bands sit behind the patio, leaving the view open.
  for (const x of [-5.65, 5.65]) {
    for (let i = 0; i < 8; i += 1) {
      const hedge = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), i % 2 ? m.leafDark : m.leafMid);
      hedge.position.set(x + (pseudo(i + x) - 0.5) * 0.34, 0.52 + pseudo(i * 3) * 0.14, -5.65 - i * 0.8);
      hedge.scale.set(1.7, 0.95, 1.05);
      hedge.castShadow = true;
      parent.add(hedge);
    }
  }
}

function addDistantCourtyardDetails(parent, m) {
  // Subtle ground-level planting beneath the facade and a distant low rail.
  for (let i = 0; i < 15; i += 1) {
    const x = -8.7 + i * 1.23;
    const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + (i % 3) * 0.06, 1), i % 2 ? m.leafDark : m.leafMid);
    mound.position.set(x, 0.27, -13.95 + (i % 2) * 0.18);
    mound.scale.set(1.9, 0.75, 0.8);
    parent.add(mound);
  }
  for (let i = 0; i < 15; i += 1) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.72, 0.055), m.darkMetal);
    post.position.set(-8.4 + i * 1.2, 0.36, -11.9);
    parent.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.045, 0.045), m.metal);
  rail.position.set(0, 0.68, -11.9);
  parent.add(rail);
}

function addBox(parent, sx, sy, sz, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function pseudo(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
