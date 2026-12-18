import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PEOPLE_SPECS } from './config.js';
import { buildPersonHead } from './peopleHead.js';

const POSE_VARIANTS = {
  main: {
    leanX: 0.12,
    torsoYaw: 0.0,
    headYaw: 0.04,
    headPitch: 0.03,
    headRoll: -0.02,
    shoulderW: 0.21,
    waistW: 0.165,
    hipW: 0.175,
    torsoDepth: 0.115,
    shoulderY: 1.16,
    headY: 1.36,
    pants: '#1a202c',
    shoe: '#1b1918',
    hands: { left: [-0.15, 0.762, 0.42], right: [0.16, 0.762, 0.42], yawL: 0.12, yawR: -0.14 },
  },
  colleague1: {
    leanX: 0.09,
    torsoYaw: 0.04,
    headYaw: 0.16,
    headPitch: 0.01,
    headRoll: 0.03,
    shoulderW: 0.178,
    waistW: 0.138,
    hipW: 0.165,
    torsoDepth: 0.098,
    shoulderY: 1.15,
    headY: 1.345,
    pants: '#2b2d33',
    shoe: '#262120',
    hands: { left: [-0.09, 0.762, 0.43], right: [0.08, 0.762, 0.44], yawL: 0.28, yawR: -0.26 },
  },
  colleague2: {
    leanX: 0.11,
    torsoYaw: 0.05,
    headYaw: 0.20,
    headPitch: -0.02,
    headRoll: -0.02,
    shoulderW: 0.180,
    waistW: 0.140,
    hipW: 0.168,
    torsoDepth: 0.100,
    shoulderY: 1.155,
    headY: 1.35,
    pants: '#272426',
    shoe: '#2a1f1b',
    hands: { left: [-0.16, 0.762, 0.42], right: [0.12, 0.762, 0.45], yawL: 0.10, yawR: -0.22 },
  },
  colleague3: {
    leanX: 0.08,
    torsoYaw: 0.06,
    headYaw: 0.24,
    headPitch: 0.02,
    headRoll: 0.02,
    shoulderW: 0.175,
    waistW: 0.136,
    hipW: 0.162,
    torsoDepth: 0.095,
    shoulderY: 1.148,
    headY: 1.342,
    pants: '#23262d',
    shoe: '#1d1b1d',
    hands: { left: [-0.15, 0.762, 0.41], right: [0.15, 0.762, 0.42], yawL: 0.14, yawR: -0.14 },
  },
  colleague4: {
    leanX: 0.10,
    torsoYaw: -0.02,
    headYaw: -0.05,
    headPitch: 0.02,
    headRoll: -0.02,
    shoulderW: 0.178,
    waistW: 0.138,
    hipW: 0.164,
    torsoDepth: 0.098,
    shoulderY: 1.152,
    headY: 1.348,
    pants: '#222830',
    shoe: '#201d1c',
    hands: { left: [-0.16, 0.762, 0.43], right: [0.14, 0.762, 0.42], yawL: 0.15, yawR: -0.18 },
  },
  colleague5: {
    leanX: 0.11,
    torsoYaw: -0.04,
    headYaw: -0.12,
    headPitch: 0.01,
    headRoll: 0.02,
    shoulderW: 0.208,
    waistW: 0.164,
    hipW: 0.174,
    torsoDepth: 0.114,
    shoulderY: 1.162,
    headY: 1.362,
    pants: '#252930',
    shoe: '#1e1b18',
    hands: { left: [-0.17, 0.762, 0.45], right: [0.15, 0.762, 0.40], yawL: 0.08, yawR: -0.16 },
  },
  colleague6: {
    leanX: 0.09,
    torsoYaw: -0.05,
    headYaw: -0.17,
    headPitch: -0.01,
    headRoll: -0.03,
    shoulderW: 0.205,
    waistW: 0.162,
    hipW: 0.172,
    torsoDepth: 0.112,
    shoulderY: 1.16,
    headY: 1.36,
    pants: '#2b2d2a',
    shoe: '#29221d',
    hands: { left: [-0.17, 0.762, 0.42], right: [0.14, 0.762, 0.43], yawL: 0.12, yawR: -0.20 },
  },
  colleague7: {
    leanX: 0.12,
    torsoYaw: -0.06,
    headYaw: -0.21,
    headPitch: 0.03,
    headRoll: 0.02,
    shoulderW: 0.212,
    waistW: 0.168,
    hipW: 0.176,
    torsoDepth: 0.116,
    shoulderY: 1.164,
    headY: 1.365,
    pants: '#1f2633',
    shoe: '#1d1917',
    hands: { left: [-0.12, 0.762, 0.44], right: [0.13, 0.762, 0.43], yawL: 0.22, yawR: -0.18 },
  },
};

