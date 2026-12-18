import * as THREE from 'three';
import {
  createOakTexture,
  createLaptopScreenTexture,
  createChairMeshTexture,
} from './textures.js';

const ROW_X = [-1.05, -0.15, 0.75, 1.65];

/**
 * Exact 8 seat coordinates matching the room contract.
 * Row A faces -Z (yaw = Math.PI), Row B faces +Z (yaw = 0).
 */
const CHAIR_POSITIONS = [
  { id: 'main', row: 'A', x: ROW_X[0], y: 0.45, z: 0.62, yaw: Math.PI },
  { id: 'colleague1', row: 'A', x: ROW_X[1], y: 0.45, z: 0.62, yaw: Math.PI },
  { id: 'colleague2', row: 'A', x: ROW_X[2], y: 0.45, z: 0.62, yaw: Math.PI },
  { id: 'colleague3', row: 'A', x: ROW_X[3], y: 0.45, z: 0.62, yaw: Math.PI },
  { id: 'colleague4', row: 'B', x: ROW_X[0], y: 0.45, z: -1.12, yaw: 0 },
  { id: 'colleague5', row: 'B', x: ROW_X[1], y: 0.45, z: -1.12, yaw: 0 },
  { id: 'colleague6', row: 'B', x: ROW_X[2], y: 0.45, z: -1.12, yaw: 0 },
  { id: 'colleague7', row: 'B', x: ROW_X[3], y: 0.45, z: -1.12, yaw: 0 },
];

function enableShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}

/**
 * Builds the 3.30 x 0.04 x 1.00 m oak conference table at (0.30, 0.75, -0.25)
 * with white steel portal legs, central cable tray, and recessed grommets.
 */
function buildConferenceTable(oakMaterial) {
  const group = new THREE.Group();
  group.name = 'ConferenceTable';

  const cx = 0.30;
  const cz = -0.25;
  const topY = 0.75;
  const thickness = 0.04;
  const length = 3.30;
  const depth = 1.00;

  // Main oak tabletop (top surface at exact y = 0.75)
  const topGeo = new THREE.BoxGeometry(length, thickness, depth);
  const topMesh = new THREE.Mesh(topGeo, oakMaterial);
  topMesh.position.set(cx, topY - thickness * 0.5, cz);
  group.add(topMesh);

  // Subtle dark underside bevel trim
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d22,
    roughness: 0.55,
    metalness: 0.08,
  });
  const trimMesh = new THREE.Mesh(
    new THREE.BoxGeometry(length - 0.04, 0.012, depth - 0.04),
    trimMat
  );
  trimMesh.position.set(cx, topY - thickness - 0.006, cz);
  group.add(trimMesh);

  // White steel legs & structural frame
  const whiteSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe9ecef,
    roughness: 0.34,
    metalness: 0.25,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.42,
    metalness: 0.65,
  });

  const legXs = [cx - 1.38, cx, cx + 1.38];
  const legHeight = topY - thickness - 0.012;

  for (let i = 0; i < legXs.length; i++) {
    const lx = legXs[i];
    const isCenter = i === 1;
    const legDepth = isCenter ? 0.68 : 0.84;
    const postSize = isCenter ? 0.05 : 0.06;

    // Two vertical posts per frame
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(postSize, legHeight, postSize),
        whiteSteelMat
      );
      post.position.set(lx, legHeight * 0.5, cz + side * (legDepth * 0.5 - postSize * 0.5));
      group.add(post);

      // Floor leveling glide
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.028, 0.012, 12),
        darkMetalMat
      );
      foot.position.set(lx, 0.006, cz + side * (legDepth * 0.5 - postSize * 0.5));
      group.add(foot);
    }

    // Top horizontal beam under tabletop
    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(postSize, 0.045, legDepth),
      whiteSteelMat
    );
    topBar.position.set(lx, legHeight - 0.0225, cz);
    group.add(topBar);

    // Bottom horizontal stretcher
    const bottomBar = new THREE.Mesh(
      new THREE.BoxGeometry(postSize * 0.85, 0.032, legDepth),
      whiteSteelMat
    );
    bottomBar.position.set(lx, 0.04, cz);
    group.add(bottomBar);
  }

  // Longitudinal white steel apron beams
  for (const zOff of [-0.26, 0.26]) {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(2.76, 0.045, 0.035),
      whiteSteelMat
    );
    apron.position.set(cx, legHeight - 0.025, cz + zOff);
    group.add(apron);
  }

  // Under-table perforated steel cable tray
  const trayMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.50, 0.05, 0.16),
    darkMetalMat
  );
  trayMesh.position.set(cx, topY - thickness - 0.11, cz);
  group.add(trayMesh);

  // Two recessed power/data grommet boxes flush on tabletop spine
  for (const gx of [cx - 0.80, cx + 0.65]) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.006, 0.11),
      darkMetalMat
    );
    bezel.position.set(gx, topY + 0.002, cz);
    group.add(bezel);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.004, 0.085),
      new THREE.MeshStandardMaterial({
        color: 0x3b4048,
        roughness: 0.35,
        metalness: 0.7,
      })
    );
    lid.position.set(gx, topY + 0.005, cz);
    group.add(lid);
  }

  return enableShadows(group, true, true);
}

