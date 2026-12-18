import * as THREE from 'three';

const ROOM = {
  minX: -3.7,
  maxX: 3.7,
  minZ: -2.6,
  maxZ: 2.6,
  height: 2.7,
  width: 7.4,
  depth: 5.2,
};

function createTileTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  // Base warm cream-white ceramic tile
  ctx.fillStyle = '#e9e3d7';
  ctx.fillRect(0, 0, size, size);

  // Glossy tile surface in roughness map
  rCtx.fillStyle = '#222222';
  rCtx.fillRect(0, 0, size, size);

  // Subtle natural stone/ceramic veining
  const tiles = 2;
  const tilePx = size / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const ox = tx * tilePx;
      const oy = ty * tilePx;
      const grad = ctx.createLinearGradient(ox, oy, ox + tilePx, oy + tilePx);
      const toneShift = (tx + ty) % 2 === 0 ? '#ede7dc' : '#e5dfd3';
      grad.addColorStop(0, toneShift);
      grad.addColorStop(0.55, '#ebe5d9');
      grad.addColorStop(1, '#e3ddd0');
      ctx.fillStyle = grad;
      ctx.fillRect(ox, oy, tilePx, tilePx);

      // Subtle mineral specks
      for (let i = 0; i < 65; i++) {
        const sx = ox + ((i * 73 + tx * 197) % tilePx);
        const sy = oy + ((i * 137 + ty * 89) % tilePx);
        const rad = 1 + (i % 3);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(180,172,158,0.12)' : 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Thin grout lines
  ctx.strokeStyle = '#c5beb0';
  ctx.lineWidth = 5;
  rCtx.strokeStyle = '#c8c8c8';
  rCtx.lineWidth = 6;
  for (let i = 0; i <= tiles; i++) {
    const pos = i * tilePx;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(pos, 0);
    rCtx.lineTo(pos, size);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, pos);
    rCtx.lineTo(size, pos);
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4.6, 3.25);
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4.6, 3.25);
  roughnessMap.anisotropy = 8;

  return { map, roughnessMap };
}

function createWoodStripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c3620';
  ctx.fillRect(0, 0, 256, 1024);

  for (let x = 0; x < 256; x += 2) {
    const shade = Math.sin(x * 0.14) * 14 + Math.cos(x * 0.37) * 8;
    const r = Math.max(40, Math.min(130, 92 + shade));
    const g = Math.max(22, Math.min(85, 54 + shade * 0.65));
    const b = Math.max(12, Math.min(55, 32 + shade * 0.4));
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(x, 0, 2, 1024);
  }

  // Subtle vertical plank seams
  ctx.strokeStyle = 'rgba(28, 15, 8, 0.45)';
  ctx.lineWidth = 2;
  for (const x of [64, 128, 192]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCeilingTileTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ece9e1';
  ctx.fillRect(0, 0, size, size);

  // Acoustic mineral-fiber speckles
  for (let i = 0; i < 2400; i++) {
    const x = (i * 97 + (i % 13) * 31) % size;
    const y = (i * 173 + (i % 17) * 19) % size;
    const r = i % 5 === 0 ? 1.6 : 0.9;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(110, 108, 102, 0.34)' : 'rgba(145, 142, 134, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 8);
  tex.anisotropy = 4;
  return tex;
}

function createSelisePosterTexture() {
  const w = 2048;
  const h = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Atmospheric Alpine dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.0, '#1e2b3a');
  sky.addColorStop(0.35, '#34475c');
  sky.addColorStop(0.68, '#667a8e');
  sky.addColorStop(1.0, '#9ba8b4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit horizon haze
  const haze = ctx.createRadialGradient(w * 0.32, h * 0.45, 40, w * 0.32, h * 0.45, w * 0.65);
  haze.addColorStop(0, 'rgba(215, 224, 232, 0.30)');
  haze.addColorStop(1, 'rgba(215, 224, 232, 0.0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);

  // Helper to draw a mountain ridge polygon
  function drawRidge(points, fillStyle) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (const [px, py] of points) {
      ctx.lineTo(px * w, py * h);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  // Far distant Alpine peaks
  drawRidge(
    [
      [0.0, 0.62], [0.09, 0.42], [0.17, 0.52], [0.28, 0.31], [0.39, 0.48],
      [0.49, 0.36], [0.60, 0.50], [0.71, 0.28], [0.83, 0.46], [0.92, 0.38], [1.0, 0.54],
    ],
    '#526476'
  );

  // Mist band 1
  const mist1 = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.72);
  mist1.addColorStop(0, 'rgba(182, 195, 206, 0.0)');
  mist1.addColorStop(0.55, 'rgba(182, 195, 206, 0.35)');
  mist1.addColorStop(1, 'rgba(182, 195, 206, 0.0)');
  ctx.fillStyle = mist1;
  ctx.fillRect(0, h * 0.42, w, h * 0.30);

  // Midground rugged Alpine range
  drawRidge(
    [
      [0.0, 0.72], [0.07, 0.54], [0.15, 0.60], [0.24, 0.39], [0.33, 0.56],
      [0.44, 0.33], [0.54, 0.55], [0.64, 0.42], [0.76, 0.58], [0.87, 0.36], [0.96, 0.52], [1.0, 0.60],
    ],
    '#324150'
  );

  // Snow facets on midground peaks
  const snowFacets = [
    [[0.24, 0.39], [0.29, 0.48], [0.25, 0.51], [0.21, 0.46]],
    [[0.44, 0.33], [0.50, 0.47], [0.45, 0.50], [0.41, 0.41]],
    [[0.87, 0.36], [0.93, 0.48], [0.88, 0.52], [0.84, 0.44]],
  ];
  for (const facet of snowFacets) {
    ctx.beginPath();
    ctx.moveTo(facet[0][0] * w, facet[0][1] * h);
    for (let i = 1; i < facet.length; i++) {
      ctx.lineTo(facet[i][0] * w, facet[i][1] * h);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(226, 234, 242, 0.52)';
    ctx.fill();
  }

  // Valley mist band 2
  const mist2 = ctx.createLinearGradient(0, h * 0.56, 0, h * 0.88);
  mist2.addColorStop(0, 'rgba(205, 214, 222, 0.0)');
  mist2.addColorStop(0.5, 'rgba(205, 214, 222, 0.42)');
  mist2.addColorStop(1, 'rgba(205, 214, 222, 0.0)');
  ctx.fillStyle = mist2;
  ctx.fillRect(0, h * 0.56, w, h * 0.32);

  // Foreground dramatic dark granite peaks
  drawRidge(
    [
      [0.0, 0.86], [0.11, 0.61], [0.21, 0.74], [0.34, 0.54], [0.46, 0.73],
      [0.58, 0.56], [0.70, 0.72], [0.82, 0.52], [0.93, 0.68], [1.0, 0.64],
    ],
    '#1f2933'
  );

  // Crisp snow ridge highlights on foreground peaks
  const fgSnow = [
    [[0.11, 0.61], [0.17, 0.71], [0.12, 0.73], [0.08, 0.66]],
    [[0.34, 0.54], [0.41, 0.68], [0.36, 0.70], [0.30, 0.61]],
    [[0.58, 0.56], [0.64, 0.68], [0.59, 0.70], [0.55, 0.63]],
    [[0.82, 0.52], [0.88, 0.64], [0.84, 0.67], [0.79, 0.58]],
  ];
  for (const facet of fgSnow) {
    ctx.beginPath();
    ctx.moveTo(facet[0][0] * w, facet[0][1] * h);
    for (let i = 1; i < facet.length; i++) {
      ctx.lineTo(facet[i][0] * w, facet[i][1] * h);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(236, 242, 248, 0.68)';
    ctx.fill();
  }

  // Subtle lower mist fade
  const lowMist = ctx.createLinearGradient(0, h * 0.75, 0, h);
  lowMist.addColorStop(0, 'rgba(30, 40, 50, 0.0)');
  lowMist.addColorStop(1, 'rgba(22, 30, 38, 0.45)');
  ctx.fillStyle = lowMist;
  ctx.fillRect(0, h * 0.75, w, h * 0.25);

  // Top-right white SELISE logo (emblem + crisp sans-serif wordmark)
  const logoY = 112;
  const wordX = w - 82;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '700 72px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 12;
  ctx.fillText('SELISE', wordX, logoY);

  // Geometric emblem to the left of SELISE wordmark
  const textW = ctx.measureText('SELISE').width;
  const iconCx = wordX - textW - 46;
  const iconCy = logoY - 2;
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const vx = iconCx + Math.cos(angle) * 26;
    const vy = iconCy + Math.sin(angle) * 26;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(iconCx - 10, iconCy + 6);
  ctx.lineTo(iconCx, iconCy - 11);
  ctx.lineTo(iconCx + 10, iconCy + 6);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPlaqueTexture() {
  const w = 1024;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Charcoal plate background
  ctx.fillStyle = '#25282e';
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.05)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Thin crisp inner border
  ctx.strokeStyle = 'rgba(235, 240, 245, 0.25)';
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Crisp light sans-serif text
  ctx.fillStyle = '#f2f4f7';
  ctx.font = '600 84px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MEETING ROOM', w / 2, h / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function addWallAndFloor(roomGroup) {
  // Glossy tiled floor
  const { map: tileMap, roughnessMap: tileRoughMap } = createTileTextures();
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: tileMap,
    roughnessMap: tileRoughMap,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.9,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.depth), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0);
  floor.receiveShadow = true;
  floor.name = 'roomFloor';
  roomGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xa1a7ae,
    roughness: 0.86,
    metalness: 0.02,
  });

  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    roughness: 0.55,
    metalness: 0.05,
  });

  // Left wall (x = -3.7, NO door)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.10, ROOM.height, ROOM.depth + 0.16), wallMat);
  leftWall.position.set(ROOM.minX - 0.05, ROOM.height / 2, 0);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  // Left wall baseboard (from wood strip edge to front corner)
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 4.85), baseboardMat);
  leftBase.position.set(ROOM.minX + 0.009, 0.055, 0.175);
  roomGroup.add(leftBase);

  // Left wall vertical wood strip z[-2.55, -2.25]
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodStripTexture(),
    roughness: 0.62,
    metalness: 0.04,
  });
  const woodStrip = new THREE.Mesh(new THREE.BoxGeometry(0.028, ROOM.height, 0.30), woodMat);
  woodStrip.position.set(ROOM.minX + 0.014, ROOM.height / 2, -2.40);
  woodStrip.receiveShadow = true;
  roomGroup.add(woodStrip);

  // Right wall (x = 3.7)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.10, ROOM.height, ROOM.depth + 0.16), wallMat);
  rightWall.position.set(ROOM.maxX + 0.05, ROOM.height / 2, 0);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, ROOM.depth), baseboardMat);
  rightBase.position.set(ROOM.maxX - 0.01, 0.07, 0);
  roomGroup.add(rightBase);

  // Front wall solid section x[-1.50, 3.70] (glass door is x[-3.70, -1.50])
  const frontSolidWidth = ROOM.maxX - (-1.50);
  const frontSolid = new THREE.Mesh(
    new THREE.BoxGeometry(frontSolidWidth + 0.08, ROOM.height, 0.10),
    wallMat
  );
  frontSolid.position.set(-1.50 + frontSolidWidth / 2 + 0.04, ROOM.height / 2, ROOM.maxZ + 0.05);
  frontSolid.receiveShadow = true;
  roomGroup.add(frontSolid);

  const frontBase = new THREE.Mesh(new THREE.BoxGeometry(frontSolidWidth, 0.11, 0.018), baseboardMat);
  frontBase.position.set(-1.50 + frontSolidWidth / 2, 0.055, ROOM.maxZ - 0.009);
  roomGroup.add(frontBase);

  // Back wall piers & low window sill curb
  const backLeftPier = new THREE.Mesh(new THREE.BoxGeometry(0.89, ROOM.height, 0.10), wallMat);
  backLeftPier.position.set(-3.295, ROOM.height / 2, ROOM.minZ - 0.05);
  backLeftPier.receiveShadow = true;
  roomGroup.add(backLeftPier);

  const backRightPier = new THREE.Mesh(new THREE.BoxGeometry(0.10, ROOM.height, 0.10), wallMat);
  backRightPier.position.set(3.70, ROOM.height / 2, ROOM.minZ - 0.05);
  roomGroup.add(backRightPier);

  const windowSill = new THREE.Mesh(
    new THREE.BoxGeometry(6.50, 0.05, 0.10),
    new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.55, metalness: 0.25 })
  );
  windowSill.position.set(0.40, 0.025, ROOM.minZ - 0.02);
  roomGroup.add(windowSill);
}