function createMesh(geometry, material, parent, position = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...position);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function createEllipsoid(parent, material, position, scale, detail = 20) {
  const m = createMesh(new THREE.SphereGeometry(1, detail, Math.max(12, detail - 4)), material, parent, position);
  m.scale.set(...scale);
  return m;
}

function createLimbTube(parent, material, points, radii, tubularSegments = 16, radialSegments = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = typeof radii === 'function' ? radii(t) : radii;
    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);
      normal.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z,
      ).normalize();
      vertex.copy(center).addScaledVector(normal, r);
      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return createMesh(geometry, material, parent);
}

/**
 * Build a sculpted anatomical seated torso with tapered waist, rounded shoulders,
 * open blazer lapels, inner shirt, and skin-matched chest V.
 */
function buildTorso(torsoGroup, pose, materials) {
  const { shoulderW, waistW, hipW, torsoDepth, shoulderY } = pose;
  const { outfitMat, shirtMat, skinMat } = materials;
  const torsoHeight = shoulderY - 0.52;

  // Sculpted torso loft from pelvis (t=0) -> waist (t=0.38) -> chest (t=0.78) -> collar base (t=1.0)
  const rings = 18;
  const segs = 28;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const y = t * torsoHeight;
    let rx;
    let rz;
    if (t < 0.38) {
      const k = t / 0.38;
      const s = k * k * (3 - 2 * k);
      rx = THREE.MathUtils.lerp(hipW, waistW, s);
      rz = THREE.MathUtils.lerp(torsoDepth * 1.04, torsoDepth * 0.86, s);
    } else if (t < 0.86) {
      const k = (t - 0.38) / 0.48;
      const s = k * k * (3 - 2 * k);
      rx = THREE.MathUtils.lerp(waistW, shoulderW * 0.96, s);
      rz = THREE.MathUtils.lerp(torsoDepth * 0.86, torsoDepth * 1.04, s);
    } else {
      const k = (t - 0.86) / 0.14;
      rx = THREE.MathUtils.lerp(shoulderW * 0.96, shoulderW * 0.48, k * k);
      rz = THREE.MathUtils.lerp(torsoDepth * 1.04, 0.068, k);
    }

    for (let j = 0; j <= segs; j += 1) {
      const theta = (j / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      // Slight chest fullness in front (+Z) and spine hollow in back (-Z)
      const chestBoost = sinT > 0 && t > 0.45 && t < 0.88 ? 0.014 * Math.sin(((t - 0.45) / 0.43) * Math.PI) * sinT : 0;
      const backFlatten = sinT < 0 ? 0.92 : 1.0;
      positions.push(
        cosT * rx,
        y,
        sinT * rz * backFlatten + chestBoost,
      );
      uvs.push(j / segs, t);
    }
  }

  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < segs; j += 1) {
      const a = i * (segs + 1) + j;
      const b = a + segs + 1;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const torsoGeo = new THREE.BufferGeometry();
  torsoGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  torsoGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  torsoGeo.setIndex(indices);
  torsoGeo.computeVertexNormals();
  createMesh(torsoGeo, outfitMat, torsoGroup, [0, 0.52, 0]);

  // Inner shirt / blouse V-panel visible on the upper front chest
  const shirtGeo = new THREE.CylinderGeometry(0.058, 0.032, 0.25, 16, 1, false, -Math.PI * 0.36, Math.PI * 0.72);
  const shirtPanel = createMesh(shirtGeo, shirtMat, torsoGroup, [0, shoulderY - 0.145, torsoDepth * 0.42]);
  shirtPanel.scale.set(1.35, 1.0, 0.95);
  shirtPanel.rotation.x = 0.08;

  // Skin-toned chest V / collar opening at the base of the neck
  createEllipsoid(torsoGroup, skinMat, [0, shoulderY - 0.018, 0.025], [0.052, 0.055, 0.048], 18);

  // Tailored blazer lapels (left & right) framing the shirt V
  for (const side of [-1, 1]) {
    const lapelShape = new THREE.Shape();
    lapelShape.moveTo(0, 0);
    lapelShape.lineTo(side * 0.044, 0.21);
    lapelShape.lineTo(side * 0.078, 0.175);
    lapelShape.lineTo(side * 0.054, 0.115);
    lapelShape.lineTo(side * 0.068, 0.095);
    lapelShape.lineTo(side * 0.016, -0.02);
    lapelShape.closePath();

    const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    const lapel = createMesh(lapelGeo, outfitMat, torsoGroup, [side * 0.012, shoulderY - 0.25, torsoDepth * 0.96]);
    lapel.rotation.x = -0.08;
    lapel.rotation.y = side * 0.18;
  }

  // Jacket collar wrapping around the back/sides of the neck
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.058, shoulderY - 0.02, 0.036),
    new THREE.Vector3(-0.066, shoulderY + 0.015, -0.02),
    new THREE.Vector3(0, shoulderY + 0.024, -0.064),
    new THREE.Vector3(0.066, shoulderY + 0.015, -0.02),
    new THREE.Vector3(0.058, shoulderY - 0.02, 0.036),
  ]);
  createMesh(new THREE.TubeGeometry(collarCurve, 22, 0.016, 10, false), outfitMat, torsoGroup);

  // Subtle jacket button at mid-torso
  const buttonMat = new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.45, metalness: 0.15 });
  createEllipsoid(torsoGroup, buttonMat, [0, shoulderY - 0.28, torsoDepth * 0.97], [0.009, 0.009, 0.005], 12);

  // Rounded shoulder caps in outfit material
  for (const side of [-1, 1]) {
    createEllipsoid(
      torsoGroup,
      outfitMat,
      [side * (shoulderW - 0.012), shoulderY - 0.028, 0.0],
      [0.056, 0.054, 0.056],
      18,
    );
  }
}