/**
 * Builds a single black cantilever mesh-back conference chair.
 * Local origin: floor center under seat, +Z = front (facing table).
 */
function buildCantileverChair(meshMaterial, frameMaterial, fabricMaterial) {
  const chair = new THREE.Group();

  // Seat cushion: top surface at y = 0.45
  const seatThick = 0.055;
  const seatMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, seatThick, 0.44),
    fabricMaterial
  );
  seatMesh.position.set(0, 0.45 - seatThick * 0.5, 0.0);
  chair.add(seatMesh);

  // Rounded front waterfall lip on seat
  const lip = new THREE.Mesh(
    new THREE.CylinderGeometry(seatThick * 0.5, seatThick * 0.5, 0.46, 12),
    fabricMaterial
  );
  lip.rotation.z = Math.PI * 0.5;
  lip.position.set(0, 0.45 - seatThick * 0.5, 0.22);
  chair.add(lip);

  // Under-seat structural pan
  const pan = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.016, 0.38),
    frameMaterial
  );
  pan.position.set(0, 0.388, -0.01);
  chair.add(pan);

  // Tubular cantilever sled frame (left and right)
  const tubeR = 0.013;
  for (const side of [-1, 1]) {
    const x = side * 0.225;
    const pts = [
      new THREE.Vector3(x, 0.014, -0.22),
      new THREE.Vector3(x, 0.014, 0.21),
      new THREE.Vector3(x, 0.06, 0.23),
      new THREE.Vector3(x, 0.36, 0.20),
      new THREE.Vector3(x, 0.40, 0.14),
      new THREE.Vector3(x, 0.40, -0.18),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15);
    const tubeGeo = new THREE.TubeGeometry(curve, 28, tubeR, 10, false);
    chair.add(new THREE.Mesh(tubeGeo, frameMaterial));

    // Armrest support rising from frame up to arm pad
    const armPts = [
      new THREE.Vector3(x, 0.39, 0.06),
      new THREE.Vector3(x * 1.07, 0.50, 0.09),
      new THREE.Vector3(x * 1.09, 0.625, 0.08),
      new THREE.Vector3(x * 1.09, 0.625, -0.13),
      new THREE.Vector3(x * 1.03, 0.54, -0.21),
    ];
    const armCurve = new THREE.CatmullRomCurve3(armPts, false, 'catmullrom', 0.2);
    chair.add(
      new THREE.Mesh(new THREE.TubeGeometry(armCurve, 24, 0.012, 10, false), frameMaterial)
    );

    // Molded armrest top pad
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.022, 0.24),
      frameMaterial
    );
    pad.position.set(x * 1.09, 0.635, -0.02);
    chair.add(pad);
  }

  // Rear floor crossbar connecting the two sleds
  const rearBar = new THREE.Mesh(
    new THREE.CylinderGeometry(tubeR, tubeR, 0.45, 10),
    frameMaterial
  );
  rearBar.rotation.z = Math.PI * 0.5;
  rearBar.position.set(0, 0.014, -0.22);
  chair.add(rearBar);

  // Backrest assembly (tilted back ~8 deg)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.46, -0.21);
  backGroup.rotation.x = -0.14;

  // Left & right backrest spine rails
  for (const side of [-1, 1]) {
    const stile = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.47, 0.024),
      frameMaterial
    );
    stile.position.set(side * 0.21, 0.235, 0);
    backGroup.add(stile);
  }

  // Top and bottom backrest rails
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.448, 0.032, 0.026),
    frameMaterial
  );
  topRail.position.set(0, 0.465, 0);
  backGroup.add(topRail);

  const botRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.448, 0.028, 0.024),
    frameMaterial
  );
  botRail.position.set(0, 0.02, 0);
  backGroup.add(botRail);

  // Lumbar support bar
  const lumbar = new THREE.Mesh(
    new THREE.BoxGeometry(0.40, 0.035, 0.018),
    frameMaterial
  );
  lumbar.position.set(0, 0.14, -0.008);
  backGroup.add(lumbar);

  // Breathable mesh panel
  const meshPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.395, 0.415),
    meshMaterial
  );
  meshPanel.position.set(0, 0.242, 0.004);
  backGroup.add(meshPanel);

  chair.add(backGroup);
  return enableShadows(chair, true, true);
}

