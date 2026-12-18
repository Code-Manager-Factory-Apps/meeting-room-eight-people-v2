import * as THREE from 'three';

/* A small, carefully layered courtyard seen beyond the room's north glazing.
 * Coordinates intentionally begin just outside the window wall (z < -2.6). */
function material(color, roughness = 0.82, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
}

function box(parent, name, size, position, mat, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (options.rotation) mesh.rotation.set(...options.rotation);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, name, radiusTop, radiusBottom, height, position, mat, segments = 12, options = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), mat);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (options.rotation) mesh.rotation.set(...options.rotation);
  parent.add(mesh);
  return mesh;
}

function makeSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#0a142d');
  sky.addColorStop(0.32, '#16284d');
  sky.addColorStop(0.58, '#28406b');
  sky.addColorStop(0.76, '#435d85');
  sky.addColorStop(0.89, '#6a7594');
  sky.addColorStop(1, '#273552');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle cool-indigo twilight cloud streaks with faint warm dusk underside
  for (let i = 0; i < 19; i++) {
    const y = 240 + ((i * 47) % 155);
    const x = (i * 173) % 950 - 60;
    const width = 90 + ((i * 61) % 260);
    const height = 2 + (i % 5);
    const cloud = ctx.createLinearGradient(x, y, x + width, y + height);
    cloud.addColorStop(0, 'rgba(130,165,220,0)');
    cloud.addColorStop(0.5, `rgba(170,192,230,${0.06 + (i % 4) * 0.02})`);
    cloud.addColorStop(1, 'rgba(130,165,220,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(x, y, width, height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildSky(group) {
  const skyMat = new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.DoubleSide, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(42, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), skyMat);
  sky.name = 'Exterior dusk sky dome';
  sky.position.set(0, -4.0, -4.5);
  sky.renderOrder = -10;
  group.add(sky);

  // Cool blue-slate twilight horizon band beyond the courtyard.
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x5c7eb2,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(38, 4.0), glowMat);
  glow.name = 'Cool dusk horizon';
  glow.position.set(0, 1.4, -28);
  group.add(glow);
}

function buildSkyline(group) {
  const silhouettes = [
    [-17, 7.4, 4.7, -24], [-13, 9.5, 6.8, -25], [-8.7, 6.8, 3.8, -24],
    [-4.3, 10.4, 5.2, -26], [0.3, 7.2, 4.0, -24], [5.1, 11.6, 6.1, -27],
    [10.3, 8.5, 4.8, -25], [15.2, 9.8, 5.8, -26], [19, 7.1, 4.2, -24],
  ];
  const distant = material('#202840', 1, { color: new THREE.Color('#202840').multiplyScalar(0.55) });
  const near = material('#182136', 1);
  silhouettes.forEach(([x, h, w, z], i) => {
    box(group, `Distant skyline block ${i + 1}`, [w, h, 0.55], [x, h / 2 - 0.6, z], i % 2 ? distant : near, { castShadow: false });
    // Tiny, low-contrast windows keep the far silhouette atmospheric.
    for (let row = 0; row < Math.floor(h / 1.05); row++) {
      for (let col = 0; col < Math.max(1, Math.floor(w / 0.8)); col++) {
        if ((row * 7 + col * 3 + i) % 5 !== 0) continue;
        const pin = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.14), new THREE.MeshBasicMaterial({ color: 0xe9a976, transparent: true, opacity: 0.22 }));
        pin.position.set(x - w * 0.42 + col * 0.72, 0.05 + row * 0.95, z + 0.29);
        group.add(pin);
      }
    }
  });
}

const COURTYARD_Y = -2.85;