/**
 * Build a natural multi-finger hand with palm, thumb, and 4 slightly curled fingers
 * resting cleanly at y = 0.762 (> 0.75 tabletop).
 */
function buildHand(parent, skinMat, position, yaw, isRight) {
  const handGroup = new THREE.Group();
  handGroup.position.set(position[0], position[1], position[2]);
  handGroup.rotation.y = yaw;
  parent.add(handGroup);

  const side = isRight ? 1 : -1;

  // Palm (metacarpal body)
  createEllipsoid(handGroup, skinMat, [0, 0.006, 0.022], [0.034, 0.013, 0.042], 16);

  // Thumb angled inward toward table
  createLimbTube(
    handGroup,
    skinMat,
    [
      [-side * 0.026, 0.006, 0.010],
      [-side * 0.044, 0.005, 0.032],
      [-side * 0.048, 0.003, 0.054],
    ],
    (t) => THREE.MathUtils.lerp(0.010, 0.0075, t),
    8,
    8,
  );

  // Four fingers with slight natural curl, tips above y = 0.755
  const fingerOffsets = [
    { x: -side * 0.021, len: 0.058, r0: 0.0085 },
    { x: -side * 0.007, len: 0.064, r0: 0.0088 },
    { x: side * 0.008, len: 0.060, r0: 0.0084 },
    { x: side * 0.022, len: 0.048, r0: 0.0074 },
  ];

  for (const f of fingerOffsets) {
    createLimbTube(
      handGroup,
      skinMat,
      [
        [f.x, 0.008, 0.054],
        [f.x, 0.010, 0.054 + f.len * 0.45],
        [f.x, 0.003, 0.054 + f.len],
      ],
      (t) => THREE.MathUtils.lerp(f.r0, f.r0 * 0.72, t),
      8,
      7,
    );
  }
}

