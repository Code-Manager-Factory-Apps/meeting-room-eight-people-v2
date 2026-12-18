import * as THREE from 'three';
import {
  createTileFloorTexture,
  createCeilingTileTexture,
  createOakTexture,
  createAlpinePosterTexture,
  createPlaqueTexture,
} from './textures.js';

const ROOM_W = 7.4; // x in [-3.7, 3.7]
const ROOM_D = 5.2; // z in [-2.6, 2.6]
const ROOM_H = 2.7; // y in [0, 2.7]
const HALF_W = ROOM_W / 2; // 3.7
const HALF_D = ROOM_D / 2; // 2.6

function addBox(parent, w, h, d, x, y, z, material, { castShadow = false, receiveShadow = false, name = '' } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

export function buildRoom(scene, { envMap = null } = {}) {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'RoomGroup';

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'CeilingGroup';

  // Shared architectural materials
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xd0d2d4,
    roughness: 0.88,
    metalness: 0.02,
  });

  const frontWallMat = new THREE.MeshStandardMaterial({
    color: 0xd5d4cf,
    roughness: 0.88,
    metalness: 0.02,
  });

  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d21,
    roughness: 0.34,
    metalness: 0.65,
    envMap,
    envMapIntensity: 0.5,
  });

  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d32,
    roughness: 0.55,
    metalness: 0.15,
  });

  const blindMat = new THREE.MeshStandardMaterial({
    color: 0xf1efe8,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });

  const blindHardwareMat = new THREE.MeshStandardMaterial({
    color: 0xd8d6cf,
    roughness: 0.45,
    metalness: 0.25,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8ecff,
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    metalness: 0.08,
    reflectivity: 0.88,
    envMap,
    envMapIntensity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea4d8,
    transparent: true,
    opacity: 0.17,
    roughness: 0.05,
    metalness: 0.08,
    reflectivity: 0.88,
    envMap,
    envMapIntensity: 0.75,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde3,
    roughness: 0.22,
    metalness: 0.88,
    envMap,
    envMapIntensity: 0.8,
  });

  // ---------------------------------------------------------------------------
  // 1. GLOSSY IVORY TILED FLOOR (y = 0)
  // ---------------------------------------------------------------------------
  const floorTex = createTileFloorTexture(ROOM_W / 1.2, ROOM_D / 1.2);
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: floorTex,
    color: 0xd4cdc1,
    roughness: 0.11,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.07,
    reflectivity: 0.92,
    envMap,
    envMapIntensity: 1.0,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, 0);
  floorMesh.receiveShadow = true;
  floorMesh.name = 'TiledFloor';
  roomGroup.add(floorMesh);

  // ---------------------------------------------------------------------------
  // 2. LEFT WALL (x = -3.7, NO DOOR) + SPLIT AC + TALL WHITE BLIND + WALNUT STRIP
  // ---------------------------------------------------------------------------
  const leftWallGroup = new THREE.Group();
  leftWallGroup.name = 'LeftWall';
  addBox(leftWallGroup, 0.12, ROOM_H, ROOM_D + 0.12, -HALF_W - 0.06, ROOM_H / 2, 0, wallMat, { receiveShadow: true });
  addBox(leftWallGroup, 0.02, 0.07, ROOM_D, -HALF_W + 0.01, 0.035, 0, baseboardMat, { receiveShadow: true });

  // Walnut vertical accent strip near back-left corner (-3.67, 1.35, -2.45)
  const walnutTex = createOakTexture(0.5, 2.5);
  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    color: 0x7b4c2a,
    roughness: 0.52,
    metalness: 0.05,
  });
  addBox(leftWallGroup, 0.04, ROOM_H, 0.22, -3.67, 1.35, -2.45, walnutMat, { castShadow: true, receiveShadow: true, name: 'WalnutStrip' });

  // Tall white roller blind panel at x = -3.66, z in [0.15, 1.55], y in [0.05, 2.20]
  const leftBlindGroup = new THREE.Group();
  leftBlindGroup.name = 'LeftWallBlind';
  // Dark framing mullions around the blind recess
  addBox(leftBlindGroup, 0.045, 2.19, 0.045, -3.675, 1.125, 0.13, mullionMat, { castShadow: true });
  addBox(leftBlindGroup, 0.045, 2.19, 0.045, -3.675, 1.125, 1.57, mullionMat, { castShadow: true });
  addBox(leftBlindGroup, 0.045, 0.045, 1.48, -3.675, 2.21, 0.85, mullionMat);
  addBox(leftBlindGroup, 0.045, 0.045, 1.48, -3.675, 0.04, 0.85, mullionMat);
  // Dark backing behind blind
  addBox(leftBlindGroup, 0.01, 2.15, 1.40, -3.69, 1.125, 0.85, mullionMat);
  // White blind fabric
  const leftBlindFabric = new THREE.Mesh(new THREE.PlaneGeometry(1.40, 2.15), blindMat);
  leftBlindFabric.rotation.y = Math.PI / 2;
  leftBlindFabric.position.set(-3.66, 1.125, 0.85);
  leftBlindFabric.receiveShadow = true;
  leftBlindGroup.add(leftBlindFabric);
  // Top roller tube & bottom weighted bar
  const leftRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.40, 14), blindHardwareMat);
  leftRoller.rotation.x = Math.PI / 2;
  leftRoller.position.set(-3.64, 2.18, 0.85);
  leftBlindGroup.add(leftRoller);
  addBox(leftBlindGroup, 0.02, 0.028, 1.40, -3.655, 0.065, 0.85, blindHardwareMat);
  leftWallGroup.add(leftBlindGroup);

  // Split AC unit at (-3.58, 2.38, 0.85)
  const acGroup = new THREE.Group();
  acGroup.name = 'SplitAC';
  acGroup.position.set(-3.58, 2.38, 0.85);
  const acBodyMat = new THREE.MeshStandardMaterial({ color: 0xf0eee7, roughness: 0.34, metalness: 0.08 });
  const acDarkMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.5, metalness: 0.2 });
  // Main chassis
  addBox(acGroup, 0.22, 0.29, 1.12, 0, 0, 0, acBodyMat, { castShadow: true, receiveShadow: true });
  // Rounded lower front fascia
  addBox(acGroup, 0.03, 0.20, 1.10, 0.11, 0.03, 0, acBodyMat);
  // Dark exhaust louver slot
  addBox(acGroup, 0.03, 0.045, 0.96, 0.105, -0.095, 0, acDarkMat);
  // Louver vane
  addBox(acGroup, 0.04, 0.012, 0.94, 0.115, -0.105, 0, acBodyMat);
  // Status LED & silver badge
  addBox(acGroup, 0.01, 0.015, 0.06, 0.118, 0.02, -0.36, steelMat);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.4 });
  addBox(acGroup, 0.012, 0.012, 0.012, 0.118, -0.04, 0.42, ledMat);
  leftWallGroup.add(acGroup);

  roomGroup.add(leftWallGroup);

  // ---------------------------------------------------------------------------
  // 3. RIGHT WALL (x = 3.7) + ALPINE & SELISE POSTER
  // ---------------------------------------------------------------------------
  const rightWallGroup = new THREE.Group();
  rightWallGroup.name = 'RightWall';
  addBox(rightWallGroup, 0.12, ROOM_H, ROOM_D + 0.12, HALF_W + 0.06, ROOM_H / 2, 0, wallMat, { receiveShadow: true });
  addBox(rightWallGroup, 0.02, 0.07, ROOM_D, HALF_W - 0.01, 0.035, 0, baseboardMat, { receiveShadow: true });

  // Alpine + SELISE poster at (3.66, 1.42, 0.10), 3.4 x 1.85m, rotY = -Math.PI/2 (faces -X, SELISE top-right +Z)
  const posterW = 3.40;
  const posterH = 1.85;
  const posterGroup = new THREE.Group();
  posterGroup.name = 'AlpinePoster';
  posterGroup.position.set(3.66, 1.42, 0.10);
  posterGroup.rotation.y = -Math.PI / 2;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.45, metalness: 0.35 });
  addBox(posterGroup, posterW + 0.04, posterH + 0.04, 0.024, 0, 0, -0.012, frameMat, { castShadow: true });

  const posterTex = createAlpinePosterTexture();
  const posterFaceMat = new THREE.MeshStandardMaterial({
    map: posterTex,
    roughness: 0.38,
    metalness: 0.04,
  });
  const posterFace = new THREE.Mesh(new THREE.PlaneGeometry(posterW, posterH), posterFaceMat);
  posterFace.position.z = 0.002;
  posterFace.receiveShadow = true;
  posterGroup.add(posterFace);
  rightWallGroup.add(posterGroup);

  roomGroup.add(rightWallGroup);

  // ---------------------------------------------------------------------------
  // 4. WINDOW WALL (z = -2.6) + DARK MULLIONS + 40% WHITE BLINDS
  // ---------------------------------------------------------------------------
  const windowWallGroup = new THREE.Group();
  windowWallGroup.name = 'WindowWall';

  // Left & right piers, sill, header around opening x in [-3.35, 3.35], y in [0.08, 2.62]
  addBox(windowWallGroup, 0.35, ROOM_H, 0.14, -3.525, ROOM_H / 2, -HALF_D - 0.07, wallMat, { receiveShadow: true });
  addBox(windowWallGroup, 0.35, ROOM_H, 0.14, 3.525, ROOM_H / 2, -HALF_D - 0.07, wallMat, { receiveShadow: true });
  addBox(windowWallGroup, 6.70, 0.08, 0.14, 0, 0.04, -HALF_D - 0.07, wallMat, { receiveShadow: true });
  addBox(windowWallGroup, 6.70, 0.08, 0.14, 0, 2.66, -HALF_D - 0.07, wallMat, { receiveShadow: true });

  // Outer perimeter mullions & single central divider mullion (2 large window panes)
  const mullionZ = -HALF_D - 0.02;
  const verticalMullionXs = [-3.35, 0.0, 3.35];
  for (const mx of verticalMullionXs) {
    addBox(windowWallGroup, 0.06, 2.54, 0.085, mx, 1.35, mullionZ, mullionMat, { castShadow: true });
  }
  // Top, bottom, and mid-height horizontal transoms
  addBox(windowWallGroup, 6.75, 0.055, 0.08, 0, 2.60, mullionZ, mullionMat);
  addBox(windowWallGroup, 6.75, 0.055, 0.08, 0, 0.10, mullionZ, mullionMat);
  addBox(windowWallGroup, 6.70, 0.045, 0.07, 0, 1.32, mullionZ, mullionMat, { castShadow: true });

  // Clear cool-tinted glass panes
  const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(6.70, 2.54), windowGlassMat);
  windowGlass.position.set(0, 1.35, mullionZ);
  windowWallGroup.add(windowGlass);

  // White roller blinds lowered 40% (y = 2.62 .. 1.62) across the 2 large bays
  const blindBays = [
    { x1: -3.31, x2: -0.04 },
    { x1: 0.04, x2: 3.31 },
  ];
  const blindTopY = 2.62;
  const blindBottomY = 1.62;
  const blindH = blindTopY - blindBottomY; // 1.00m (40% of 2.54m)
  const blindCenterY = (blindTopY + blindBottomY) / 2; // 2.12

  for (const bay of blindBays) {
    const bw = bay.x2 - bay.x1;
    const bx = (bay.x1 + bay.x2) / 2;
    const blindPlane = new THREE.Mesh(new THREE.PlaneGeometry(bw, blindH), blindMat);
    blindPlane.position.set(bx, blindCenterY, -HALF_D + 0.035);
    blindPlane.castShadow = true;
    blindPlane.receiveShadow = true;
    windowWallGroup.add(blindPlane);

    // Top roller tube
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, bw, 12), blindHardwareMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(bx, blindTopY - 0.02, -HALF_D + 0.045);
    windowWallGroup.add(roller);

    // Weighted bottom hem bar
    addBox(windowWallGroup, bw, 0.024, 0.018, bx, blindBottomY + 0.012, -HALF_D + 0.035, blindHardwareMat);
  }

  roomGroup.add(windowWallGroup);

  // ---------------------------------------------------------------------------
  // 5. FRONT WALL (z = 2.6) + GLASS ENTRANCE DOOR + HANDLE + CORRIDOR + PLAQUE
  // ---------------------------------------------------------------------------
  const frontWallGroup = new THREE.Group();
  frontWallGroup.name = 'FrontWall';

  // Solid wall section x in [-1.5, 3.7]
  addBox(frontWallGroup, 5.20, ROOM_H, 0.14, 1.10, ROOM_H / 2, HALF_D + 0.07, frontWallMat, { receiveShadow: true });
  addBox(frontWallGroup, 5.20, 0.07, 0.02, 1.10, 0.035, HALF_D - 0.01, baseboardMat, { receiveShadow: true });
  // Header above glass door x in [-3.7, -1.5], y in [2.25, 2.7]
  addBox(frontWallGroup, 2.20, 0.45, 0.14, -2.60, 2.475, HALF_D + 0.07, frontWallMat, { receiveShadow: true });

  // Recessed glass door + sidelight x in [-3.7, -1.5], y in [0, 2.25]
  const doorZ = HALF_D + 0.03;
  // Dark aluminum perimeter frame + center divider mullion
  addBox(frontWallGroup, 0.05, 2.25, 0.08, -3.675, 1.125, doorZ, mullionMat);
  addBox(frontWallGroup, 0.05, 2.25, 0.08, -1.525, 1.125, doorZ, mullionMat);
  addBox(frontWallGroup, 0.05, 2.25, 0.08, -2.42, 1.125, doorZ, mullionMat); // Door/sidelight mullion
  addBox(frontWallGroup, 2.20, 0.05, 0.08, -2.60, 2.225, doorZ, mullionMat); // Top transom rail
  addBox(frontWallGroup, 2.20, 0.06, 0.08, -2.60, 0.03, doorZ, mullionMat);  // Bottom rail

  // Glass door leaf & sidelight
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.20, 2.16), glassMat);
  doorGlass.position.set(-3.05, 1.125, doorZ);
  doorGlass.name = 'EntranceDoorGlass';
  frontWallGroup.add(doorGlass);

  const sidelightGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2.16), glassMat);
  sidelightGlass.position.set(-1.97, 1.125, doorZ);
  frontWallGroup.add(sidelightGlass);

  // Vertical brushed-steel pull handle at (-2.58, 0.85..1.45, 2.55)
  const handleGroup = new THREE.Group();
  handleGroup.name = 'DoorPullHandle';
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.60, 16), steelMat);
  handleBar.position.set(-2.58, 1.15, 2.55);
  handleBar.castShadow = true;
  handleGroup.add(handleBar);

  for (const hy of [0.92, 1.38]) {
    const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 12), steelMat);
    standoff.rotation.x = Math.PI / 2;
    standoff.position.set(-2.58, hy, 2.59);
    handleGroup.add(standoff);
  }
  frontWallGroup.add(handleGroup);

  // Charcoal plaque "MEETING ROOM" at (-1.10, 1.48, 2.57), rotY = Math.PI (right-reading facing -Z)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.name = 'MeetingRoomPlaque';
  plaqueGroup.position.set(-1.10, 1.48, 2.57);
  plaqueGroup.rotation.y = Math.PI;

  const plaqueBackMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.4, metalness: 0.45 });
  addBox(plaqueGroup, 0.48, 0.15, 0.014, 0, 0, -0.007, plaqueBackMat, { castShadow: true });

  const plaqueTex = createPlaqueTexture();
  const plaqueFaceMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.35,
    metalness: 0.25,
  });
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), plaqueFaceMat);
  plaqueFace.position.z = 0.002;
  plaqueGroup.add(plaqueFace);
  frontWallGroup.add(plaqueGroup);

  // Lit corridor beyond entrance z in [2.7, 4.5]
  const corridorGroup = new THREE.Group();
  corridorGroup.name = 'LitCorridor';
  const corrWallMat = new THREE.MeshStandardMaterial({ color: 0xe2dfd8, roughness: 0.85 });
  const corrFloorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.25, metalness: 0.05 });

  // Corridor floor & ceiling
  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.0), corrFloorMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(-2.0, 0.001, 3.6);
  corridorGroup.add(corrFloor);

  const corrCeiling = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.0), corrWallMat);
  corrCeiling.rotation.x = Math.PI / 2;
  corrCeiling.position.set(-2.0, ROOM_H, 3.6);
  corridorGroup.add(corrCeiling);

  // Corridor back & side walls
  addBox(corridorGroup, 4.6, ROOM_H, 0.10, -2.0, ROOM_H / 2, 4.55, corrWallMat);
  addBox(corridorGroup, 0.10, ROOM_H, 2.0, -4.25, ROOM_H / 2, 3.6, corrWallMat);
  addBox(corridorGroup, 0.10, ROOM_H, 2.0, 0.25, ROOM_H / 2, 3.6, corrWallMat);

  // Corridor ceiling light panel & warm point light
  const corrLightPanelMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    emissive: 0xfff1d6,
    emissiveIntensity: 1.5,
  });
  addBox(corridorGroup, 0.85, 0.02, 0.35, -2.55, ROOM_H - 0.02, 3.6, corrLightPanelMat);
  const corrLight = new THREE.PointLight(0xffe9c8, 1.4, 6.0, 1.8);
  corrLight.position.set(-2.55, 2.45, 3.6);
  corridorGroup.add(corrLight);

  frontWallGroup.add(corridorGroup);
  roomGroup.add(frontWallGroup);

  // ---------------------------------------------------------------------------
  // 6. TOGGLEABLE CEILING GROUP (y = 2.7)
  // ---------------------------------------------------------------------------
  const ceilTex = createCeilingTileTexture(ROOM_W / 0.6, ROOM_D / 0.6);
  const ceilMat = new THREE.MeshStandardMaterial({
    map: ceilTex,
    roughness: 0.9,
    metalness: 0.0,
  });
  const ceilPlane = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilMat);
  ceilPlane.rotation.x = Math.PI / 2;
  ceilPlane.position.set(0, ROOM_H, 0);
  ceilPlane.receiveShadow = true;
  ceilPlane.name = 'AcousticCeilingTiles';
  ceilingGroup.add(ceilPlane);

  // Black T-bar grid (0.60m spacing)
  const gridMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.45, metalness: 0.4 });
  const gridY = ROOM_H - 0.008;
  for (let gx = -3.6; gx <= 3.61; gx += 0.6) {
    addBox(ceilingGroup, 0.024, 0.016, ROOM_D, gx, gridY, 0, gridMat);
  }
  for (let gz = -2.4; gz <= 2.41; gz += 0.6) {
    addBox(ceilingGroup, ROOM_W, 0.016, 0.024, 0, gridY, gz, gridMat);
  }

  // 4 square AC cassettes
  const cassetteBodyMat = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.45, metalness: 0.1 });
  const cassetteLouverMat = new THREE.MeshStandardMaterial({ color: 0xbcb9b0, roughness: 0.55, metalness: 0.15 });
  const cassettePositions = [
    [-2.1, 0.9],
    [0.9, 0.9],
    [-2.1, -1.5],
    [0.9, -1.5],
  ];
  for (const [cx, cz] of cassettePositions) {
    const cg = new THREE.Group();
    cg.position.set(cx, ROOM_H - 0.015, cz);
    addBox(cg, 0.56, 0.022, 0.56, 0, 0, 0, cassetteBodyMat);
    addBox(cg, 0.42, 0.026, 0.42, 0, -0.002, 0, cassetteLouverMat);
    addBox(cg, 0.28, 0.030, 0.28, 0, -0.004, 0, cassetteBodyMat);
    ceilingGroup.add(cg);
  }

  // Recessed LED downlights
  const downlightTrimMat = new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.4, metalness: 0.5 });
  const downlightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff0d4,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const downlightPositions = [
    [-2.7, 1.5], [-0.9, 1.5], [1.5, 1.5], [2.7, 1.5],
    [-2.7, -0.3], [2.7, -0.3],
    [-2.7, -2.1], [-0.9, -2.1], [1.5, -2.1], [2.7, -2.1],
  ];
  for (const [dx, dz] of downlightPositions) {
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 20), downlightTrimMat);
    trim.position.set(dx, ROOM_H - 0.01, dz);
    ceilingGroup.add(trim);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.022, 20), downlightGlowMat);
    disc.position.set(dx, ROOM_H - 0.012, dz);
    ceilingGroup.add(disc);
  }

  // Ceiling speakers & smoke detector
  const speakerMat = new THREE.MeshStandardMaterial({ color: 0x25282d, roughness: 0.7 });
  for (const [sx, sz] of [[-1.5, 2.1], [2.1, -0.9]]) {
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 24), speakerMat);
    spk.position.set(sx, ROOM_H - 0.01, sz);
    ceilingGroup.add(spk);
  }
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.45 });
  const smokeDet = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.032, 20), smokeMat);
  smokeDet.position.set(0.3, ROOM_H - 0.016, -0.9);
  ceilingGroup.add(smokeDet);

  // Track spots near window wall
  const trackGroup = new THREE.Group();
  trackGroup.name = 'CeilingTrackSpots';
  addBox(trackGroup, 1.85, 0.025, 0.035, 0.55, ROOM_H - 0.04, -1.95, mullionMat);
  for (const tx of [-0.15, 0.55, 1.25]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 10), mullionMat);
    stem.position.set(tx, ROOM_H - 0.07, -1.95);
    trackGroup.add(stem);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.11, 14), mullionMat);
    head.position.set(tx, ROOM_H - 0.12, -1.95);
    head.rotation.x = Math.PI / 4;
    head.rotation.z = tx < 0.5 ? -0.2 : 0.2;
    trackGroup.add(head);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), downlightGlowMat);
    lens.position.set(tx, ROOM_H - 0.155, -1.99);
    lens.rotation.x = Math.PI * 0.75;
    trackGroup.add(lens);
  }
  ceilingGroup.add(trackGroup);

  // 3 glowing black pendant lamps at x = -0.75, 0.30, 1.35, z = -0.25, shade y = 2.02..2.22
  const pendantCapMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.35, metalness: 0.65 });
  const pendantShadeMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    emissive: 0xffebd0,
    emissiveIntensity: 1.35,
    roughness: 0.25,
    transparent: true,
    opacity: 0.92,
  });

  for (const px of [-0.75, 0.30, 1.35]) {
    const pg = new THREE.Group();
    pg.name = `Pendant_${px}`;
    pg.position.set(px, 0, -0.25);

    // Ceiling canopy
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 16), pendantCapMat);
    canopy.position.y = ROOM_H - 0.012;
    pg.add(canopy);

    // Suspension cord from y=2.68 down to y=2.24
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.44, 8), pendantCapMat);
    cord.position.y = 2.46;
    pg.add(cord);

    // Black metal upper cap (y = 2.19..2.25)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.06, 20), pendantCapMat);
    cap.position.y = 2.22;
    cap.castShadow = true;
    pg.add(cap);

    // Glowing frosted cylindrical shade (y = 2.02..2.20)
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 24), pendantShadeMat);
    shade.position.y = 2.11;
    pg.add(shade);

    // Warm local light onto conference table
    const pLight = new THREE.PointLight(0xffe6c2, 0.9, 4.5, 1.7);
    pLight.position.y = 1.98;
    pg.add(pLight);

    ceilingGroup.add(pg);
  }

  if (scene) {
    scene.add(roomGroup);
    scene.add(ceilingGroup);
  }

  return { roomGroup, ceilingGroup };
}