/**
 * Builds an open laptop resting on the tabletop (y=0 local).
 * Default orientation: +Z faces the user.
 */
function buildLaptop(chassisColor, screenMaterial, openAngle = 1.92) {
  const laptop = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: chassisColor,
    roughness: 0.28,
    metalness: 0.72,
  });
  const darkKeyMat = new THREE.MeshStandardMaterial({
    color: 0x1d1f24,
    roughness: 0.65,
    metalness: 0.15,
  });

  const baseW = 0.32;
  const baseH = 0.011;
  const baseD = 0.22;

  // Lower chassis base
  const baseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(baseW, baseH, baseD),
    chassisMat
  );
  baseMesh.position.set(0, baseH * 0.5, 0);
  laptop.add(baseMesh);

  // Recessed keyboard deck
  const kbMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.275, 0.002, 0.11),
    darkKeyMat
  );
  kbMesh.position.set(0, baseH + 0.0008, -0.028);
  laptop.add(kbMesh);

  // Key rows relief
  for (let r = 0; r < 5; r++) {
    const rowMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.0018, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.55 })
    );
    rowMesh.position.set(0, baseH + 0.0018, -0.072 + r * 0.021);
    laptop.add(rowMesh);
  }

  // Trackpad
  const trackpad = new THREE.Mesh(
    new THREE.BoxGeometry(0.105, 0.0015, 0.068),
    new THREE.MeshStandardMaterial({
      color: chassisColor,
      roughness: 0.35,
      metalness: 0.5,
    })
  );
  trackpad.position.set(0, baseH + 0.0006, 0.066);
  laptop.add(trackpad);

  // Hinged display lid
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0, baseH, -baseD * 0.5 + 0.006);
  // Tilted open backward from +Z
  hingeGroup.rotation.x = -(Math.PI - openAngle);

  const lidH = 0.21;
  const lidT = 0.006;

  // Outer aluminum lid back
  const lidMesh = new THREE.Mesh(
    new THREE.BoxGeometry(baseW, lidH, lidT),
    chassisMat
  );
  lidMesh.position.set(0, lidH * 0.5, 0);
  hingeGroup.add(lidMesh);

  // Dark bezel frame on inner face (+Z)
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(baseW - 0.006, lidH - 0.006, 0.002),
    darkKeyMat
  );
  bezel.position.set(0, lidH * 0.5, lidT * 0.5 + 0.0008);
  hingeGroup.add(bezel);

  // Glowing screen plane
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(baseW - 0.022, lidH - 0.024),
    screenMaterial
  );
  screenMesh.position.set(0, lidH * 0.5 + 0.002, lidT * 0.5 + 0.0022);
  hingeGroup.add(screenMesh);

  laptop.add(hingeGroup);
  return enableShadows(laptop, true, true);
}

/**
 * Builds authentic conference table props: tumbler, tissue boxes, notebooks,
 * ceramic mugs, white speaker/purifier cylinder, and charging cables.
 */