/**
 * Build left & right arms from rounded shoulders through elbows to wrists and hands.
 * Supports full blazer sleeves (with shirt cuff) and rolled-up sleeves (skin forearms).
 */
function buildArms(personGroup, torsoGroup, spec, pose, materials) {
  const { outfitMat, shirtMat, skinMat } = materials;
  const { shoulderW, shoulderY, leanX, torsoYaw } = pose;
  const isRolled = spec.sleeves === 'rolled';

  // Compute world-local shoulder & elbow positions accounting for torso lean & yaw
  const torsoMatrix = new THREE.Matrix4()
    .makeTranslation(0, 0.52, -0.02)
    .multiply(new THREE.Matrix4().makeRotationY(torsoYaw))
    .multiply(new THREE.Matrix4().makeRotationX(leanX))
    .multiply(new THREE.Matrix4().makeTranslation(0, -0.52, 0.02));

  for (const side of [-1, 1]) {
    const isRight = side === 1;
    const handPos = isRight ? pose.hands.right : pose.hands.left;
    const handYaw = isRight ? pose.hands.yawR : pose.hands.yawL;

    const shoulderLocal = new THREE.Vector3(side * (shoulderW + 0.006), shoulderY - 0.032, 0.0).applyMatrix4(torsoMatrix);
    // Elbow clears chair armrests (x = +-0.255, y = 0.646) comfortably
    const elbowPos = new THREE.Vector3(
      side * Math.max(shoulderW + 0.055, 0.255),
      0.855,
      0.16,
    );
    const wristPos = new THREE.Vector3(
      handPos[0] - Math.sin(handYaw) * 0.015,
      handPos[1] + 0.012,
      handPos[2] - 0.028,
    );

    // Upper arm (always blazer/outfit sleeve)
    createLimbTube(
      personGroup,
      outfitMat,
      [
        [shoulderLocal.x, shoulderLocal.y, shoulderLocal.z],
        [
          THREE.MathUtils.lerp(shoulderLocal.x, elbowPos.x, 0.55) + side * 0.012,
          THREE.MathUtils.lerp(shoulderLocal.y, elbowPos.y, 0.55),
          THREE.MathUtils.lerp(shoulderLocal.z, elbowPos.z, 0.55) - 0.01,
        ],
        [elbowPos.x, elbowPos.y, elbowPos.z],
      ],
      (t) => THREE.MathUtils.lerp(0.052, 0.044, t),
      14,
      12,
    );

    if (isRolled) {
      // Upper 34% of forearm in rolled sleeve + thick cuff roll, lower 66% in skinColor
      const cuffPoint = new THREE.Vector3().lerpVectors(elbowPos, wristPos, 0.32);
      createLimbTube(
        personGroup,
        outfitMat,
        [
          [elbowPos.x, elbowPos.y, elbowPos.z],
          [cuffPoint.x, cuffPoint.y, cuffPoint.z],
        ],
        (t) => THREE.MathUtils.lerp(0.044, 0.047, t),
        10,
        12,
      );
      // Rolled cuff ring
      const cuffDir = new THREE.Vector3().subVectors(wristPos, elbowPos).normalize();
      const cuffRing = createMesh(new THREE.TorusGeometry(0.043, 0.011, 10, 18), outfitMat, personGroup, [cuffPoint.x, cuffPoint.y, cuffPoint.z]);
      cuffRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cuffDir);

      // Bare skin forearm tapering to wrist
      const skinStart = new THREE.Vector3().lerpVectors(elbowPos, wristPos, 0.28);
      createLimbTube(
        personGroup,
        skinMat,
        [
          [skinStart.x, skinStart.y, skinStart.z],
          [
            THREE.MathUtils.lerp(skinStart.x, wristPos.x, 0.5),
            THREE.MathUtils.lerp(skinStart.y, wristPos.y, 0.5) + 0.004,
            THREE.MathUtils.lerp(skinStart.z, wristPos.z, 0.5),
          ],
          [wristPos.x, wristPos.y, wristPos.z],
        ],
        (t) => THREE.MathUtils.lerp(0.039, 0.026, t),
        14,
        12,
      );
    } else {
      // Full tailored sleeve to just before wrist, plus shirt cuff & skin wrist
      const sleeveEnd = new THREE.Vector3().lerpVectors(elbowPos, wristPos, 0.88);
      createLimbTube(
        personGroup,
        outfitMat,
        [
          [elbowPos.x, elbowPos.y, elbowPos.z],
          [
            THREE.MathUtils.lerp(elbowPos.x, sleeveEnd.x, 0.5),
            THREE.MathUtils.lerp(elbowPos.y, sleeveEnd.y, 0.5) + 0.005,
            THREE.MathUtils.lerp(elbowPos.z, sleeveEnd.z, 0.5),
          ],
          [sleeveEnd.x, sleeveEnd.y, sleeveEnd.z],
        ],
        (t) => THREE.MathUtils.lerp(0.044, 0.035, t),
        14,
        12,
      );

      // Crisp shirt cuff peeking out of sleeve
      const cuffEnd = new THREE.Vector3().lerpVectors(elbowPos, wristPos, 0.94);
      createLimbTube(
        personGroup,
        shirtMat,
        [
          [sleeveEnd.x, sleeveEnd.y, sleeveEnd.z],
          [cuffEnd.x, cuffEnd.y, cuffEnd.z],
        ],
        0.031,
        6,
        12,
      );

      // Skin-toned wrist connecting cuff to palm
      createLimbTube(
        personGroup,
        skinMat,
        [
          [cuffEnd.x, cuffEnd.y, cuffEnd.z],
          [wristPos.x, wristPos.y, wristPos.z],
          [handPos[0], handPos[1] + 0.008, handPos[2] + 0.005],
        ],
        (t) => THREE.MathUtils.lerp(0.028, 0.025, t),
        6,
        10,
      );
    }

    buildHand(personGroup, skinMat, handPos, handYaw, isRight);
  }
}