function addLeftWallFixtures(roomGroup) {
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.42,
    metalness: 0.45,
  });

  // Black-framed white roller blind panel at x = -3.7, z[0.55, 1.85], y[0.02, 2.18]
  const panelCenterZ = (0.55 + 1.85) / 2;
  const panelW = 1.30;
  const panelH = 2.16;

  // Outer black frame bars
  const frameT = 0.045;
  const frameD = 0.04;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameD, frameT, panelW), darkFrameMat);
  topBar.position.set(ROOM.minX + 0.02, 2.18 - frameT / 2, panelCenterZ);
  roomGroup.add(topBar);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(frameD, frameT, panelW), darkFrameMat);
  botBar.position.set(ROOM.minX + 0.02, 0.02 + frameT / 2, panelCenterZ);
  roomGroup.add(botBar);

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(frameD, panelH, frameT), darkFrameMat);
  leftBar.position.set(ROOM.minX + 0.02, 1.10, 0.55 + frameT / 2);
  roomGroup.add(leftBar);

  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(frameD, panelH, frameT), darkFrameMat);
  rightBar.position.set(ROOM.minX + 0.02, 1.10, 1.85 - frameT / 2);
  roomGroup.add(rightBar);

  // Dark recessed backing behind the blind
  const glassBack = new THREE.Mesh(
    new THREE.PlaneGeometry(panelW - 0.08, panelH - 0.08),
    new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.25, metalness: 0.3 })
  );
  glassBack.rotation.y = Math.PI / 2;
  glassBack.position.set(ROOM.minX + 0.008, 1.10, panelCenterZ);
  roomGroup.add(glassBack);

  // Cream-white roller blind fabric
  const blindMat = new THREE.MeshStandardMaterial({
    color: 0xece8dc,
    roughness: 0.88,
    metalness: 0.02,
  });
  const blindMesh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 2.02, panelW - 0.11), blindMat);
  blindMesh.position.set(ROOM.minX + 0.025, 1.11, panelCenterZ);
  blindMesh.receiveShadow = true;
  roomGroup.add(blindMesh);

  // Top roller tube & pull cord
  const rollerTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, panelW - 0.09, 16),
    new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.5 })
  );
  rollerTube.rotation.x = Math.PI / 2;
  rollerTube.position.set(ROOM.minX + 0.032, 2.11, panelCenterZ);
  roomGroup.add(rollerTube);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 1.35, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.6 })
  );
  cord.position.set(ROOM.minX + 0.038, 1.42, 0.60);
  roomGroup.add(cord);

  // Split AC unit above the blind: y[2.22, 2.52], z[0.55, 1.85]
  const acGroup = new THREE.Group();
  const acBodyMat = new THREE.MeshStandardMaterial({
    color: 0xe9e7df,
    roughness: 0.36,
    metalness: 0.06,
  });
  const acBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.29, 1.28), acBodyMat);
  acBody.position.set(ROOM.minX + 0.11, 2.37, panelCenterZ);
  acBody.castShadow = true;
  acBody.receiveShadow = true;
  acGroup.add(acBody);

  // Rounded front bevel cap
  const acFront = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 1.26), acBodyMat);
  acFront.position.set(ROOM.minX + 0.225, 2.38, panelCenterZ);
  acGroup.add(acFront);

  // Bottom louver vent slot
  const louver = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.036, 1.18),
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.6 })
  );
  louver.position.set(ROOM.minX + 0.215, 2.255, panelCenterZ);
  acGroup.add(louver);

  // Subtle status LED
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.012, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x45d66b, emissive: 0x35c95b, emissiveIntensity: 1.4 })
  );
  led.position.set(ROOM.minX + 0.236, 2.31, 1.72);
  acGroup.add(led);

  roomGroup.add(acGroup);
}

