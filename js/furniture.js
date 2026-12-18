import * as THREE from 'three';

/**
 * Seat definitions matching the module contract:
 * Row A: z = 0.62, rotY = Math.PI (facing -Z)
 * Row B: z = -1.12, rotY = 0 (facing +Z)
 */
const SEAT_SPECS = [
  { id: 'main', row: 'A', x: -1.05, z: 0.62, rotY: Math.PI },
  { id: 'colleague1', row: 'A', x: -0.15, z: 0.62, rotY: Math.PI },
  { id: 'colleague2', row: 'A', x: 0.75, z: 0.62, rotY: Math.PI },
  { id: 'colleague3', row: 'A', x: 1.65, z: 0.62, rotY: Math.PI },
  { id: 'colleague4', row: 'B', x: -1.05, z: -1.12, rotY: 0 },
  { id: 'colleague5', row: 'B', x: -0.15, z: -1.12, rotY: 0 },
  { id: 'colleague6', row: 'B', x: 0.75, z: -1.12, rotY: 0 },
  { id: 'colleague7', row: 'B', x: 1.65, z: -1.12, rotY: 0 },
];

/**
 * Deterministic pseudo-random helper so procedural textures & foliage look natural
 * and reproducible across renders.
 */
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Create a warm natural oak wood-grain CanvasTexture.
 */