function buildTableProps(screenMaterial) {
  const props = new THREE.Group();
  props.name = 'TableProps';
  const yTop = 0.75;

  // 1. Insulated white/silver tumbler on left end of table (visible in room_ref.jpg)
  const tumbler = new THREE.Group();
  const tumblerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.033, 0.17, 18),
    new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.28, metalness: 0.35 })
  );
  tumblerBody.position.y = 0.085;
  tumbler.add(tumblerBody);

  const tumblerLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.037, 0.037, 0.022, 18),
    new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.4, metalness: 0.2 })
  );
  tumblerLid.position.y = 0.176;
  tumbler.add(tumblerLid);
  tumbler.position.set(-1.24, yTop, 0.04);
  props.add(tumbler);

  // 2. Two kraft/oak-toned tissue boxes with white tissue peak
  const tissueBoxMat = new THREE.MeshStandardMaterial({
    color: 0xc9a87c,
    roughness: 0.65,
    metalness: 0.02,
  });
  const tissueWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf7f7f5,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const tissueCoords = [
    { x: -0.74, z: -0.22, rotY: 0.12 },
    { x: 1.05, z: -0.28, rotY: -0.18 },
  ];
  for (const tc of tissueCoords) {
    const tGroup = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.082, 0.115), tissueBoxMat);
    box.position.y = 0.041;
    tGroup.add(box);

    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.004, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x221d17, roughness: 0.9 })
    );
    slot.position.y = 0.082;
    tGroup.add(slot);

    const puff = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.055, 6), tissueWhiteMat);
    puff.scale.set(1.4, 1.0, 0.5);
    puff.position.y = 0.098;
    tGroup.add(puff);

    tGroup.position.set(tc.x, yTop, tc.z);
    tGroup.rotation.y = tc.rotY;
    props.add(tGroup);
  }

  // 3. White cylindrical desk air purifier / speakerphone near center (room_ref.jpg)
  const purifier = new THREE.Group();
  const purBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.048, 0.16, 20),
    new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.35, metalness: 0.05 })
  );
  purBody.position.y = 0.08;
  purifier.add(purBody);
  const purTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.041, 0.044, 0.012, 20),
    new THREE.MeshStandardMaterial({ color: 0x353940, roughness: 0.5 })
  );
  purTop.position.y = 0.162;
  purifier.add(purTop);
  purifier.position.set(0.02, yTop, -0.24);
  props.add(purifier);

  // 4. Colleague silver/space-grey open laptop on Row B side
  const colleagueLaptop = buildLaptop(0x9ea4ad, screenMaterial, 1.88);
  colleagueLaptop.position.set(0.74, yTop, -0.48);
  colleagueLaptop.rotation.y = Math.PI + 0.14; // Faces Row B (-Z)
  props.add(colleagueLaptop);

  // 5. Notebooks & pens near seats
  const notebookSpecs = [
    { x: -0.15, z: -0.02, rotY: 0.08, color: 0x263242 },
    { x: 0.72, z: 0.05, rotY: -0.14, color: 0x3c4a3e },
    { x: 1.56, z: -0.04, rotY: 0.22, color: 0x4b2f36 },
    { x: -0.22, z: -0.52, rotY: -0.10, color: 0x2f2f35 },
  ];
  const penMat = new THREE.MeshStandardMaterial({
    color: 0x1e2229,
    roughness: 0.3,
    metalness: 0.6,
  });
  for (const nb of notebookSpecs) {
    const nbGroup = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.014, 0.22),
      new THREE.MeshStandardMaterial({ color: nb.color, roughness: 0.7 })
    );
    cover.position.y = 0.007;
    nbGroup.add(cover);

    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.152, 0.011, 0.212),
      new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.85 })
    );
    pages.position.set(0.002, 0.0075, 0);
    nbGroup.add(pages);

    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8), penMat);
    pen.rotation.z = Math.PI * 0.5;
    pen.rotation.y = 0.35;
    pen.position.set(0.02, 0.018, 0.03);
    nbGroup.add(pen);

    nbGroup.position.set(nb.x, yTop, nb.z);
    nbGroup.rotation.y = nb.rotY;
    props.add(nbGroup);
  }

  // 6. Ceramic coffee mugs
  const mugSpecs = [
    { x: 0.12, z: 0.06, color: 0xf2f0eb },
    { x: 1.38, z: -0.45, color: 0x3b4d5e },
    { x: -0.92, z: -0.52, color: 0xd8cfc4 },
  ];
  const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x2b1910, roughness: 0.2 });
  for (const mg of mugSpecs) {
    const mug = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: mg.color, roughness: 0.32 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.09, 16), mat);
    cup.position.y = 0.045;
    mug.add(cup);

    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 14), coffeeMat);
    coffee.position.y = 0.085;
    mug.add(coffee);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 14, Math.PI), mat);
    handle.rotation.z = -Math.PI * 0.5;
    handle.position.set(0.035, 0.048, 0);
    mug.add(handle);

    mug.position.set(mg.x, yTop, mg.z);
    props.add(mug);
  }

  // 7. Laptop charging cables snaking from center grommet (-0.50, yTop, -0.25)
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.55 });
  const cablePaths = [
    [
      new THREE.Vector3(-0.50, yTop + 0.005, -0.25),
      new THREE.Vector3(-0.62, yTop + 0.005, -0.15),
      new THREE.Vector3(-0.88, yTop + 0.005, -0.06),
      new THREE.Vector3(-1.02, yTop + 0.008, -0.05),
    ],
    [
      new THREE.Vector3(-0.50, yTop + 0.005, -0.25),
      new THREE.Vector3(-0.46, yTop + 0.005, -0.14),
      new THREE.Vector3(-0.55, yTop + 0.008, -0.11),
    ],
    [
      new THREE.Vector3(0.95, yTop + 0.005, -0.25),
      new THREE.Vector3(0.88, yTop + 0.005, -0.36),
      new THREE.Vector3(0.78, yTop + 0.008, -0.42),
    ],
  ];
  for (const pts of cablePaths) {
    const curve = new THREE.CatmullRomCurve3(pts);
    props.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0032, 6, false), cableMat));
  }

  return enableShadows(props, true, true);
}