function addBackWindowWall(roomGroup) {
  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c21,
    roughness: 0.42,
    metalness: 0.50,
  });

  const winMinX = -2.85;
  const winMaxX = 3.65;
  const winMinY = 0.05;
  const winMaxY = 2.68;
  const winW = winMaxX - winMinX;
  const winH = winMaxY - winMinY;
  const winCenterX = (winMinX + winMaxX) / 2;
  const winCenterY = (winMinY + winMaxY) / 2;
  const winZ = ROOM.minZ;

  // Perimeter frame
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.055, 0.08), mullionMat);
  topFrame.position.set(winCenterX, winMaxY - 0.027, winZ);
  roomGroup.add(topFrame);

  const botFrame = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.05, 0.08), mullionMat);
  botFrame.position.set(winCenterX, winMinY + 0.025, winZ);
  roomGroup.add(botFrame);

  // Vertical mullions (main divider at x=-0.35 + secondary mullions)
  const vMullions = [
    { x: winMinX + 0.025, w: 0.05 },
    { x: -1.60, w: 0.042 },
    { x: -0.35, w: 0.065 },
    { x: 1.00, w: 0.042 },
    { x: 2.35, w: 0.042 },
    { x: winMaxX - 0.025, w: 0.05 },
  ];
  for (const m of vMullions) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(m.w, winH, 0.075), mullionMat);
    bar.position.set(m.x, winCenterY, winZ);
    bar.castShadow = true;
    roomGroup.add(bar);
  }

  // Horizontal transoms
  for (const ty of [0.98, 1.98]) {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.042, 0.07), mullionMat);
    hBar.position.set(winCenterX, ty, winZ);
    hBar.castShadow = true;
    roomGroup.add(hBar);
  }

  // Clear glass pane
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8dff2,
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    metalness: 0.12,
    reflectivity: 0.7,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.06, winH - 0.06), glassMat);
  glass.position.set(winCenterX, winCenterY, winZ);
  roomGroup.add(glass);

  // White roller blinds lowered 40% to y = 1.62
  const blindTopY = 2.65;
  const blindBotY = 1.62;
  const blindH = blindTopY - blindBotY;
  const blindCenterY = (blindTopY + blindBotY) / 2;
  const blindZ = winZ + 0.065;

  const blindMat = new THREE.MeshStandardMaterial({
    color: 0xdedbd3,
    roughness: 0.88,
    metalness: 0.02,
    transparent: true,
    opacity: 0.93,
    side: THREE.DoubleSide,
  });
  const hemMat = new THREE.MeshStandardMaterial({
    color: 0xc6c3bc,
    roughness: 0.45,
    metalness: 0.35,
  });
  const rollerHousingMat = new THREE.MeshStandardMaterial({
    color: 0xe6e3dc,
    roughness: 0.5,
  });

  const blindBays = [
    { x1: -2.82, x2: -0.39 },
    { x1: -0.31, x2: 3.62 },
  ];
  for (const bay of blindBays) {
    const bw = bay.x2 - bay.x1;
    const bcx = (bay.x1 + bay.x2) / 2;

    const fabric = new THREE.Mesh(new THREE.PlaneGeometry(bw, blindH), blindMat);
    fabric.position.set(bcx, blindCenterY, blindZ);
    fabric.receiveShadow = true;
    roomGroup.add(fabric);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, bw, 14), rollerHousingMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(bcx, blindTopY, blindZ);
    roomGroup.add(tube);

    const hem = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.018, 0.012), hemMat);
    hem.position.set(bcx, blindBotY, blindZ);
    roomGroup.add(hem);
  }
}