/**
 * Build seated hips, thighs resting on chair cushion (y=0.46), lower legs, and shoes.
 */
function buildLowerBody(personGroup, pose, pantsMat, shoeMat) {
  const { hipW } = pose;

  // Seated pelvis / hips resting on chair seat (y = 0.46)
  createEllipsoid(personGroup, pantsMat, [0, 0.515, -0.02], [hipW, 0.068, 0.125], 20);

  for (const side of [-1, 1]) {
    const hipX = side * (hipW * 0.54);
    const kneeX = side * (hipW * 0.62);

    // Thigh from hip to knee
    createLimbTube(
      personGroup,
      pantsMat,
      [
        [hipX, 0.515, 0.01],
        [(hipX + kneeX) * 0.5, 0.515, 0.19],
        [kneeX, 0.505, 0.37],
      ],
      (t) => THREE.MathUtils.lerp(0.074, 0.058, t),
      12,
      12,
    );

    // Knee cap & lower leg down to ankle
    createLimbTube(
      personGroup,
      pantsMat,
      [
        [kneeX, 0.505, 0.37],
        [kneeX, 0.29, 0.375],
        [kneeX, 0.075, 0.355],
      ],
      (t) => THREE.MathUtils.lerp(0.058, 0.041, t),
      12,
      12,
    );

    // Shoe on the floor (y = 0 .. 0.065)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(kneeX, 0.0, 0.365);
    shoeGroup.rotation.y = side * 0.06;
    personGroup.add(shoeGroup);

    // Heel & main upper
    createEllipsoid(shoeGroup, shoeMat, [0, 0.036, 0.01], [0.042, 0.034, 0.072], 14);
    // Toe box
    createEllipsoid(shoeGroup, shoeMat, [0, 0.026, 0.088], [0.039, 0.024, 0.058], 14);
    // Grounded flat sole
    createMesh(new THREE.BoxGeometry(0.082, 0.012, 0.205), shoeMat, shoeGroup, [0, 0.006, 0.046]);
  }
}