/**
 * Builds an Eames-style molded shell chair with splayed dark legs and cross-wires.
 */
function buildShellChair(shellColor) {
  const chair = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({
    color: shellColor,
    roughness: 0.42,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x2a231e,
    roughness: 0.55,
    metalness: 0.1,
  });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.35,
    metalness: 0.75,
  });

  // Molded seat base (top at y = 0.45)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.40), shellMat);
  seat.position.set(0, 0.434, 0.01);
  chair.add(seat);

  // Curved shell backrest
  const back = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.20, 0.38, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    shellMat
  );
  back.position.set(0, 0.62, -0.02);
  back.rotation.x = -0.14;
  chair.add(back);

  // 4 splayed legs
  const legAngles = [
    { x: -0.15, z: 0.14, bx: -0.21, bz: 0.21 },
    { x: 0.15, z: 0.14, bx: 0.21, bz: 0.21 },
    { x: -0.15, z: -0.14, bx: -0.21, bz: -0.21 },
    { x: 0.15, z: -0.14, bx: 0.21, bz: -0.21 },
  ];
  for (const l of legAngles) {
    const start = new THREE.Vector3(l.x, 0.42, l.z);
    const end = new THREE.Vector3(l.bx, 0, l.bz);
    const mid = start.clone().lerp(end, 0.5);
    const len = start.distanceTo(end);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, len, 8), legMat);
    leg.position.copy(mid);
    leg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    chair.add(leg);
  }

  // Eiffel cross-wire ring under seat
  const wireRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.0035, 6, 16), wireMat);
  wireRing.rotation.x = Math.PI * 0.5;
  wireRing.position.set(0, 0.27, 0);
  chair.add(wireRing);

  return enableShadows(chair, true, true);
}

/**
 * Builds the round oak high table at (2.65, 0.78, 0.35), r=0.58,
 * its 3 shell chairs, and the small side table at (2.55, 0.55, -0.65).
 */