function buildTerrace(group) {
  // 3rd-floor exterior concrete ledge, descending lower-storey facade, and guardrail
  // immediately outside the meeting room glazing to establish the 3rd-storey height drop.
  const ledge = new THREE.Group();
  ledge.name = 'Third-floor exterior ledge';
  group.add(ledge);

  const concrete = material('#3c4a60', 0.80);
  const darkConcrete = material('#2c384c', 0.86);
  const railMetal = material('#1f2634', 0.36, { metalness: 0.72 });

  // Narrow 3rd-floor balcony sill slab at room-floor level (y = -0.14)
  box(ledge, 'Third-floor slab', [11.0, 0.22, 0.95], [0, -0.14, -3.12], concrete, { castShadow: false });
  // Descending 2-storey exterior wall dropping down to the courtyard below
  box(ledge, 'Lower-storey exterior wall', [14.0, 3.1, 0.35], [0, -1.70, -2.90], darkConcrete, { castShadow: false });
  // 2nd-floor cornice band visible below the sill
  box(ledge, 'Second-floor facade cornice', [14.0, 0.18, 0.45], [0, -1.55, -3.05], concrete, { castShadow: false });

  // Slim dark metal 3rd-floor safety railing at z = -3.52 (low enough to frame the drop)
  const railZ = -3.52;
  for (let i = 0; i <= 14; i++) {
    const x = -7.0 + i;
    cylinder(ledge, `Third-floor baluster ${i}`, 0.018, 0.018, 0.74, [x, 0.34, railZ], railMetal, 8, { castShadow: false });
  }
  cylinder(ledge, 'Third-floor lower rail', 0.022, 0.022, 14.2, [0, 0.16, railZ], railMetal, 10, { rotation: [0, 0, Math.PI / 2], castShadow: false });
  cylinder(ledge, 'Third-floor top handrail', 0.032, 0.032, 14.2, [0, 0.71, railZ], railMetal, 12, { rotation: [0, 0, Math.PI / 2], castShadow: false });

  // Lower courtyard terrace deck 2 storeys below (y = COURTYARD_Y = -2.85)
  const deck = new THREE.Group();
  deck.name = 'Courtyard terrace deck';
  deck.position.y = COURTYARD_Y;
  group.add(deck);
  const stone = material('#46546a', 0.80);
  const stoneAlt = material('#506077', 0.84);
  const grout = material('#2c3648', 0.95);
  box(deck, 'Courtyard ground base', [26, 0.24, 15.0], [0, -0.14, -10.5], stone, { castShadow: false });

  // Broad rectangular pavers with cool dusk slate tones
  for (let ix = 0; ix < 16; ix++) {
    for (let iz = 0; iz < 10; iz++) {
      const x = -11.25 + ix * 1.5;
      const z = -4.25 - iz * 1.15;
      box(deck, `Paving slab ${ix}-${iz}`, [1.45, 0.03, 1.10], [x, -0.015, z], (ix + iz) % 3 ? stone : stoneAlt, { castShadow: false });
    }
  }
  box(deck, 'Linear courtyard drain', [22, 0.015, 0.08], [0, 0.005, -5.2], grout, { castShadow: false });

  // Long stone planter beds flanking the lower courtyard
  [-8.6, 8.6].forEach((x, side) => {
    const planterMat = material(side ? '#323f52' : '#3a475c', 0.84);
    box(deck, `Stone planter ${side}`, [1.8, 0.56, 7.2], [x, 0.28, -9.2], planterMat);
    box(deck, `Planter rim ${side}`, [1.92, 0.09, 7.3], [x, 0.58, -9.2], material('#5c6c82', 0.74));
    box(deck, `Planter soil ${side}`, [1.56, 0.08, 6.95], [x, 0.62, -9.2], material('#1b222c', 1));
  });
}