function addRightSelisePoster(roomGroup) {
  // Poster bounds: x = 3.67, z[-2.15, 2.15], y[0.35, 2.45]
  const posterW = 4.30;
  const posterH = 2.10;
  const centerY = 1.40;

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, posterH + 0.02, posterW + 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.5, metalness: 0.3 })
  );
  backing.position.set(3.685, centerY, 0);
  roomGroup.add(backing);

  const posterTex = createSelisePosterTexture();
  const posterMat = new THREE.MeshStandardMaterial({
    map: posterTex,
    roughness: 0.42,
    metalness: 0.03,
  });
  const posterFace = new THREE.Mesh(new THREE.PlaneGeometry(posterW, posterH), posterMat);
  // Facing -X into the room; +u maps to +Z (right when facing +X), so right-reading
  posterFace.rotation.y = -Math.PI / 2;
  posterFace.position.set(3.67, centerY, 0);
  posterFace.receiveShadow = true;
  posterFace.name = 'selisePoster';
  roomGroup.add(posterFace);
}

function addEntranceAndHallway(roomGroup) {
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c21,
    roughness: 0.4,
    metalness: 0.5,
  });

  // Door opening x[-3.70, -1.50], y[0, 2.40] at z = 2.60
  const doorH = 2.40;
  const doorZ = ROOM.maxZ;

  // Perimeter jambs
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.055, ROOM.height, 0.09), frameMat);
  leftJamb.position.set(-3.672, ROOM.height / 2, doorZ);
  roomGroup.add(leftJamb);

  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.055, ROOM.height, 0.09), frameMat);
  rightJamb.position.set(-1.528, ROOM.height / 2, doorZ);
  roomGroup.add(rightJamb);

  // Header transom bar at y = 2.40 and top bar at y = 2.70
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.05, 0.09), frameMat);
  headerBar.position.set(-2.60, doorH, doorZ);
  roomGroup.add(headerBar);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.045, 0.09), frameMat);
  topBar.position.set(-2.60, ROOM.height - 0.022, doorZ);
  roomGroup.add(topBar);

  // Slim vertical stile separating fixed sidelight (-3.65..-2.75) and door leaf (-2.75..-1.55)
  const midStile = new THREE.Mesh(new THREE.BoxGeometry(0.04, doorH, 0.065), frameMat);
  midStile.position.set(-2.75, doorH / 2, doorZ);
  roomGroup.add(midStile);

  // Transparent glass door & sidelight + transom
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8eaf5,
    transparent: true,
    opacity: 0.17,
    roughness: 0.05,
    metalness: 0.14,
    reflectivity: 0.8,
    depthWrite: false,
  });
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.10, ROOM.height - 0.06), doorGlassMat);
  doorGlass.position.set(-2.60, ROOM.height / 2, doorZ);
  roomGroup.add(doorGlass);

  // Vertical pull handle at x = -1.72
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d34,
    roughness: 0.28,
    metalness: 0.85,
  });
  for (const hz of [doorZ - 0.055, doorZ + 0.055]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 16), handleMat);
    bar.position.set(-1.72, 1.18, hz);
    roomGroup.add(bar);
  }
  for (const sy of [0.92, 1.44]) {
    const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.11, 12), handleMat);
    standoff.rotation.x = Math.PI / 2;
    standoff.position.set(-1.72, sy, doorZ);
    roomGroup.add(standoff);
  }

  // Charcoal 'MEETING ROOM' plaque facing -Z at (-1.12, 1.48, 2.57)
  const plaqueW = 0.42;
  const plaqueH = 0.14;
  const plaqueBacking = new THREE.Mesh(
    new THREE.BoxGeometry(plaqueW, plaqueH, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x1c1e23, roughness: 0.4, metalness: 0.4 })
  );
  plaqueBacking.position.set(-1.12, 1.48, 2.58);
  roomGroup.add(plaqueBacking);

  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(plaqueW - 0.008, plaqueH - 0.008),
    new THREE.MeshStandardMaterial({
      map: createPlaqueTexture(),
      roughness: 0.35,
      metalness: 0.1,
    })
  );
  // Facing -Z into room; rotation.y = Math.PI makes +u map to -X (right when facing +Z)
  plaqueFace.rotation.y = Math.PI;
  plaqueFace.position.set(-1.12, 1.48, 2.57);
  plaqueFace.name = 'meetingRoomPlaque';
  roomGroup.add(plaqueFace);

  // Recessed exterior hallway z[2.6, 5.2]
  const hallGroup = new THREE.Group();
  hallGroup.name = 'exteriorHallway';
  const hallMinX = -3.85;
  const hallMaxX = -0.75;
  const hallW = hallMaxX - hallMinX;
  const hallD = 2.60;
  const hallCenterX = (hallMinX + hallMaxX) / 2;
  const hallCenterZ = 3.90;

  const hallWallMat = new THREE.MeshStandardMaterial({ color: 0x8f969e, roughness: 0.85 });
  const hallFloorMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.32, metalness: 0.05 });

  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallD), hallFloorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(hallCenterX, 0.001, hallCenterZ);
  hallGroup.add(hallFloor);

  const hallCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallD),
    new THREE.MeshStandardMaterial({ color: 0xdcd9d0, roughness: 0.9 })
  );
  hallCeil.rotation.x = Math.PI / 2;
  hallCeil.position.set(hallCenterX, ROOM.height, hallCenterZ);
  hallGroup.add(hallCeil);

  const hallLeft = new THREE.Mesh(new THREE.PlaneGeometry(hallD, ROOM.height), hallWallMat);
  hallLeft.rotation.y = Math.PI / 2;
  hallLeft.position.set(hallMinX, ROOM.height / 2, hallCenterZ);
  hallGroup.add(hallLeft);

  const hallRight = new THREE.Mesh(new THREE.PlaneGeometry(hallD, ROOM.height), hallWallMat);
  hallRight.rotation.y = -Math.PI / 2;
  hallRight.position.set(hallMaxX, ROOM.height / 2, hallCenterZ);
  hallGroup.add(hallRight);

  const hallBack = new THREE.Mesh(new THREE.PlaneGeometry(hallW, ROOM.height), hallWallMat);
  hallBack.rotation.y = Math.PI;
  hallBack.position.set(hallCenterX, ROOM.height / 2, 5.20);
  hallGroup.add(hallBack);

  // Subtle hallway accent door frame at z = 5.18
  const hallAccent = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.20, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x563925, roughness: 0.65 })
  );
  hallAccent.position.set(-2.30, 1.10, 5.17);
  hallGroup.add(hallAccent);

  // Hallway ceiling downlight
  const hallLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.015, 20),
    new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffe4b8, emissiveIntensity: 1.5 })
  );
  hallLamp.position.set(-2.35, ROOM.height - 0.01, 3.85);
  hallGroup.add(hallLamp);

  const hallLight = new THREE.PointLight(0xffdfb8, 1.1, 6.0, 1.8);
  hallLight.position.set(-2.35, 2.45, 3.85);
  hallGroup.add(hallLight);

  roomGroup.add(hallGroup);
}