function createOakTexture(seed = 42, repeatX = 2, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(seed);

  // Warm honey-oak base
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 0);
  baseGrad.addColorStop(0, '#c89e6c');
  baseGrad.addColorStop(0.5, '#cfa674');
  baseGrad.addColorStop(1, '#c39764');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plank bands
  const plankCount = 6;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const toneShift = (rand() - 0.5) * 14;
    ctx.fillStyle = toneShift > 0
      ? `rgba(255, 232, 195, ${toneShift / 140})`
      : `rgba(95, 58, 25, ${-toneShift / 130})`;
    ctx.fillRect(0, p * plankH, 512, plankH);

    // Fine plank seam
    ctx.fillStyle = 'rgba(85, 52, 24, 0.22)';
    ctx.fillRect(0, p * plankH, 512, 1.5);
  }

  // Horizontal wood grain streaks
  for (let i = 0; i < 240; i++) {
    const y = rand() * 512;
    const h = 0.6 + rand() * 1.8;
    const alpha = 0.04 + rand() * 0.11;
    ctx.fillStyle = rand() > 0.35
      ? `rgba(110, 68, 30, ${alpha})`
      : `rgba(236, 200, 150, ${alpha * 0.8})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const wave = (rand() - 0.5) * 8;
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y + (rand() - 0.5) * 4);
    ctx.lineTo(512, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Occasional subtle wood knots
  for (let k = 0; k < 4; k++) {
    const kx = 40 + rand() * 432;
    const ky = 30 + rand() * 452;
    const rx = 10 + rand() * 16;
    const ry = 3 + rand() * 5;
    const grad = ctx.createRadialGradient(kx, ky, 1, kx, ky, rx);
    grad.addColorStop(0, 'rgba(92, 54, 24, 0.32)');
    grad.addColorStop(1, 'rgba(92, 54, 24, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(kx, ky, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Create a breathable black mesh weave texture for chair backrests.
 */
function createMeshTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181a1e';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#2c3037';
  ctx.lineWidth = 2;
  const step = 8;
  for (let x = 0; x < 128; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y < 128; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#0d0e11';
  for (let x = 2; x < 128; x += step) {
    for (let y = 2; y < 128; y += step) {
      ctx.fillRect(x, y, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Create a laptop keyboard deck texture.
 */
function createKeyboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#242226';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle key grid
  const rows = 6;
  const cols = 15;
  const padX = 14;
  const padY = 14;
  const keyW = (512 - padX * 2) / cols;
  const keyH = (256 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Spacebar on bottom row
      if (r === rows - 1 && c >= 4 && c <= 9) {
        if (c === 4) {
          ctx.fillStyle = '#141316';
          ctx.fillRect(padX + c * keyW + 2, padY + r * keyH + 3, keyW * 6 - 4, keyH - 6);
        }
        continue;
      }
      ctx.fillStyle = '#151417';
      ctx.fillRect(padX + c * keyW + 2, padY + r * keyH + 3, keyW - 4, keyH - 6);
      ctx.strokeStyle = '#38343c';
      ctx.lineWidth = 1;
      ctx.strokeRect(padX + c * keyW + 2, padY + r * keyH + 3, keyW - 4, keyH - 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create a crisp laptop screen UI texture (presentation / meeting dashboard).
 */
function createLaptopScreenTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  if (variant === 0) {
    // Light presentation slide deck
    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(0, 0, 512, 320);

    // Top bar
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillStyle = '#e5a4b0';
    ctx.fillRect(14, 10, 60, 14);

    // Left sidebar thumbnails
    ctx.fillStyle = '#e5e9f0';
    ctx.fillRect(0, 34, 96, 286);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 1 ? '#ffffff' : '#d8dee9';
      ctx.fillRect(12, 48 + i * 62, 72, 48);
      if (i === 1) {
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.strokeRect(12, 48 + i * 62, 72, 48);
      }
    }

    // Main slide card
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(118, 52, 372, 238);
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(138, 72, 180, 18);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(138, 98, 130, 8);

    // Chart bars
    const barColors = ['#3b82f6', '#60a5fa', '#e5989b', '#34d399', '#818cf8'];
    for (let b = 0; b < 5; b++) {
      const bh = 45 + ((b * 37) % 85);
      ctx.fillStyle = barColors[b];
      ctx.fillRect(148 + b * 44, 245 - bh, 26, bh);
    }

    // Right text lines
    for (let l = 0; l < 5; l++) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(378, 130 + l * 22, 92, 10);
    }
  } else {
    // Dark IDE / analytics workspace
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 512, 320);

    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 512, 28);
    ctx.fillRect(0, 28, 104, 292);

    // Code / doc lines
    const lineWidths = [160, 220, 140, 260, 190, 120, 240, 200, 150];
    const lineColors = ['#60a5fa', '#f472b6', '#a7f3d0', '#e2e8f0', '#fcd34d'];
    for (let i = 0; i < lineWidths.length; i++) {
      ctx.fillStyle = lineColors[i % lineColors.length];
      ctx.fillRect(126 + (i % 3) * 14, 52 + i * 24, lineWidths[i], 9);
    }

    // Mini status card
    ctx.fillStyle = '#242b38';
    ctx.fillRect(126, 268, 360, 32);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(138, 278, 84, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Enable shadow casting & receiving on all meshes in a group.
 */
function enableShadows(root, cast = true, receive = true) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

/**
 * Build the 3.30m x 1.00m oak conference table at (0.30, 0.75, -0.25)
 * with steel legs, central cable/power hub, and realistic table props.
 */
function buildConferenceTable(oakMat) {
  const group = new THREE.Group();
  group.name = 'ConferenceTable';

  const cx = 0.30;
  const cz = -0.25;
  const length = 3.30;
  const depth = 1.00;
  const topY = 0.75;
  const thickness = 0.04;

  // Main tabletop slab (y: 0.71 .. 0.75)
  const topGeo = new THREE.BoxGeometry(length, thickness, depth);
  const topMesh = new THREE.Mesh(topGeo, oakMat);
  topMesh.position.set(cx, topY - thickness / 2, cz);
  group.add(topMesh);

  // Subtle dark-oak edge trim strip under chamfer
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xa87e4f,
    roughness: 0.55,
    metalness: 0.05,
  });
  const underFrameGeo = new THREE.BoxGeometry(length - 0.12, 0.025, depth - 0.14);
  const underFrame = new THREE.Mesh(underFrameGeo, trimMat);
  underFrame.position.set(cx, topY - thickness - 0.0125, cz);
  group.add(underFrame);

  // White/silver powder-coated steel leg frames & central cable spine (matching room_ref.jpg)
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.38,
    metalness: 0.55,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x25282e,
    roughness: 0.45,
    metalness: 0.6,
  });

  // Two end leg assemblies recessed inward for generous knee clearance
  const legXs = [cx - 1.44, cx + 1.44];
  const legSpanZ = 0.68;
  const legH = topY - thickness;

  for (const lx of legXs) {
    // Front & back vertical rectangular steel posts
    for (const sz of [-legSpanZ / 2, legSpanZ / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH, 0.055), steelMat);
      post.position.set(lx, legH / 2, cz + sz);
      group.add(post);

      // Floor leveling glide
      const glide = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.012, 12), darkMetalMat);
      glide.position.set(lx, 0.006, cz + sz);
      group.add(glide);
    }

    // Bottom horizontal tie bar
    const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, legSpanZ + 0.055), steelMat);
    bottomBar.position.set(lx, 0.035, cz);
    group.add(bottomBar);

    // Top mounting bar
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, legSpanZ + 0.08), steelMat);
    topBar.position.set(lx, legH - 0.02, cz);
    group.add(topBar);
  }

  // Longitudinal steel apron beams + central cable tray spine
  for (const zOff of [-0.22, 0.22]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.045, 0.038), steelMat);
    beam.position.set(cx, legH - 0.028, cz + zOff);
    group.add(beam);
  }

  // Central cable management tray under the table
  const cableTray = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.05, 0.14), darkMetalMat);
  cableTray.position.set(cx, legH - 0.075, cz);
  group.add(cableTray);

  // Two recessed brushed-steel cable/power grommet hubs flush with tabletop
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x30343b,
    roughness: 0.35,
    metalness: 0.75,
  });
  for (const hx of [-0.35, 1.05]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.006, 0.12), steelMat);
    bezel.position.set(hx, topY + 0.002, cz);
    group.add(bezel);

    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.007, 0.095), hubMat);
    inner.position.set(hx, topY + 0.0025, cz);
    group.add(inner);
  }

  // Realistic table props (clear of laptops and people's hand positions)
  // 1. Two wooden tissue boxes (matching room_ref.jpg)
  const tissueWoodMat = new THREE.MeshStandardMaterial({
    color: 0xb98b5a,
    roughness: 0.55,
    metalness: 0.05,
  });
  const tissuePaperMat = new THREE.MeshStandardMaterial({
    color: 0xf6f6f4,
    roughness: 0.9,
  });
  const tissuePositions = [
    { x: -0.52, z: -0.25, ry: 0.08 },
    { x: 1.28, z: -0.22, ry: -0.12 },
  ];
  for (const tp of tissuePositions) {
    const tGroup = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.085, 0.115), tissueWoodMat);
    box.position.y = 0.0425;
    tGroup.add(box);

    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.004, 0.025), darkMetalMat);
    slot.position.y = 0.086;
    tGroup.add(slot);

    const tissue = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.045, 5), tissuePaperMat);
    tissue.position.set(0, 0.10, 0);
    tissue.scale.set(1.4, 1.0, 0.6);
    tGroup.add(tissue);

    tGroup.position.set(tp.x, topY, tp.z);
    tGroup.rotation.y = tp.ry;
    group.add(tGroup);
  }

  // 2. Insulated white water bottles / tumblers (matching room_ref.jpg)
  const bottleMat = new THREE.MeshStandardMaterial({
    color: 0xefefef,
    roughness: 0.3,
    metalness: 0.1,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xc8ccd0,
    roughness: 0.35,
    metalness: 0.6,
  });
  const bottlePositions = [
    { x: -1.24, z: 0.12 },
    { x: 0.36, z: -0.16 },
  ];
  for (const bp of bottlePositions) {
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.035, 0.175, 20), bottleMat);
    body.position.y = 0.0875;
    bGroup.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.033, 0.025, 20), bottleMat);
    neck.position.y = 0.185;
    bGroup.add(neck);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.024, 20), capMat);
    cap.position.y = 0.208;
    bGroup.add(cap);

    bGroup.position.set(bp.x, topY, bp.z);
    group.add(bGroup);
  }

  // 3. Conference speakerphone puck in center of table
  const speakerPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.095, 0.024, 24),
    darkMetalMat,
  );
  speakerPuck.position.set(0.18, topY + 0.012, -0.25);
  group.add(speakerPuck);

  // 4. Spiral notepad & pen near colleague1/colleague2
  const padMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.85 });
  const notepad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.24), padMat);
  notepad.position.set(0.75, topY + 0.004, 0.02);
  notepad.rotation.y = -0.15;
  group.add(notepad);

  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8), darkMetalMat);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.35;
  pen.position.set(0.82, topY + 0.012, 0.04);
  group.add(pen);

  enableShadows(group);
  return group;
}

/**
 * Build a single black mesh cantilever conference chair.
 * Local origin is on the floor at seat center; local +Z is forward.
 * Seat top y = 0.46, backrest top y = 0.90.
 */
function buildCantileverChair(meshTex) {
  const chair = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e22,
    roughness: 0.32,
    metalness: 0.72,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x17191d,
    roughness: 0.85,
    metalness: 0.05,
  });
  const meshMat = new THREE.MeshStandardMaterial({
    color: 0x202328,
    map: meshTex,
    roughness: 0.8,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const armPadMat = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: 0.65,
    metalness: 0.1,
  });

  // 1. Cantilever sled frame (left & right continuous tubular steel runners)
  const runnerRadius = 0.013;
  for (const side of [-1, 1]) {
    const x = side * 0.225;
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.014, -0.25),
      new THREE.Vector3(x, 0.014, 0.18),
      new THREE.Vector3(x, 0.05, 0.235),
      new THREE.Vector3(x, 0.36, 0.225),
      new THREE.Vector3(x, 0.415, 0.17),
      new THREE.Vector3(x, 0.415, -0.18),
    ]);
    const tubeGeo = new THREE.TubeGeometry(path, 32, runnerRadius, 10, false);
    chair.add(new THREE.Mesh(tubeGeo, frameMat));
  }

  // Rear floor cross-bar connecting left & right sled runners
  const rearBar = new THREE.Mesh(
    new THREE.CylinderGeometry(runnerRadius, runnerRadius, 0.45, 10),
    frameMat,
  );
  rearBar.rotation.z = Math.PI / 2;
  rearBar.position.set(0, 0.014, -0.25);
  chair.add(rearBar);

  // Under-seat cross-bars
  for (const sz of [-0.14, 0.12]) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.45, 10),
      frameMat,
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.415, sz);
    chair.add(bar);
  }

  // 2. Seat cushion (top surface at y = 0.46)
  const seatW = 0.47;
  const seatD = 0.45;
  const seatH = 0.045;
  const seatMesh = new THREE.Mesh(new THREE.BoxGeometry(seatW, seatH, seatD), cushionMat);
  seatMesh.position.set(0, 0.46 - seatH / 2, 0.01);
  chair.add(seatMesh);

  // Rounded front waterfall lip on seat
  const frontLip = new THREE.Mesh(
    new THREE.CylinderGeometry(seatH / 2, seatH / 2, seatW, 14),
    cushionMat,
  );
  frontLip.rotation.z = Math.PI / 2;
  frontLip.position.set(0, 0.46 - seatH / 2, 0.01 + seatD / 2);
  chair.add(frontLip);

  // 3. Backrest frame & breathable mesh (y = 0.48 .. 0.90)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.46, -0.21);
  backGroup.rotation.x = -0.11; // slight ergonomic recline

  // Outer frame stiles (left & right)
  for (const side of [-1, 1]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.43, 0.026), frameMat);
    stile.position.set(side * 0.22, 0.225, 0);
    backGroup.add(stile);
  }

  // Top & bottom frame rails
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.466, 0.028, 0.028), frameMat);
  topRail.position.set(0, 0.43, 0);
  backGroup.add(topRail);

  const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.466, 0.026, 0.026), frameMat);
  botRail.position.set(0, 0.02, 0);
  backGroup.add(botRail);

  // Mesh panel
  const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.415, 0.385), meshMat);
  meshPanel.position.set(0, 0.225, 0.004);
  backGroup.add(meshPanel);

  // Lumbar support bar
  const lumbar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.018), frameMat);
  lumbar.position.set(0, 0.14, -0.006);
  backGroup.add(lumbar);

  chair.add(backGroup);

  // 4. Armrests (left & right)
  for (const side of [-1, 1]) {
    const ax = side * 0.255;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.225, 0.415, 0.08),
      new THREE.Vector3(ax, 0.44, 0.08),
      new THREE.Vector3(ax, 0.635, 0.10),
      new THREE.Vector3(ax, 0.64, -0.18),
    ]);
    const armTube = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 20, 0.012, 8, false), frameMat);
    chair.add(armTube);

    const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.018, 0.24), armPadMat);
    armPad.position.set(ax, 0.646, -0.01);
    chair.add(armPad);
  }

  enableShadows(chair);
  return chair;
}

/**
 * Build a rose-pink open laptop facing +Z.
 * Base sits at local y = 0; screen top stays strictly <= 0.20m above base
 * so on a 0.75m tabletop the screen top is <= 0.95m (contract: <= 0.96m).
 */
function buildRosePinkLaptop(keyboardTex, screenTex) {
  const laptop = new THREE.Group();

  const rosePinkMat = new THREE.MeshStandardMaterial({
    color: 0xd9939e,
    roughness: 0.34,
    metalness: 0.48,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.4,
    metalness: 0.15,
  });
  const keyboardMat = new THREE.MeshStandardMaterial({
    map: keyboardTex,
    roughness: 0.65,
    metalness: 0.05,
  });
  const trackpadMat = new THREE.MeshStandardMaterial({
    color: 0xc9838e,
    roughness: 0.32,
    metalness: 0.35,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.05,
  });

  const w = 0.31;
  const d = 0.215;
  const baseH = 0.011;

  // Base chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), rosePinkMat);
  base.position.set(0, baseH / 2, 0);
  laptop.add(base);

  // Keyboard deck recessed slightly toward the hinge (-Z)
  const kbPlane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.036, 0.095), keyboardMat);
  kbPlane.rotation.x = -Math.PI / 2;
  kbPlane.position.set(0, baseH + 0.0006, -0.025);
  laptop.add(kbPlane);

  // Trackpad near front (+Z)
  const trackpad = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.06), trackpadMat);
  trackpad.rotation.x = -Math.PI / 2;
  trackpad.position.set(0, baseH + 0.0005, 0.062);
  laptop.add(trackpad);

  // Hinge cylinder at back edge (-Z)
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, w * 0.72, 10),
    bezelMat,
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, baseH, -d / 2 + 0.004);
  laptop.add(hinge);

  // Lid/screen group pivoted at hinge, tilted slightly back (-Z)
  // Screen height = 0.19m, tilted 18 deg back -> max local Y = 0.011 + 0.19*cos(18°) ≈ 0.192m
  // On 0.75m tabletop -> world Y ≈ 0.942m <= 0.96m!
  const lidH = 0.19;
  const lidT = 0.006;
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseH, -d / 2 + 0.004);
  lidPivot.rotation.x = -0.31; // ~17.8 deg open past 90 deg

  // Rose-pink aluminum lid shell
  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(w, lidH, lidT), rosePinkMat);
  lidShell.position.set(0, lidH / 2, 0);
  lidPivot.add(lidShell);

  // Dark bezel on +Z face
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.008, lidH - 0.008), bezelMat);
  bezel.position.set(0, lidH / 2, lidT / 2 + 0.0004);
  lidPivot.add(bezel);

  // Illuminated screen display on +Z face
  const display = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.022, lidH - 0.024), screenMat);
  display.position.set(0, lidH / 2 + 0.002, lidT / 2 + 0.0009);
  lidPivot.add(display);

  laptop.add(lidPivot);
  enableShadows(laptop);
  return laptop;
}

/**
 * Build a moulded shell chair (Eames-style DSW) for the café table.
 */
function buildShellChair(shellColorHex) {
  const chair = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: shellColorHex,
    roughness: 0.45,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const legWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.55,
    metalness: 0.05,
  });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.4,
    metalness: 0.75,
  });

  // 4 splayed wooden dowel legs
  const topR = 0.14;
  const botR = 0.21;
  const legH = 0.43;
  const angles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  const topPts = [];
  const botPts = [];
  for (const a of angles) {
    const tx = Math.cos(a) * topR;
    const tz = Math.sin(a) * topR;
    const bx = Math.cos(a) * botR;
    const bz = Math.sin(a) * botR;
    topPts.push(new THREE.Vector3(tx, legH, tz));
    botPts.push(new THREE.Vector3(bx, 0, bz));

    const dir = new THREE.Vector3(tx - bx, legH, tz - bz);
    const len = dir.length();
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, len, 10), legWoodMat);
    leg.position.set((tx + bx) / 2, legH / 2, (tz + bz) / 2);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    chair.add(leg);
  }

  // Cross-bracing wires between opposite & adjacent legs
  for (let i = 0; i < 4; i++) {
    const p1 = topPts[i].clone().lerp(botPts[i], 0.45);
    const p2 = topPts[(i + 1) % 4].clone().lerp(botPts[(i + 1) % 4], 0.45);
    const dir = p2.clone().sub(p1);
    const strut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.003, 0.003, dir.length(), 6),
      wireMat,
    );
    strut.position.copy(p1).add(p2).multiplyScalar(0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    chair.add(strut);
  }

  // Moulded seat shell (y = 0.44)
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.022, 24), shellMat);
  seat.scale.set(1.05, 1, 0.96);
  seat.position.set(0, 0.44, 0.01);
  chair.add(seat);

  // Curved wrap-around backrest
  const backGeo = new THREE.CylinderGeometry(
    0.225,
    0.21,
    0.34,
    24,
    1,
    true,
    Math.PI * 0.62,
    Math.PI * 0.76,
  );
  const back = new THREE.Mesh(backGeo, shellMat);
  back.position.set(0, 0.61, 0.01);
  chair.add(back);

  // Side bolster wings connecting seat & back
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.16), shellMat);
    wing.position.set(side * 0.21, 0.50, -0.02);
    wing.rotation.z = side * -0.18;
    chair.add(wing);
  }

  enableShadows(chair);
  return chair;
}

/**
 * Build the right-side round oak café table (2.65, 0, 0.55) d=1.15 h=0.76,
 * 3 grey/white shell chairs, and side table (2.25, 0, -1.05).
 */
function buildCafeArea(oakMat) {
  const group = new THREE.Group();
  group.name = 'CafeArea';

  // 1. Round oak café table at (2.65, 0, 0.55), d = 1.15, h = 0.76
  const cafeTable = new THREE.Group();
  const radius = 1.15 / 2;
  const topT = 0.032;
  const topY = 0.76;

  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, topT, 48), oakMat);
  topDisc.position.y = topY - topT / 2;
  cafeTable.add(topDisc);

  const legWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.55,
    metalness: 0.05,
  });
  const blackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.4,
    metalness: 0.7,
  });

  // 4 splayed legs
  const legAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const legH = topY - topT;
  for (const a of legAngles) {
    const pTop = new THREE.Vector3(Math.cos(a) * 0.16, legH, Math.sin(a) * 0.16);
    const pBot = new THREE.Vector3(Math.cos(a) * 0.41, 0, Math.sin(a) * 0.41);
    const dir = pTop.clone().sub(pBot);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.024, dir.length(), 12),
      legWoodMat,
    );
    leg.position.copy(pTop).add(pBot).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    cafeTable.add(leg);
  }

  // Central black steel cross-brace spider under café table
  const spiderHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), blackSteelMat);
  spiderHub.position.y = legH * 0.55;
  cafeTable.add(spiderHub);

  for (const a of legAngles) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 8), blackSteelMat);
    strut.rotation.z = Math.PI / 2;
    strut.rotation.y = -a;
    strut.position.set(Math.cos(a) * 0.15, legH * 0.55, Math.sin(a) * 0.15);
    cafeTable.add(strut);
  }

  cafeTable.position.set(2.65, 0, 0.55);
  enableShadows(cafeTable);
  group.add(cafeTable);

  // 2. Three moulded shell chairs around café table
  const chairSpecs = [
    { angle: 2.32, dist: 0.77, color: 0xe6e6e2 }, // white / light grey
    { angle: 0.78, dist: 0.76, color: 0x7d8288 }, // medium grey
    { angle: -1.35, dist: 0.78, color: 0x3b414a }, // charcoal grey
  ];
  for (const cs of chairSpecs) {
    const c = buildShellChair(cs.color);
    const cx = 2.65 + Math.cos(cs.angle) * cs.dist;
    const cz = 0.55 + Math.sin(cs.angle) * cs.dist;
    c.position.set(cx, 0, cz);
    // Face inward toward (2.65, 0, 0.55)
    c.rotation.y = Math.atan2(2.65 - cx, 0.55 - cz);
    group.add(c);
  }

  // 3. Round side table at (2.25, 0, -1.05)
  const sideTable = new THREE.Group();
  const stRadius = 0.26;
  const stTopY = 0.58;
  const stTopT = 0.025;

  const stTop = new THREE.Mesh(new THREE.CylinderGeometry(stRadius, stRadius, stTopT, 32), oakMat);
  stTop.position.y = stTopY - stTopT / 2;
  sideTable.add(stTop);

  // Tripod splayed legs
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    const pTop = new THREE.Vector3(Math.cos(a) * 0.08, stTopY - stTopT, Math.sin(a) * 0.08);
    const pBot = new THREE.Vector3(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
    const dir = pTop.clone().sub(pBot);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.017, dir.length(), 10),
      legWoodMat,
    );
    leg.position.copy(pTop).add(pBot).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    sideTable.add(leg);
  }

  // Small ceramic cup on side table
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.35 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.075, 16), cupMat);
  cup.position.set(0.05, stTopY + 0.0375, 0.03);
  sideTable.add(cup);

  sideTable.position.set(2.25, 0, -1.05);
  enableShadows(sideTable);
  group.add(sideTable);

  return group;
}

/**
 * Build a lush potted plant with tapered pot, saucer, soil, stems, and layered leaves.
 */
function buildPottedPlant({ potColor, height = 0.95, potRadius = 0.16, potHeight = 0.28, seed = 11 }) {
  const plant = new THREE.Group();
  const rand = seededRandom(seed);

  const potMat = new THREE.MeshStandardMaterial({
    color: potColor,
    roughness: 0.65,
    metalness: 0.05,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x2b1e16,
    roughness: 0.95,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x2e4a22,
    roughness: 0.75,
  });

  // Saucer
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(potRadius * 0.92, potRadius * 0.85, 0.024, 20),
    potMat,
  );
  saucer.position.y = 0.012;
  plant.add(saucer);

  // Tapered pot body
  const potBody = new THREE.Mesh(
    new THREE.CylinderGeometry(potRadius, potRadius * 0.72, potHeight, 24),
    potMat,
  );
  potBody.position.y = 0.02 + potHeight / 2;
  plant.add(potBody);

  // Pot rim
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(potRadius * 1.06, potRadius * 1.02, 0.032, 24),
    potMat,
  );
  rim.position.y = 0.02 + potHeight - 0.012;
  plant.add(rim);

  // Soil disc
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(potRadius * 0.94, potRadius * 0.94, 0.02, 20),
    soilMat,
  );
  soil.position.y = 0.02 + potHeight - 0.025;
  plant.add(soil);

  // Leaf materials in 3 natural green shades
  const leafMats = [0x224c24, 0x2d612d, 0x3a7335].map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.46,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
  );

  // Build 4-5 woody/green stems with lush radiating leaf clusters
  const stemCount = 5;
  const foliageH = height - potHeight;
  const baseTopY = potHeight;

  for (let s = 0; s < stemCount; s++) {
    const angle = (s / stemCount) * Math.PI * 2 + rand() * 0.5;
    const tilt = 0.08 + rand() * 0.22;
    const sHeight = foliageH * (0.55 + rand() * 0.45);

    const stemGroup = new THREE.Group();
    stemGroup.position.set(Math.cos(angle) * 0.03, baseTopY, Math.sin(angle) * 0.03);
    stemGroup.rotation.y = angle;
    stemGroup.rotation.z = tilt;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.013, sHeight, 7),
      stemMat,
    );
    stem.position.y = sHeight / 2;
    stemGroup.add(stem);

    // Leaves along upper 75% of each stem
    const leafCount = 7;
    for (let l = 0; l < leafCount; l++) {
      const t = 0.25 + (l / leafCount) * 0.75;
      const leafL = 0.14 + rand() * 0.11;
      const leafW = 0.055 + rand() * 0.035;

      // Elongated diamond/lanceolate leaf blade
      const leafGeo = new THREE.PlaneGeometry(leafW, leafL, 1, 3);
      const pos = leafGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const py = pos.getY(i);
        const normY = (py + leafL / 2) / leafL; // 0 at base, 1 at tip
        const taper = Math.sin(normY * Math.PI);
        pos.setX(i, pos.getX(i) * taper);
        // Gentle droop curve along leaf length
        pos.setZ(i, -Math.pow(normY, 1.8) * 0.045);
      }
      leafGeo.computeVertexNormals();

      const leaf = new THREE.Mesh(leafGeo, leafMats[(s + l) % leafMats.length]);
      leaf.position.set(0, sHeight * t, 0);
      leaf.rotation.y = l * 2.1 + rand() * 0.6;
      leaf.rotation.x = 0.55 + rand() * 0.55;
      // Shift leaf so its base attaches to the stem
      leaf.translateY(leafL * 0.42);
      stemGroup.add(leaf);
    }

    plant.add(stemGroup);
  }

  enableShadows(plant);
  return plant;
}

/**
 * Build all room furniture: conference table + props, 8 cantilever chairs,
 * 2 rose-pink laptops, right-side café table + side table + 3 shell chairs,
 * and 4 potted plants.
 *
 * @param {THREE.Scene} [scene]
 * @returns {{ furnitureGroup: THREE.Group, chairs: THREE.Group[], laptops: THREE.Group[] }}
 */
export function buildFurniture(scene) {
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'FurnitureGroup';

  const oakTex = createOakTexture(42, 2, 1);
  const oakMat = new THREE.MeshStandardMaterial({
    map: oakTex,
    roughness: 0.48,
    metalness: 0.05,
  });

  // 1. Conference table
  const conferenceTable = buildConferenceTable(oakMat);
  furnitureGroup.add(conferenceTable);

  // 2. 8 black mesh cantilever chairs at exact Row A / Row B coordinates
  const meshTex = createMeshTexture();
  const chairs = [];
  for (const spec of SEAT_SPECS) {
    const chair = buildCantileverChair(meshTex);
    chair.name = `Chair_${spec.id}`;
    chair.position.set(spec.x, 0, spec.z);
    chair.rotation.y = spec.rotY;
    chair.userData = {
      seatId: spec.id,
      row: spec.row,
      x: spec.x,
      z: spec.z,
      rotY: spec.rotY,
    };
    furnitureGroup.add(chair);
    chairs.push(chair);
  }

  // 3. Two rose-pink open laptops in front of the main man, facing +Z (screen <= 0.96m)
  const keyboardTex = createKeyboardTexture();
  const screenTex0 = createLaptopScreenTexture(0);
  const screenTex1 = createLaptopScreenTexture(1);

  const laptop1 = buildRosePinkLaptop(keyboardTex, screenTex0);
  laptop1.name = 'Laptop_Pink_1';
  laptop1.position.set(-1.12, 0.75, 0.04);
  laptop1.rotation.y = 0.06;
  furnitureGroup.add(laptop1);

  const laptop2 = buildRosePinkLaptop(keyboardTex, screenTex1);
  laptop2.name = 'Laptop_Pink_2';
  laptop2.position.set(-0.68, 0.75, -0.02);
  laptop2.rotation.y = -0.14;
  furnitureGroup.add(laptop2);

  const laptops = [laptop1, laptop2];

  // 4. Right-side round oak café table, 3 moulded shell chairs, and side table
  const cafeArea = buildCafeArea(oakMat);
  furnitureGroup.add(cafeArea);

  // 5. 4 lush potted plants
  const plantSpecs = [
    { name: 'Plant_FrontLeft', pos: [-3.35, 0, 1.35], potColor: 0x8b4a2b, height: 0.95, seed: 101 },
    { name: 'Plant_BackLeft', pos: [-3.25, 0, -2.20], potColor: 0x3b3d42, height: 0.85, seed: 202 },
    { name: 'Plant_FrontRight', pos: [3.20, 0, 2.05], potColor: 0x7c4429, height: 1.05, seed: 303 },
    { name: 'Plant_BackRight', pos: [3.25, 0, -2.15], potColor: 0xd8d2c7, height: 1.15, seed: 404 },
  ];
  for (const ps of plantSpecs) {
    const plant = buildPottedPlant(ps);
    plant.name = ps.name;
    plant.position.set(ps.pos[0], ps.pos[1], ps.pos[2]);
    furnitureGroup.add(plant);
  }

  if (scene) {
    scene.add(furnitureGroup);
  }

  return { furnitureGroup, chairs, laptops };
}