function buildBreakoutArea(oakMaterial) {
  const group = new THREE.Group();
  group.name = 'BreakoutArea';

  const blackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    roughness: 0.38,
    metalness: 0.7,
  });

  // Round oak table (2.65, 0.78, 0.35) r = 0.58
  const rx = 2.65;
  const rz = 0.35;
  const ry = 0.78;
  const rTop = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.032, 32), oakMaterial);
  rTop.position.set(rx, ry - 0.016, rz);
  group.add(rTop);

  // Splayed 4-leg metal base
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16), blackSteelMat);
  hub.position.set(rx, ry - 0.05, rz);
  group.add(hub);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const start = new THREE.Vector3(rx + Math.cos(angle) * 0.06, ry - 0.05, rz + Math.sin(angle) * 0.06);
    const end = new THREE.Vector3(rx + Math.cos(angle) * 0.38, 0, rz + Math.sin(angle) * 0.38);
    const len = start.distanceTo(end);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, len, 10), blackSteelMat);
    leg.position.copy(start.clone().lerp(end, 0.5));
    leg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    group.add(leg);
  }

  // 3 Shell chairs around the round table
  const shellSpecs = [
    { angle: 0.55, dist: 0.76, color: 0xcfd3d8 },
    { angle: 2.45, dist: 0.76, color: 0xd8dce0 },
    { angle: -1.35, dist: 0.76, color: 0x3b4048 },
  ];
  for (const sc of shellSpecs) {
    const chair = buildShellChair(sc.color);
    const cx = rx + Math.cos(sc.angle) * sc.dist;
    const cz = rz + Math.sin(sc.angle) * sc.dist;
    chair.position.set(cx, 0, cz);
    chair.lookAt(rx, 0, rz);
    group.add(chair);
  }

  // Side table at (2.55, 0.55, -0.65)
  const sx = 2.55;
  const sy = 0.55;
  const sz = -0.65;
  const sideTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.026, 24), oakMaterial);
  sideTop.position.set(sx, sy - 0.013, sz);
  group.add(sideTop);

  const sideStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, sy - 0.04, 12), blackSteelMat);
  sideStem.position.set(sx, (sy - 0.02) * 0.5, sz);
  group.add(sideStem);

  const sideBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.016, 20), blackSteelMat);
  sideBase.position.set(sx, 0.008, sz);
  group.add(sideBase);

  return enableShadows(group, true, true);
}

/**
 * Builds a potted indoor plant with terracotta/ceramic pot, soil, stems, and organic leaves.
 */
function buildPottedPlant(heightScale = 1.0, potColor = 0x7a4932) {
  const plant = new THREE.Group();

  const potMat = new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.72 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2b2119, roughness: 0.95 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b4a26, roughness: 0.8 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x285426, roughness: 0.55, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x34692f, roughness: 0.52, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x1f451e, roughness: 0.58, side: THREE.DoubleSide }),
  ];

  // Saucer + tapered pot
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.025, 18), potMat);
  saucer.position.y = 0.0125;
  plant.add(saucer);

  const potH = 0.28 * heightScale;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.125, potH, 18), potMat);
  pot.position.y = 0.025 + potH * 0.5;
  plant.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.174, 0.032, 18), potMat);
  rim.position.y = 0.025 + potH - 0.012;
  plant.add(rim);

  const soilY = 0.025 + potH - 0.02;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16), soilMat);
  soil.position.y = soilY;
  plant.add(soil);

  // Multiple woody stems and curved broad leaves
  const stemCount = 5;
  for (let s = 0; s < stemCount; s++) {
    const baseAngle = (s / stemCount) * Math.PI * 2 + 0.3;
    const stemH = (0.38 + (s % 3) * 0.12) * heightScale;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.013, stemH, 7),
      stemMat
    );
    stem.position.set(
      Math.cos(baseAngle) * 0.035,
      soilY + stemH * 0.45,
      Math.sin(baseAngle) * 0.035
    );
    stem.rotation.z = -Math.cos(baseAngle) * 0.14;
    stem.rotation.x = Math.sin(baseAngle) * 0.14;
    plant.add(stem);

    // 4 leaves per stem
    for (let l = 0; l < 4; l++) {
      const leafGroup = new THREE.Group();
      const leafLen = (0.20 + (l % 2) * 0.05) * heightScale;
      const leafW = 0.085 * heightScale;

      const leafGeo = new THREE.PlaneGeometry(leafW, leafLen, 2, 4);
      const pos = leafGeo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const py = pos.getY(k);
        const normY = THREE.MathUtils.clamp((py + leafLen * 0.5) / leafLen, 0, 1);
        // Taper tip and arch leaf downward
        const taper = Math.sin(normY * Math.PI);
        pos.setX(k, pos.getX(k) * taper);
        pos.setZ(k, -Math.pow(normY, 1.8) * 0.065 * heightScale);
      }
      leafGeo.computeVertexNormals();

      const leafMesh = new THREE.Mesh(leafGeo, leafMats[(s + l) % leafMats.length]);
      leafMesh.position.y = leafLen * 0.5;
      leafGroup.add(leafMesh);

      const hFrac = 0.42 + l * 0.18;
      leafGroup.position.set(
        Math.cos(baseAngle) * (0.04 + l * 0.012),
        soilY + stemH * hFrac,
        Math.sin(baseAngle) * (0.04 + l * 0.012)
      );
      leafGroup.rotation.y = baseAngle + l * 1.15;
      leafGroup.rotation.x = 0.55 + l * 0.14;
      plant.add(leafGroup);
    }
  }

  return enableShadows(plant, true, true);
}