function buildFacadeBlock(group, { name, x, z, width, floors, floorH, cols, seed }) {
  const building = new THREE.Group();
  building.name = name;
  building.position.set(x, COURTYARD_Y - 0.15, z);
  group.add(building);

  const facade = material('#35445e', 0.78, { metalness: 0.08 });
  const sideFacade = material('#263248', 0.86);
  const concrete = material('#61718a', 0.72);
  const darkFrame = material('#1a2230', 0.48, { metalness: 0.35 });
  const glassDark = material('#1f3149', 0.22, { metalness: 0.38, emissive: '#142236', emissiveIntensity: 0.22 });
  const warmWindows = [
    material('#f2bc76', 0.28, { emissive: '#e89b4d', emissiveIntensity: 1.15 }),
    material('#ffe2a8', 0.28, { emissive: '#f7b868', emissiveIntensity: 1.35 }),
    material('#c9d9ed', 0.30, { emissive: '#7ba4d4', emissiveIntensity: 0.78 }),
  ];

  const height = floors * floorH;
  const wallDepth = 0.55;
  const frontZ = wallDepth * 0.5; // +0.275 faces +Z (toward the meeting room!)

  box(building, `${name} main facade`, [width, height, wallDepth], [0, height / 2, 0], facade);
  box(building, `${name} end wall`, [0.55, height, 8.6], [width / 2 - 0.2, height / 2, -4.0], sideFacade);
  box(building, `${name} roof slab`, [width + 0.35, 0.26, 8.9], [0, height + 0.12, -4.0], concrete);
  box(building, `${name} parapet`, [width + 0.25, 0.36, 0.32], [0, height + 0.38, 0.10], sideFacade);

  const spacing = (width - 1.4) / Math.max(1, cols - 1);
  for (let floor = 0; floor < floors; floor++) {
    const y = 0.22 + floor * floorH;
    box(building, `Concrete floor band ${floor}`, [width + 0.10, 0.13, 0.72], [0, y, 0.04], concrete);
    // Illuminated & dark dusk windows mounted on the ROOM-FACING (+Z) facade
    for (let col = 0; col < cols; col++) {
      const wx = -(width - 1.4) * 0.5 + col * spacing;
      const lit = (floor * 5 + col * 3 + seed) % 7 < 5;
      const wmat = lit ? warmWindows[(floor + col + seed) % warmWindows.length] : glassDark;
      const w = Math.min(0.95, spacing * 0.68);
      const h = floorH * 0.58;
      const wy = y + floorH * 0.52;
      box(building, `Window frame ${floor}-${col}`, [w + 0.12, h + 0.12, 0.08], [wx, wy, frontZ + 0.02], darkFrame, { castShadow: false });
      box(building, `Window glass ${floor}-${col}`, [w, h, 0.04], [wx, wy, frontZ + 0.055], wmat, { castShadow: false });
      box(building, `Window mullion ${floor}-${col}`, [0.038, h, 0.055], [wx, wy, frontZ + 0.07], darkFrame, { castShadow: false });
      if (lit && (floor + col) % 3 === 0) {
        box(building, `Window blind ${floor}-${col}`, [w, h * 0.22, 0.02], [wx, wy + h * 0.36, frontZ + 0.08], material('#d6cbb8', 0.88), { castShadow: false });
      }
    }
    // Projecting balcony ledges facing +Z (toward the courtyard)
    if (floor >= 1 && floor % 2 === 1) {
      const bx = floor % 4 === 1 ? -width * 0.24 : width * 0.24;
      box(building, `Balcony slab ${floor}`, [2.6, 0.12, 0.85], [bx, y + 0.08, frontZ + 0.38], concrete, { castShadow: false });
      box(building, `Balcony rail ${floor}`, [2.5, 0.055, 0.055], [bx, y + 0.62, frontZ + 0.74], darkFrame, { castShadow: false });
      for (let p = 0; p < 6; p++) {
        box(building, `Balcony baluster ${floor}-${p}`, [0.032, 0.50, 0.032], [bx - 1.15 + p * 0.46, y + 0.36, frontZ + 0.74], darkFrame, { castShadow: false });
      }
    }
  }
  // Rooftop service core & warm wall sconces on the +Z facade
  box(building, 'Rooftop service core', [2.2, 1.15, 2.0], [1.1, height + 0.82, -3.6], sideFacade, { castShadow: false });
  for (const [lx, ly] of [[-width * 0.44, floorH * 1.4], [width * 0.44, floorH * 2.8], [-width * 0.44, floorH * 4.2]]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), new THREE.MeshBasicMaterial({ color: 0xffc67d }));
    lamp.position.set(lx, ly, frontZ + 0.06);
    building.add(lamp);
  }
}

function buildNeighboringBuilding(group) {
  // Primary multi-storey neighboring building directly across the courtyard
  buildFacadeBlock(group, {
    name: 'Neighboring multi-storey building',
    x: 2.8,
    z: -16.2,
    width: 9.8,
    floors: 6,
    floorH: 1.55,
    cols: 7,
    seed: 1,
  });
  // Secondary neighboring building closing the left courtyard backdrop
  buildFacadeBlock(group, {
    name: 'Neighboring west wing building',
    x: -7.2,
    z: -17.6,
    width: 8.4,
    floors: 5,
    floorH: 1.55,
    cols: 6,
    seed: 4,
  });
}