async function buildSinglePerson(spec, gltfLoader) {
  const pose = POSE_VARIANTS[spec.id] || POSE_VARIANTS.main;
  const personGroup = new THREE.Group();
  personGroup.name = `person-${spec.id}`;
  personGroup.position.set(spec.x, 0, spec.z);
  personGroup.rotation.y = spec.yaw;

  const { headGroup, skinColor, hasFaceTexture } = await buildPersonHead(spec, gltfLoader);

  const outfitMat = new THREE.MeshStandardMaterial({ color: spec.outfit, roughness: 0.78, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.72, metalness: 0.01 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pose.pants, roughness: 0.82, metalness: 0.02 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: pose.shoe, roughness: 0.45, metalness: 0.06 });

  const materials = { outfitMat, shirtMat, skinMat };

  // Lower body (hips, thighs, calves, shoes)
  buildLowerBody(personGroup, pose, pantsMat, shoeMat);

  // Upper torso group leaning slightly toward the conference table
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.52, -0.02);
  torsoGroup.rotation.order = 'YXZ';
  torsoGroup.rotation.y = pose.torsoYaw;
  torsoGroup.rotation.x = pose.leanX;
  personGroup.add(torsoGroup);

  const innerTorso = new THREE.Group();
  innerTorso.position.set(0, -0.52, 0.02);
  torsoGroup.add(innerTorso);

  buildTorso(innerTorso, pose, materials);

  // Attach head & neck pivot at top of torso so neck joins collar seamlessly
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, pose.shoulderY + 0.04, 0.015);
  neckPivot.rotation.order = 'YXZ';
  neckPivot.rotation.y = pose.headYaw;
  neckPivot.rotation.x = pose.headPitch;
  neckPivot.rotation.z = pose.headRoll;
  innerTorso.add(neckPivot);

  headGroup.position.set(0, pose.headY - (pose.shoulderY + 0.04), 0.010);
  neckPivot.add(headGroup);

  // Arms and hands resting on tabletop
  buildArms(personGroup, innerTorso, spec, pose, materials);

  return {
    id: spec.id,
    name: spec.name,
    isMain: Boolean(spec.isMain),
    faceGlb: spec.faceGlb,
    hasFaceTexture,
    group: personGroup,
  };
}

/**
 * Build all 8 seated people in their Row A / Row B seats with photoreal faces,
 * skin-matched necks/wrists/hands, and contemporary office outfits.
 */
export async function buildPeople(scene, gltfLoader = new GLTFLoader()) {
  const group = new THREE.Group();
  group.name = 'meeting-people';

  const people = await Promise.all(PEOPLE_SPECS.map((spec) => buildSinglePerson(spec, gltfLoader)));
  for (const person of people) {
    group.add(person.group);
  }

  scene.add(group);
  return { group, people };
}