/**
 * Builds all meeting room furniture, props, laptops, chairs, breakout area, and 4 plants.
 * @param {THREE.Scene} scene
 * @returns {{ furnitureGroup: THREE.Group, chairPositions: Array }}
 */
export function buildFurniture(scene) {
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'FurnitureGroup';

  const oakTex = createOakTexture();
  const oakMaterial = new THREE.MeshStandardMaterial({
    map: oakTex,
    roughness: 0.42,
    metalness: 0.04,
  });

  const screenTex = createLaptopScreenTexture();
  const screenMaterial = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.05,
  });

  const chairMeshTex = createChairMeshTexture();
  const chairMeshMat = new THREE.MeshStandardMaterial({
    map: chairMeshTex,
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const chairFrameMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.32,
    metalness: 0.72,
  });
  const chairFabricMat = new THREE.MeshStandardMaterial({
    color: 0x191b20,
    roughness: 0.88,
    metalness: 0.02,
  });

  // 1. Conference table
  furnitureGroup.add(buildConferenceTable(oakMaterial));

  // 2. 8 Cantilever mesh-back chairs at exact Row A/B coordinates
  const chairPositions = CHAIR_POSITIONS.map((p) => ({ ...p }));
  for (const pos of chairPositions) {
    const chair = buildCantileverChair(chairMeshMat, chairFrameMat, chairFabricMat);
    chair.name = `Chair_${pos.id}`;
    chair.position.set(pos.x, 0, pos.z);
    chair.rotation.y = pos.yaw;
    furnitureGroup.add(chair);
  }

  // 3. Two rose-pink open laptops in front of main man: (-1.05, 0.75, 0.04) & (-0.58, 0.75, -0.02)
  const rosePinkColor = 0xd99b96;
  const laptop1 = buildLaptop(rosePinkColor, screenMaterial, 1.94);
  laptop1.name = 'RoseLaptop_MainLeft';
  laptop1.position.set(-1.05, 0.75, 0.04);
  laptop1.rotation.y = 0.14;
  furnitureGroup.add(laptop1);

  const laptop2 = buildLaptop(rosePinkColor, screenMaterial, 1.90);
  laptop2.name = 'RoseLaptop_MainRight';
  laptop2.position.set(-0.58, 0.75, -0.02);
  laptop2.rotation.y = -0.24;
  furnitureGroup.add(laptop2);

  // 4. Authentic table props (tumbler, tissue boxes, notebooks, mugs, cables, colleague laptop)
  furnitureGroup.add(buildTableProps(screenMaterial));

  // 5. Round oak high table + 3 shell chairs + side table
  furnitureGroup.add(buildBreakoutArea(oakMaterial));

  // 6. 4 Potted indoor plants
  const plantPlacements = [
    { x: -3.30, z: 1.45, scale: 1.05, pot: 0x7c4a33 },
    { x: -3.35, z: -2.25, scale: 0.95, pot: 0x6b412d },
    { x: 3.30, z: -2.20, scale: 1.10, pot: 0x45494e },
    { x: 3.25, z: 2.05, scale: 1.00, pot: 0x3b4046 },
  ];
  for (let i = 0; i < plantPlacements.length; i++) {
    const pp = plantPlacements[i];
    const plant = buildPottedPlant(pp.scale, pp.pot);
    plant.name = `PottedPlant_${i + 1}`;
    plant.position.set(pp.x, 0, pp.z);
    furnitureGroup.add(plant);
  }

  if (scene) {
    scene.add(furnitureGroup);
  }

  return { furnitureGroup, chairPositions };
}