function addBranch(parent, start, end, radius, mat) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius, direction.length(), 7), mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function buildTree(group, x, z, scale, seed) {
  const tree = new THREE.Group();
  tree.name = `Courtyard tree ${seed}`;
  tree.position.set(x, COURTYARD_Y, z);
  tree.scale.setScalar(scale);
  group.add(tree);
  const bark = material(seed % 2 ? '#343640' : '#3e3d46', 0.95);
  const trunkH = 3.8 + (seed % 3) * 0.45;
  cylinder(tree, `Tree trunk ${seed}`, 0.14, 0.24, trunkH, [0, trunkH / 2, 0], bark, 10);
  for (let b = 0; b < 7; b++) {
    const angle = b * 2.399 + seed * 0.7;
    const y0 = trunkH * (0.52 + (b % 4) * 0.105);
    const reach = 0.88 + (b % 3) * 0.22;
    const end = [Math.cos(angle) * reach, y0 + 0.62 + (b % 2) * 0.30, Math.sin(angle) * reach];
    addBranch(tree, [0, y0, 0], end, 0.085 - (b % 2) * 0.012, bark);
  }
  const leafMats = [
    material('#1d3845', 0.94), material('#244350', 0.95), material('#2c4e56', 0.94),
    material('#1a303e', 0.96), material('#28454b', 0.96),
  ];
  // Faceted overlapping leaf masses rising past the 3rd-floor window sill
  for (let i = 0; i < 31; i++) {
    const angle = i * 2.399 + seed * 1.2;
    const ring = 0.28 + (i % 5) * 0.24;
    const y = trunkH + (i % 6) * 0.30 - 0.55;
    const size = 0.45 + ((i * 7 + seed) % 5) * 0.08;
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 1), leafMats[(i + seed) % leafMats.length]);
    leaf.name = `Tree foliage ${seed}-${i}`;
    leaf.position.set(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    leaf.scale.set(1.0 + (i % 3) * 0.12, 0.8 + (i % 4) * 0.08, 0.92 + (i % 2) * 0.16);
    leaf.rotation.set((i % 5) * 0.12, angle, (i % 3) * 0.18);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    tree.add(leaf);
  }
}

function buildPlanting(group) {
  const positions = [
    [-8.2, -7.2, 1.12], [-8.0, -9.8, 0.95], [-5.2, -10.4, 1.32],
    [8.2, -7.2, 1.08], [8.0, -9.8, 0.96], [5.4, -10.2, 1.28],
    [-2.4, -11.4, 1.18], [2.4, -12.0, 1.14],
  ];
  positions.forEach(([x, z, scale], index) => buildTree(group, x, z, scale, index));

  // Low ornamental shrubs in the lower courtyard planters
  const shrubMat = material('#1f3942', 0.98);
  const grassMats = [material('#29454e', 0.98), material('#325055', 0.98), material('#1e3640', 0.98)];
  for (const [side, x] of [['L', -8.6], ['R', 8.6]]) {
    for (let i = 0; i < 18; i++) {
      const px = x + ((i % 5) - 2) * 0.23;
      const pz = -6.4 - Math.floor(i / 5) * 1.45 + (i % 2) * 0.24;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36 + (i % 3) * 0.045, 1), shrubMat);
      bush.name = `Planter shrub ${side}-${i}`;
      bush.position.set(px, COURTYARD_Y + 0.85 + (i % 2) * 0.08, pz);
      bush.scale.set(1.15, 0.74, 0.95);
      bush.castShadow = true;
      group.add(bush);
    }
  }
  for (let i = 0; i < 45; i++) {
    const x = -8.2 + (i % 9) * 0.19;
    const z = -6.2 - Math.floor(i / 9) * 0.56;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.44 + (i % 4) * 0.06, 5), grassMats[i % grassMats.length]);
    blade.position.set(x, COURTYARD_Y + 0.86, z);
    blade.rotation.z = ((i % 5) - 2) * 0.11;
    blade.castShadow = true;
    group.add(blade);
  }
}