function buildCeiling() {
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'ceilingGroup';

  // Acoustic ceiling tiles slab
  const ceilMat = new THREE.MeshStandardMaterial({
    map: createCeilingTileTexture(),
    roughness: 0.92,
    metalness: 0.02,
  });
  const ceilPlane = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.depth), ceilMat);
  ceilPlane.rotation.x = Math.PI / 2;
  ceilPlane.position.set(0, ROOM.height, 0);
  ceilingGroup.add(ceilPlane);

  // Black T-bar suspended grid
  const gridMat = new THREE.MeshStandardMaterial({
    color: 0x15171b,
    roughness: 0.45,
    metalness: 0.35,
  });
  const gridY = ROOM.height - 0.008;

  const zLines = 8;
  for (let i = 0; i <= zLines; i++) {
    const z = ROOM.minZ + (i / zLines) * ROOM.depth;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(ROOM.width, 0.016, 0.026), gridMat);
    bar.position.set(0, gridY, z);
    ceilingGroup.add(bar);
  }

  const xLines = 12;
  for (let i = 0; i <= xLines; i++) {
    const x = ROOM.minX + (i / xLines) * ROOM.width;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.016, ROOM.depth), gridMat);
    bar.position.set(x, gridY, 0);
    ceilingGroup.add(bar);
  }

  // Square 4-way AC cassettes
  const cassetteFrameMat = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.5 });
  const cassetteSlotMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.7 });
  const cassettePositions = [
    [-2.16, 0.975],
    [0.92, -0.975],
    [2.16, 0.975],
  ];
  for (const [cx, cz] of cassettePositions) {
    const cGroup = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.56), cassetteFrameMat);
    outer.position.set(cx, ROOM.height - 0.012, cz);
    cGroup.add(outer);

    const innerDark = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.42), cassetteSlotMat);
    innerDark.position.set(cx, ROOM.height - 0.014, cz);
    cGroup.add(innerDark);

    const centerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.24), cassetteFrameMat);
    centerPlate.position.set(cx, ROOM.height - 0.015, cz);
    cGroup.add(centerPlate);

    ceilingGroup.add(cGroup);
  }

  // Recessed circular downlights
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf2f0eb, roughness: 0.4 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xfff3db,
    emissive: 0xffe8c2,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const downlightCoords = [
    [-2.77, -1.62], [-2.77, 0.32], [-2.77, 1.62],
    [-0.92, -1.62], [-0.92, 1.62],
    [0.31, 0.97], [0.31, -1.62],
    [1.54, 1.62], [2.77, -1.62], [2.77, 0.32], [2.77, 1.62],
  ];
  for (const [dx, dz] of downlightCoords) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 20), trimMat);
    bezel.position.set(dx, ROOM.height - 0.008, dz);
    ceilingGroup.add(bezel);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.016, 20), ledMat);
    disc.position.set(dx, ROOM.height - 0.01, dz);
    ceilingGroup.add(disc);
  }

  // Black track light near back window
  const trackGroup = new THREE.Group();
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.38, metalness: 0.55 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.025, 0.036), trackMat);
  rail.position.set(1.15, ROOM.height - 0.04, -1.85);
  trackGroup.add(rail);

  for (const sx of [0.48, 1.15, 1.82]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), trackMat);
    stem.position.set(sx, ROOM.height - 0.07, -1.85);
    trackGroup.add(stem);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.085, 14), trackMat);
    head.rotation.x = Math.PI / 4;
    head.position.set(sx, ROOM.height - 0.11, -1.83);
    trackGroup.add(head);
  }
  ceilingGroup.add(trackGroup);

  // 3 black pendant lamps over conference table: x = -0.75, 0.30, 1.35, z = -0.25, bulb y = 2.02
  const pendantLights = [];
  const pendantX = [-0.75, 0.30, 1.35];
  const pendantZ = -0.25;
  const bulbY = 2.02;

  const cordMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.6 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.32, metalness: 0.65 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xb8bdc4, roughness: 0.25, metalness: 0.85 });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e6,
    emissive: 0xffdfad,
    emissiveIntensity: 1.25,
    roughness: 0.28,
    transparent: true,
    opacity: 0.92,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff1d0,
    emissiveIntensity: 2.2,
  });

  for (const px of pendantX) {
    const pGroup = new THREE.Group();

    // Canopy
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), capMat);
    canopy.position.set(px, ROOM.height - 0.01, pendantZ);
    pGroup.add(canopy);

    // Cord from y=2.69 down to y=2.25
    const cordH = ROOM.height - 2.25;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, cordH, 8), cordMat);
    cord.position.set(px, 2.25 + cordH / 2, pendantZ);
    pGroup.add(cord);

    // Black upper cap y[2.14, 2.25]
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.11, 20), capMat);
    cap.position.set(px, 2.195, pendantZ);
    pGroup.add(cap);

    // Metallic accent collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.012, 20), ringMat);
    collar.position.set(px, 2.14, pendantZ);
    pGroup.add(collar);

    // Frosted glowing diffuser cylinder y[1.94, 2.14]
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.20, 20), shadeMat);
    shade.position.set(px, 2.04, pendantZ);
    pGroup.add(shade);

    // Bulb centered at y = 2.02
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 14), bulbMat);
    bulb.position.set(px, bulbY, pendantZ);
    pGroup.add(bulb);

    const light = new THREE.PointLight(0xffdfb8, 1.15, 5.8, 1.6);
    light.position.set(px, bulbY, pendantZ);
    pGroup.add(light);
    pendantLights.push(light);

    ceilingGroup.add(pGroup);
  }

  return { ceilingGroup, pendantLights };
}

export function buildRoom(scene) {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'roomGroup';

  addWallAndFloor(roomGroup);
  addLeftWallFixtures(roomGroup);
  addBackWindowWall(roomGroup);
  addRightSelisePoster(roomGroup);
  addEntranceAndHallway(roomGroup);

  const { ceilingGroup, pendantLights } = buildCeiling();

  if (scene) {
    scene.add(roomGroup);
    scene.add(ceilingGroup);
  }

  return { roomGroup, ceilingGroup, pendantLights };
}