function buildCafeFurniture(group) {
  const wood = material('#584846', 0.66);
  const woodTop = material('#7b6258', 0.54);
  const chairMat = material('#26303d', 0.58, { metalness: 0.18 });
  // Positioned in the lower courtyard (y = COURTYARD_Y) along the downward sightline from the 3rd-floor windows
  const tablePositions = [[-3.8, -10.2], [0.4, -10.8], [4.4, -9.8]];
  tablePositions.forEach(([x, z], index) => {
    const table = new THREE.Group();
    table.name = `Courtyard cafe table ${index + 1}`;
    table.position.set(x, COURTYARD_Y, z);
    group.add(table);
    cylinder(table, `Round cafe tabletop ${index + 1}`, 0.58, 0.58, 0.095, [0, 0.80, 0], woodTop, 32);
    cylinder(table, `Table edge band ${index + 1}`, 0.59, 0.59, 0.035, [0, 0.765, 0], wood, 32);
    cylinder(table, `Cafe table pedestal ${index + 1}`, 0.09, 0.16, 0.70, [0, 0.39, 0], chairMat, 12);
    cylinder(table, `Cafe table foot ${index + 1}`, 0.36, 0.36, 0.055, [0, 0.055, 0], chairMat, 20);
    // Warm candle lantern glows against the cool dusk courtyard
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.20, 12), new THREE.MeshBasicMaterial({ color: 0xffc87e }));
    candle.position.set(0.1, 0.94, -0.05);
    table.add(candle);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16, 1, true), material('#3a3e48', 0.36, { metalness: 0.55 }));
    lantern.position.set(0.1, 1.02, -0.05);
    table.add(lantern);
    for (let seat = 0; seat < 3; seat++) {
      const angle = seat * (Math.PI * 2 / 3) + 0.24;
      const sx = Math.cos(angle) * 0.88;
      const sz = Math.sin(angle) * 0.88;
      const chair = new THREE.Group();
      chair.name = `Cafe chair ${index + 1}-${seat + 1}`;
      chair.position.set(sx, 0, sz);
      chair.rotation.y = -angle + Math.PI / 2;
      table.add(chair);
      box(chair, 'Cafe chair seat', [0.50, 0.075, 0.48], [0, 0.46, 0], wood, { castShadow: true });
      box(chair, 'Cafe chair curved back', [0.50, 0.55, 0.065], [0, 0.77, -0.21], chairMat, { rotation: [-0.08, 0, 0] });
      for (const legX of [-0.19, 0.19]) {
        box(chair, `Cafe chair leg ${legX}`, [0.045, 0.45, 0.045], [legX, 0.23, 0.13], chairMat);
        box(chair, `Cafe chair rear leg ${legX}`, [0.045, 0.73, 0.045], [legX, 0.36, -0.17], chairMat, { rotation: [-0.1, 0, 0] });
      }
    }
  });
}

function buildCourtyardLights(group) {
  const poleMat = material('#252f3e', 0.4, { metalness: 0.62 });
  const warm = new THREE.MeshBasicMaterial({ color: 0xffcb82 });
  const positions = [[-6.5, -8.2], [-1.6, -8.5], [2.6, -8.5], [6.6, -8.2], [-5.2, -13.2], [5.2, -13.2]];
  positions.forEach(([x, z], i) => {
    cylinder(group, `Courtyard bollard ${i}`, 0.07, 0.095, 0.88, [x, COURTYARD_Y + 0.44, z], poleMat, 10);
    cylinder(group, `Bollard glowing head ${i}`, 0.115, 0.115, 0.18, [x, COURTYARD_Y + 0.93, z], warm, 12, { castShadow: false });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.28, 18), new THREE.MeshBasicMaterial({ color: 0xffb967, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(x, COURTYARD_Y + 0.02, z);
    group.add(halo);
  });
}

export function buildExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'Third-floor dusk exterior courtyard';
  exterior.userData.description = 'Cool twilight dusk sky, third-storey drop, planted courtyard, cafe furniture, and illuminated neighboring buildings';

  buildSky(exterior);
  buildSkyline(exterior);
  buildTerrace(exterior);
  buildNeighboringBuilding(exterior);
  buildPlanting(exterior);
  buildCafeFurniture(exterior);
  buildCourtyardLights(exterior);

  // Cool indigo dusk ambience keeps the exterior noticeably cooler than the warm interior.
  const cool = new THREE.HemisphereLight(0x6d96d9, 0x1b2840, 0.92);
  cool.name = 'Dusk courtyard hemisphere';
  exterior.add(cool);
  const twilightDir = new THREE.DirectionalLight(0x7aa4e0, 0.55);
  twilightDir.name = 'Cool twilight exterior key';
  twilightDir.position.set(-4, 8, -14);
  exterior.add(twilightDir);

  scene.add(exterior);
  return exterior;
}
