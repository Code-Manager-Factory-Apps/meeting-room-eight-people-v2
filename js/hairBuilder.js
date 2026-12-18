import * as THREE from 'three';
import { createHairTexture } from './textures.js';

const HEAD_CENTER = new THREE.Vector3(0, 0.008, -0.022);
const CRANIUM_RADII = new THREE.Vector3(0.094, 0.104, 0.104);

const DEFAULT_PROFILES = {
  main: {
    hairColor: '#2a1e17',
    style: 'side-swept-short',
    beard: 'short',
    glasses: false,
  },
  colleague1: {
    hairColor: '#4c3022',
    style: 'shoulder-waves',
    beard: 'none',
    glasses: false,
  },
  colleague2: {
    hairColor: '#1d1715',
    style: 'box-braids',
    beard: 'none',
    glasses: false,
  },
  colleague3: {
    hairColor: '#3b261c',
    style: 'wavy-bob',
    beard: 'none',
    glasses: false,
  },
  colleague4: {
    hairColor: '#1a1615',
    style: 'long-waves',
    beard: 'none',
    glasses: false,
  },
  colleague5: {
    hairColor: '#5a4636',
    style: 'short-crop',
    beard: 'none',
    glasses: false,
  },
  colleague6: {
    hairColor: '#4a3525',
    style: 'tousled-wavy',
    beard: 'stubble',
    glasses: false,
  },
  colleague7: {
    hairColor: '#6b3c22',
    style: 'swept-chestnut',
    beard: 'full',
    glasses: 'browline',
  },
};

const materialCache = new Map();

function getHairMaterial(hex, roughness = 0.9) {
  const key = `${hex}:${roughness.toFixed(2)}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const map = createHairTexture(hex);
  const mat = new THREE.MeshStandardMaterial({
    map,
    color: 0xffffff,
    roughness: THREE.MathUtils.clamp(roughness, 0.88, 0.92),
    metalness: 0.02,
  });
  materialCache.set(key, mat);
  return mat;
}

function addShadows(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Resolve normalized hair/beard/glasses profile from a person spec.
 */
function resolveProfile(spec = {}) {
  const id = spec.id || 'main';
  const base = DEFAULT_PROFILES[id] || DEFAULT_PROFILES.main;
  const hairColor = spec.hairColor || spec.hair || base.hairColor;
  const style = spec.hairStyle || spec.style || base.style;

  let beard = base.beard;
  if (spec.beard !== undefined && spec.beard !== null) {
    if (spec.beard === false || spec.beard === 'F' || spec.beard === 'none') beard = 'none';
    else if (spec.beard === true || spec.beard === 'T') beard = 'short';
    else beard = String(spec.beard);
  }

  let glasses = base.glasses;
  if (spec.glasses !== undefined && spec.glasses !== null) {
    if (spec.glasses === false || spec.glasses === 'F' || spec.glasses === 'none') glasses = false;
    else if (spec.glasses === true || spec.glasses === 'T') glasses = 'browline';
    else glasses = spec.glasses;
  }

  return { id, hairColor, style, beard, glasses };
}

/**
 * Build a skull-hugging base cap with a natural hairline above the forehead,
 * covering crown, sides, and back down to the nape without blocking the eyes.
 */
function buildSkullCap(material, {
  hairlineY = 0.074,
  templeZ = 0.006,
  napeY = -0.086,
  thicknessScale = 1.0,
} = {}) {
  const geom = new THREE.SphereGeometry(1, 56, 40);
  const pos = geom.getAttribute('position');
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    let x = nx * CRANIUM_RADII.x * thicknessScale;
    let y = HEAD_CENTER.y + ny * CRANIUM_RADII.y * thicknessScale;
    let z = HEAD_CENTER.z + nz * CRANIUM_RADII.z * thicknessScale;

    // Gently extend upper forehead crown forward so hair wraps seamlessly over the face forehead top
    if (ny > 0.45 && nz > 0.15) {
      const crownPull = THREE.MathUtils.smoothstep(ny, 0.45, 0.85) * THREE.MathUtils.smoothstep(nz, 0.15, 0.7);
      z += 0.014 * crownPull;
    }

    // Natural curved hairline: slightly lower at temples, softly arched over forehead
    const absX = Math.abs(x);
    const localHairlineY = hairlineY - 0.016 * Math.min(1, (absX / 0.076) ** 2);

    // Distance inside the open face window (front forehead/eyes/cheeks/chin)
    const inFront = z - templeZ;
    const belowHairline = localHairlineY - y;

    // Softly recess vertices inside the face opening behind the photo face without a sharp step
    if (inFront > 0 && belowHairline > 0) {
      const fFront = THREE.MathUtils.smoothstep(inFront, 0, 0.042);
      const fBelow = THREE.MathUtils.smoothstep(belowHairline, 0, 0.036);
      const tuck = fFront * fBelow;
      const shrink = 1 - 0.24 * tuck;
      x *= shrink;
      y = HEAD_CENTER.y + (y - HEAD_CENTER.y) * (1 - 0.10 * tuck);
      z = HEAD_CENTER.z + (z - HEAD_CENTER.z) * (1 - 0.36 * tuck);
    }

    // Taper smoothly down to the nape at the back
    if (y < napeY && z < 0.0) {
      const over = (napeY - y) / 0.035;
      const pull = THREE.MathUtils.clamp(over, 0, 1);
      y = THREE.MathUtils.lerp(y, napeY, pull * 0.72);
      x *= 1 - 0.18 * pull;
    }

    // Subtle tapered sideburns in front of ears
    if (z > -0.016 && z < 0.014 && y > -0.022 && y < 0.042 && absX > 0.072) {
      x += Math.sign(x) * 0.0018;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.name = 'hair-skull-cap';
  return addShadows(mesh);
}

/**
 * Create a sculpted ribbon/lock mesh along a 3D Catmull-Rom curve.
 * Cross-section orientation always stays aligned to the outward head normal
 * so locks hug the skull, neck, and shoulders without Frenet twisting.
 */
function createSculptedLock(points, {
  width = 0.024,
  thickness = 0.012,
  taperStart = 0.35,
  taperEnd = 0.12,
  segments = 20,
  radialSegments = 8,
  waveAmp = 0,
  waveFreq = 2.5,
  wavePhase = 0,
  material,
  name = 'hair-lock',
} = {}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p))),
  );

  const positions = [];
  const uvs = [];
  const indices = [];

  const tangent = new THREE.Vector3();
  const outward = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const center = new THREE.Vector3();

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    curve.getPointAt(t, center);
    curve.getTangentAt(t, tangent).normalize();

    // Outward normal points away from head center (projected orthogonal to tangent)
    outward.copy(center).sub(HEAD_CENTER);
    if (outward.lengthSq() < 1e-6) outward.set(0, 0, 1);
    outward.addScaledVector(tangent, -outward.dot(tangent));
    if (outward.lengthSq() < 1e-6) outward.set(0, 1, 0);
    outward.normalize();

    binormal.crossVectors(tangent, outward).normalize();

    // Optional sinusoidal wave along binormal & outward
    if (waveAmp > 0) {
      const env = Math.sin(Math.PI * t);
      const w = Math.sin(t * Math.PI * 2 * waveFreq + wavePhase) * waveAmp * env;
      center.addScaledVector(binormal, w);
      center.addScaledVector(outward, Math.cos(t * Math.PI * 2 * waveFreq + wavePhase) * waveAmp * 0.45 * env);
    }

    // Smooth taper at start and end
    const startFactor = THREE.MathUtils.lerp(taperStart, 1, THREE.MathUtils.smoothstep(t, 0, 0.22));
    const endFactor = THREE.MathUtils.lerp(1, taperEnd, THREE.MathUtils.smoothstep(t, 0.72, 1));
    const profile = startFactor * endFactor;

    const hw = width * 0.5 * profile;
    const ht = thickness * 0.5 * profile;

    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const vx = center.x + binormal.x * cosT * hw + outward.x * sinT * ht;
      const vy = center.y + binormal.y * cosT * hw + outward.y * sinT * ht;
      const vz = center.z + binormal.z * cosT * hw + outward.z * sinT * ht;

      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t * 2);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, material);
  mesh.name = name;
  return addShadows(mesh);
}

/**
 * Add an array of sculpted locks to a group.
 */
function addLocks(group, lockDefs, material) {
  for (let i = 0; i < lockDefs.length; i += 1) {
    const def = lockDefs[i];
    group.add(createSculptedLock(def.points, { ...def, material, name: def.name || `hair-lock-${i}` }));
  }
}

/**
 * Generate symmetric back-of-head & nape locks to give natural layered fullness.
 */
function addBackVolumeLocks(group, material, {
  count = 9,
  startY = 0.085,
  endY = -0.092,
  spreadX = 0.075,
  backZ = -0.118,
  width = 0.036,
  thickness = 0.016,
  waveAmp = 0.002,
} = {}) {
  for (let i = 0; i < count; i += 1) {
    const frac = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const x0 = frac * spreadX * 0.55;
    const xMid = frac * spreadX;
    const xEnd = frac * spreadX * 0.92;
    const zMid = backZ - (1 - frac * frac) * 0.012;
    const zEnd = backZ + 0.012 + Math.abs(frac) * 0.025;
    group.add(createSculptedLock(
      [
        [x0, startY, -0.035 - (1 - Math.abs(frac)) * 0.02],
        [xMid, (startY + endY) * 0.5 + 0.02, zMid],
        [xEnd, endY, zEnd],
      ],
      {
        width,
        thickness,
        taperStart: 0.45,
        taperEnd: 0.28,
        waveAmp,
        waveFreq: 1.5,
        wavePhase: i * 0.7,
        material,
        name: `back-lock-${i}`,
      },
    ));
  }
}

/** Style 1: Main man — short dark brown side-swept hair with natural volume on top. */
function buildSideSweptShort(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.072, templeZ: 0.006, napeY: -0.080 }));

  // Layered side-swept crown locks hugging the skull cleanly (matching portrait_ref.jpg)
  addLocks(group, [
    { points: [[-0.048, 0.078, 0.048], [-0.004, 0.098, 0.056], [0.048, 0.084, 0.042]], width: 0.038, thickness: 0.017, taperStart: 0.45, taperEnd: 0.32, waveAmp: 0.002, waveFreq: 1.4 },
    { points: [[-0.056, 0.088, 0.026], [0.0, 0.109, 0.032], [0.058, 0.090, 0.018]], width: 0.044, thickness: 0.018, taperStart: 0.5, taperEnd: 0.35, waveAmp: 0.002, waveFreq: 1.2 },
    { points: [[-0.060, 0.094, -0.002], [0.002, 0.114, 0.002], [0.062, 0.090, -0.010]], width: 0.046, thickness: 0.018, taperStart: 0.5, taperEnd: 0.35 },
    { points: [[-0.054, 0.092, -0.034], [0.004, 0.108, -0.034], [0.056, 0.084, -0.042]], width: 0.044, thickness: 0.016, taperStart: 0.45, taperEnd: 0.32 },
    // Soft feathered front sweep right along upper forehead hairline
    { points: [[-0.038, 0.072, 0.058], [0.008, 0.080, 0.062], [0.052, 0.070, 0.046]], width: 0.028, thickness: 0.012, taperStart: 0.35, taperEnd: 0.25 },
    // Neat skull-hugging tapered temples/sideburns
    { points: [[-0.074, 0.066, 0.012], [-0.088, 0.034, -0.004], [-0.083, -0.006, -0.016]], width: 0.028, thickness: 0.011, taperStart: 0.45, taperEnd: 0.25 },
    { points: [[0.074, 0.066, 0.012], [0.088, 0.034, -0.004], [0.083, -0.006, -0.016]], width: 0.028, thickness: 0.011, taperStart: 0.45, taperEnd: 0.25 },
  ], mat);

  // Tightly hugged tapered back layers (clean short nape with no detached flaps)
  addBackVolumeLocks(group, mat, { count: 7, startY: 0.082, endY: -0.058, spreadX: 0.052, backZ: -0.106, width: 0.032, thickness: 0.010, waveAmp: 0.001 });
}

/** Style 2: Colleague 1 — warm brown shoulder-length waves. */
function buildShoulderWaves(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.072, templeZ: 0.016, napeY: -0.088 }));

  // Crown parting & temple framing
  addLocks(group, [
    { points: [[-0.012, 0.086, 0.052], [-0.055, 0.082, 0.036], [-0.090, 0.042, 0.015], [-0.095, -0.045, 0.008], [-0.088, -0.165, 0.014]], width: 0.038, thickness: 0.018, waveAmp: 0.007, waveFreq: 2.2 },
    { points: [[-0.014, 0.096, 0.032], [-0.068, 0.086, 0.012], [-0.096, 0.035, -0.008], [-0.102, -0.062, -0.015], [-0.094, -0.185, -0.012]], width: 0.042, thickness: 0.018, waveAmp: 0.008, waveFreq: 2.4, wavePhase: 0.8 },
    { points: [[0.006, 0.086, 0.052], [0.054, 0.082, 0.036], [0.090, 0.042, 0.015], [0.095, -0.045, 0.008], [0.088, -0.165, 0.014]], width: 0.038, thickness: 0.018, waveAmp: 0.007, waveFreq: 2.2, wavePhase: 1.4 },
    { points: [[0.010, 0.096, 0.032], [0.068, 0.086, 0.012], [0.096, 0.035, -0.008], [0.102, -0.062, -0.015], [0.094, -0.185, -0.012]], width: 0.042, thickness: 0.018, waveAmp: 0.008, waveFreq: 2.4, wavePhase: 2.1 },
  ], mat);

  // Flowing shoulder-length back waves
  for (let i = 0; i < 9; i += 1) {
    const frac = (i / 8) * 2 - 1;
    const xTop = frac * 0.052;
    const xMid = frac * 0.086;
    const xEnd = frac * 0.082;
    const zBack = -0.118 + Math.abs(frac) * 0.036;
    group.add(createSculptedLock(
      [
        [xTop, 0.098, -0.025],
        [xMid, 0.032, zBack - 0.010],
        [xMid * 1.04, -0.075, zBack],
        [xEnd, -0.195 + Math.abs(frac) * 0.018, zBack + 0.018],
      ],
      {
        width: 0.040,
        thickness: 0.017,
        taperStart: 0.45,
        taperEnd: 0.20,
        waveAmp: 0.007,
        waveFreq: 2.3,
        wavePhase: i * 0.75,
        material: mat,
        name: `shoulder-wave-${i}`,
      },
    ));
  }
}

/** Style 3: Colleague 2 — crown rows + cascading box braids. */
function buildBoxBraids(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.072, templeZ: 0.018, napeY: -0.086 }));

  // Sculpted crown cornrow ridges curving from front hairline to crown/back
  for (let i = 0; i < 7; i += 1) {
    const frac = (i / 6) * 2 - 1;
    const x0 = frac * 0.058;
    const x1 = frac * 0.068;
    const x2 = frac * 0.060;
    group.add(createSculptedLock(
      [
        [x0, 0.076 - Math.abs(frac) * 0.010, 0.048 - Math.abs(frac) * 0.022],
        [x1, 0.112 - Math.abs(frac) * 0.012, -0.015],
        [x2, 0.072 - Math.abs(frac) * 0.010, -0.105 + Math.abs(frac) * 0.025],
      ],
      {
        width: 0.013,
        thickness: 0.011,
        taperStart: 0.6,
        taperEnd: 0.85,
        segments: 16,
        radialSegments: 6,
        waveAmp: 0.0012,
        waveFreq: 6,
        material: mat,
        name: `crown-row-${i}`,
      },
    ));
  }

  // Cascading box braids draping softly around sides and shoulders
  const braidCount = 26;
  for (let i = 0; i < braidCount; i += 1) {
    const t = i / (braidCount - 1);
    const angle = THREE.MathUtils.lerp(-Math.PI * 0.62, Math.PI * 1.62, t);
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    if (sinA > 0.32) continue;

    const rTop = 0.086;
    const rMid = 0.096;
    const x0 = cosA * rTop * 0.72;
    const z0 = -0.022 + sinA * rTop * 0.72;
    const x1 = cosA * rMid;
    const z1 = -0.022 + sinA * rMid;
    const dropY = -0.205 - (i % 3) * 0.012;
    const shoulderSpread = Math.abs(cosA) > 0.65 ? 1.06 : 0.94;

    group.add(createSculptedLock(
      [
        [x0, 0.086, z0],
        [x1, 0.026, z1],
        [x1 * 0.98, -0.095, z1 - 0.004],
        [x1 * shoulderSpread, dropY, z1 + 0.006],
      ],
      {
        width: 0.012,
        thickness: 0.011,
        taperStart: 0.72,
        taperEnd: 0.52,
        segments: 24,
        radialSegments: 6,
        waveAmp: 0.0032,
        waveFreq: 5.5,
        wavePhase: i * 1.1,
        material: mat,
        name: `box-braid-${i}`,
      },
    ));
  }
}

/** Style 4: Colleague 3 — dark brown wavy bob. */
function buildWavyBob(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.068, templeZ: 0.018, napeY: -0.086 }));

  // Asymmetric side-swept top & side bob curls
  addLocks(group, [
    { points: [[-0.036, 0.086, 0.048], [0.012, 0.104, 0.044], [0.068, 0.086, 0.024], [0.096, 0.032, 0.006], [0.084, -0.068, 0.006]], width: 0.042, thickness: 0.020, waveAmp: 0.005, waveFreq: 2.0 },
    { points: [[-0.048, 0.082, 0.032], [-0.088, 0.046, 0.014], [-0.098, -0.018, 0.004], [-0.082, -0.082, 0.008]], width: 0.040, thickness: 0.019, waveAmp: 0.006, waveFreq: 2.1, wavePhase: 0.9 },
    { points: [[-0.025, 0.072, 0.056], [0.020, 0.078, 0.058], [0.062, 0.066, 0.040]], width: 0.030, thickness: 0.015, taperStart: 0.45, taperEnd: 0.3 },
    { points: [[-0.052, 0.098, 0.005], [0.005, 0.114, 0.002], [0.065, 0.094, -0.008], [0.096, 0.022, -0.022], [0.084, -0.085, -0.018]], width: 0.044, thickness: 0.018, waveAmp: 0.005, waveFreq: 1.8 },
  ], mat);

  // Layered bob back curving inward at jawline/nape level
  for (let i = 0; i < 8; i += 1) {
    const frac = (i / 7) * 2 - 1;
    const x = frac * 0.078;
    const zBack = -0.118 + Math.abs(frac) * 0.032;
    group.add(createSculptedLock(
      [
        [x * 0.65, 0.095, -0.030],
        [x * 1.06, 0.022, zBack - 0.014],
        [x * 0.94, -0.092, zBack + 0.016],
      ],
      {
        width: 0.038,
        thickness: 0.017,
        taperStart: 0.45,
        taperEnd: 0.28,
        waveAmp: 0.004,
        waveFreq: 1.8,
        wavePhase: i * 0.8,
        material: mat,
        name: `bob-back-${i}`,
      },
    ));
  }
}

/** Style 5: Colleague 4 — long dark waves. */
function buildLongWaves(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.074, templeZ: 0.016, napeY: -0.088 }));

  // Swept-back crown volume + cascading front/side waves
  addLocks(group, [
    { points: [[-0.028, 0.080, 0.052], [-0.045, 0.106, 0.018], [-0.064, 0.085, -0.055], [-0.074, -0.065, -0.085], [-0.068, -0.235, -0.072]], width: 0.042, thickness: 0.018, waveAmp: 0.007, waveFreq: 2.5 },
    { points: [[0.028, 0.080, 0.052], [0.045, 0.106, 0.018], [0.064, 0.085, -0.055], [0.074, -0.065, -0.085], [0.068, -0.235, -0.072]], width: 0.042, thickness: 0.018, waveAmp: 0.007, waveFreq: 2.5, wavePhase: 1.2 },
    { points: [[-0.056, 0.074, 0.026], [-0.092, 0.032, 0.008], [-0.098, -0.085, 0.006], [-0.088, -0.220, 0.016]], width: 0.036, thickness: 0.016, waveAmp: 0.008, waveFreq: 2.7, wavePhase: 0.5 },
    { points: [[0.056, 0.074, 0.026], [0.092, 0.032, 0.008], [0.098, -0.085, 0.006], [0.088, -0.220, 0.016]], width: 0.036, thickness: 0.016, waveAmp: 0.008, waveFreq: 2.7, wavePhase: 1.9 },
  ], mat);

  // Long dark wavy curtain down the back
  for (let i = 0; i < 9; i += 1) {
    const frac = (i / 8) * 2 - 1;
    const x = frac * 0.078;
    const zBack = -0.120 + Math.abs(frac) * 0.035;
    group.add(createSculptedLock(
      [
        [x * 0.55, 0.102, -0.020],
        [x * 1.05, 0.025, zBack - 0.010],
        [x * 1.02, -0.105, zBack],
        [x * 0.94, -0.245 + Math.abs(frac) * 0.015, zBack + 0.014],
      ],
      {
        width: 0.042,
        thickness: 0.017,
        taperStart: 0.5,
        taperEnd: 0.18,
        waveAmp: 0.008,
        waveFreq: 2.6,
        wavePhase: i * 0.65,
        material: mat,
        name: `long-wave-${i}`,
      },
    ));
  }
}

/** Style 6: Colleague 5 — short textured crop. */
function buildShortCrop(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.074, templeZ: 0.018, napeY: -0.082 }));

  // Piecey upward-textured crown tufts
  const tufts = [
    [[-0.036, 0.082, 0.044], [-0.032, 0.112, 0.048], [-0.022, 0.124, 0.038]],
    [[0.0, 0.084, 0.048], [0.002, 0.116, 0.050], [0.006, 0.128, 0.038]],
    [[0.036, 0.082, 0.044], [0.034, 0.112, 0.048], [0.026, 0.124, 0.038]],
    [[-0.044, 0.094, 0.012], [-0.038, 0.120, 0.012], [-0.028, 0.128, 0.002]],
    [[0.0, 0.098, 0.014], [0.002, 0.124, 0.012], [0.004, 0.130, 0.002]],
    [[0.044, 0.094, 0.012], [0.040, 0.120, 0.012], [0.030, 0.128, 0.002]],
    [[-0.034, 0.096, -0.026], [-0.030, 0.118, -0.028], [-0.022, 0.122, -0.038]],
    [[0.028, 0.096, -0.026], [0.026, 0.118, -0.028], [0.020, 0.122, -0.038]],
  ];
  addLocks(group, tufts.map((points) => ({
    points,
    width: 0.026,
    thickness: 0.016,
    taperStart: 0.65,
    taperEnd: 0.22,
    segments: 10,
  })), mat);

  addBackVolumeLocks(group, mat, { count: 7, startY: 0.086, endY: -0.078, spreadX: 0.068, backZ: -0.114, width: 0.032, thickness: 0.013 });
}

/** Style 7: Colleague 6 — tousled wavy hair. */
function buildTousledWavy(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.070, templeZ: 0.016, napeY: -0.086 }));

  // Lively tousled curls across crown and temples
  addLocks(group, [
    { points: [[-0.042, 0.078, 0.048], [-0.015, 0.112, 0.056], [0.032, 0.104, 0.046]], width: 0.036, thickness: 0.022, waveAmp: 0.006, waveFreq: 2.0 },
    { points: [[0.046, 0.076, 0.046], [0.014, 0.116, 0.044], [-0.038, 0.106, 0.034]], width: 0.038, thickness: 0.022, waveAmp: 0.006, waveFreq: 2.2, wavePhase: 1.1 },
    { points: [[-0.056, 0.092, 0.018], [-0.004, 0.126, 0.018], [0.054, 0.106, 0.008]], width: 0.042, thickness: 0.024, waveAmp: 0.007, waveFreq: 2.0, wavePhase: 0.6 },
    { points: [[-0.058, 0.096, -0.018], [0.002, 0.124, -0.020], [0.062, 0.098, -0.028]], width: 0.044, thickness: 0.022, waveAmp: 0.006, waveFreq: 1.8, wavePhase: 1.8 },
    // Wavy side locks framing temples/ears
    { points: [[-0.066, 0.074, 0.024], [-0.094, 0.044, 0.008], [-0.090, -0.012, -0.006]], width: 0.034, thickness: 0.016, waveAmp: 0.005, waveFreq: 2.2 },
    { points: [[0.066, 0.074, 0.024], [0.094, 0.044, 0.008], [0.090, -0.012, -0.006]], width: 0.034, thickness: 0.016, waveAmp: 0.005, waveFreq: 2.2, wavePhase: 1.3 },
  ], mat);

  addBackVolumeLocks(group, mat, { count: 8, startY: 0.092, endY: -0.088, spreadX: 0.078, backZ: -0.120, width: 0.038, thickness: 0.018, waveAmp: 0.005 });
}

/** Style 8: Colleague 7 — swept-back chestnut hair with slight nape curl. */
function buildSweptChestnut(group, mat) {
  group.add(buildSkullCap(mat, { hairlineY: 0.073, templeZ: 0.016, napeY: -0.090 }));

  // Sleek swept-back top & sides
  addLocks(group, [
    { points: [[-0.032, 0.078, 0.052], [-0.028, 0.114, 0.012], [-0.024, 0.096, -0.068], [-0.022, 0.012, -0.118]], width: 0.040, thickness: 0.020 },
    { points: [[0.0, 0.080, 0.055], [0.0, 0.118, 0.014], [0.0, 0.098, -0.072], [0.0, 0.012, -0.122]], width: 0.042, thickness: 0.021 },
    { points: [[0.032, 0.078, 0.052], [0.028, 0.114, 0.012], [0.024, 0.096, -0.068], [0.022, 0.012, -0.118]], width: 0.040, thickness: 0.020 },
    // Swept temple sides tucking behind ears
    { points: [[-0.064, 0.070, 0.028], [-0.088, 0.046, -0.008], [-0.084, -0.012, -0.048]], width: 0.032, thickness: 0.015 },
    { points: [[0.064, 0.070, 0.028], [0.088, 0.046, -0.008], [0.084, -0.012, -0.048]], width: 0.032, thickness: 0.015 },
  ], mat);

  // Back layers with subtle outward flip at nape (matching colleague7_ref.jpg)
  for (let i = 0; i < 7; i += 1) {
    const frac = (i / 6) * 2 - 1;
    const x = frac * 0.066;
    group.add(createSculptedLock(
      [
        [x * 0.7, 0.086, -0.045],
        [x, 0.005, -0.118 + Math.abs(frac) * 0.024],
        [x * 1.05, -0.098, -0.112 + Math.abs(frac) * 0.030],
        [x * 1.08, -0.112, -0.124 + Math.abs(frac) * 0.026],
      ],
      {
        width: 0.034,
        thickness: 0.015,
        taperStart: 0.45,
        taperEnd: 0.25,
        material: mat,
        name: `chestnut-nape-${i}`,
      },
    ));
  }
}

/**
 * Build sculpted beard, moustache, or stubble matched to the person's jaw/chin.
 */
function buildFacialHair(beardType, mat) {
  const beardGroup = new THREE.Group();
  beardGroup.name = `facial-hair-${beardType}`;

  if (beardType === 'stubble') {
    // Light designer stubble hugging the jawline and chin
    addLocks(beardGroup, [
      {
        points: [
          [-0.066, -0.024, 0.012],
          [-0.052, -0.066, 0.036],
          [0.0, -0.091, 0.056],
          [0.052, -0.066, 0.036],
          [0.066, -0.024, 0.012],
        ],
        width: 0.018,
        thickness: 0.005,
        taperStart: 0.3,
        taperEnd: 0.3,
        segments: 24,
        name: 'stubble-jaw',
      },
      {
        points: [
          [-0.020, -0.024, 0.068],
          [0.0, -0.022, 0.072],
          [0.020, -0.024, 0.068],
        ],
        width: 0.007,
        thickness: 0.003,
        taperStart: 0.25,
        taperEnd: 0.25,
        segments: 10,
        name: 'stubble-moustache',
      },
    ], mat);
    return beardGroup;
  }

  if (beardType === 'short') {
    // Main man's photo face already carries his real short beard & moustache texture.
    // Add only a subtle jaw-perimeter & under-chin blend so side/3/4 views stay seamless
    // without obstructing his photographic lips, moustache, or chin.
    addLocks(beardGroup, [
      {
        points: [
          [-0.076, -0.008, -0.010],
          [-0.068, -0.052, 0.008],
          [-0.044, -0.082, 0.028],
          [0.0, -0.096, 0.042],
          [0.044, -0.082, 0.028],
          [0.068, -0.052, 0.008],
          [0.076, -0.008, -0.010],
        ],
        width: 0.016,
        thickness: 0.006,
        taperStart: 0.25,
        taperEnd: 0.25,
        segments: 28,
        name: 'short-beard-jaw-blend',
      },
    ], mat);
    return beardGroup;
  }

  if (beardType === 'full') {
    // Colleague 7's full sculpted chestnut beard extending below the photographic jawline
    addLocks(beardGroup, [
      {
        points: [
          [-0.076, -0.004, -0.010],
          [-0.070, -0.056, 0.012],
          [-0.046, -0.102, 0.034],
          [0.0, -0.128, 0.048],
          [0.046, -0.102, 0.034],
          [0.070, -0.056, 0.012],
          [0.076, -0.004, -0.010],
        ],
        width: 0.034,
        thickness: 0.016,
        taperStart: 0.35,
        taperEnd: 0.35,
        segments: 30,
        name: 'full-beard-outer',
      },
      {
        points: [
          [-0.052, -0.056, 0.026],
          [-0.032, -0.094, 0.044],
          [0.0, -0.122, 0.052],
          [0.032, -0.094, 0.044],
          [0.052, -0.056, 0.026],
        ],
        width: 0.030,
        thickness: 0.015,
        taperStart: 0.32,
        taperEnd: 0.32,
        segments: 22,
        name: 'full-beard-mid',
      },
      {
        points: [
          [0.0, -0.076, 0.052],
          [0.0, -0.106, 0.054],
          [0.0, -0.132, 0.046],
        ],
        width: 0.040,
        thickness: 0.017,
        taperStart: 0.5,
        taperEnd: 0.42,
        segments: 12,
        name: 'full-beard-center',
      },
    ], mat);
    return beardGroup;
  }

  return beardGroup;
}

/**
 * Build browline glasses (tortoiseshell upper brow + metallic lower rim + temples + lenses).
 */
function buildBrowlineGlasses() {
  const glasses = new THREE.Group();
  glasses.name = 'browline-glasses';

  const browMat = new THREE.MeshStandardMaterial({
    color: '#3c2416',
    roughness: 0.32,
    metalness: 0.08,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#b5945b',
    roughness: 0.25,
    metalness: 0.85,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#d8e6ee',
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  const eyeY = 0.026;
  const lensZ = 0.078;
  const eyeX = 0.031;

  for (const side of [-1, 1]) {
    const cx = side * eyeX;

    // Upper browline bar (curved thick tortoiseshell rim)
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx - side * 0.021, eyeY + 0.005, lensZ - 0.002),
      new THREE.Vector3(cx, eyeY + 0.017, lensZ + 0.001),
      new THREE.Vector3(cx + side * 0.022, eyeY + 0.011, lensZ - 0.004),
    ]);
    const browMesh = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 16, 0.0026, 8, false), browMat);
    browMesh.name = side < 0 ? 'glasses-brow-left' : 'glasses-brow-right';
    glasses.add(addShadows(browMesh));

    // Thin metallic lower wire rim
    const wireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx - side * 0.020, eyeY + 0.004, lensZ - 0.002),
      new THREE.Vector3(cx - side * 0.016, eyeY - 0.014, lensZ - 0.001),
      new THREE.Vector3(cx, eyeY - 0.017, lensZ),
      new THREE.Vector3(cx + side * 0.017, eyeY - 0.013, lensZ - 0.002),
      new THREE.Vector3(cx + side * 0.021, eyeY + 0.010, lensZ - 0.004),
    ]);
    const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 20, 0.0011, 6, false), metalMat);
    wireMesh.name = side < 0 ? 'glasses-rim-left' : 'glasses-rim-right';
    glasses.add(addShadows(wireMesh));

    // Subtle tinted glass lens
    const lensGeom = new THREE.CircleGeometry(0.0185, 24);
    const lens = new THREE.Mesh(lensGeom, lensMat);
    lens.position.set(cx, eyeY, lensZ - 0.001);
    lens.scale.set(1.06, 0.84, 1);
    lens.rotation.y = side * -0.10;
    lens.name = side < 0 ? 'glasses-lens-left' : 'glasses-lens-right';
    glasses.add(lens);

    // Temple arm curving back over the ear
    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + side * 0.022, eyeY + 0.011, lensZ - 0.004),
      new THREE.Vector3(side * 0.082, eyeY + 0.010, 0.042),
      new THREE.Vector3(side * 0.087, eyeY + 0.007, -0.004),
      new THREE.Vector3(side * 0.084, eyeY - 0.010, -0.026),
    ]);
    const templeMesh = new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 18, 0.0015, 6, false), browMat);
    templeMesh.name = side < 0 ? 'glasses-temple-left' : 'glasses-temple-right';
    glasses.add(addShadows(templeMesh));
  }

  // Metallic nose bridge
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.011, eyeY + 0.006, lensZ - 0.001),
    new THREE.Vector3(0, eyeY + 0.009, lensZ + 0.002),
    new THREE.Vector3(0.011, eyeY + 0.006, lensZ - 0.001),
  ]);
  const bridgeMesh = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 10, 0.0013, 6, false), metalMat);
  bridgeMesh.name = 'glasses-bridge';
  glasses.add(addShadows(bridgeMesh));

  return glasses;
}

const STYLE_BUILDERS = {
  'side-swept-short': buildSideSweptShort,
  'shoulder-waves': buildShoulderWaves,
  'box-braids': buildBoxBraids,
  'wavy-bob': buildWavyBob,
  'long-waves': buildLongWaves,
  'short-crop': buildShortCrop,
  'tousled-wavy': buildTousledWavy,
  'tousled-short': buildTousledWavy,
  'swept-chestnut': buildSweptChestnut,
};

/**
 * Build bespoke multi-piece sculpted hair, beard, and glasses in head-local coordinates.
 * @param {object} spec - Person specification (id, hair/hairColor, style/hairStyle, beard, glasses).
 * @returns {THREE.Group}
 */
export function buildHairAndAccessories(spec = {}) {
  const profile = resolveProfile(spec);
  const group = new THREE.Group();
  group.name = `${profile.id}-hair-and-accessories`;

  const hairMat = getHairMaterial(profile.hairColor, 0.90);
  const styleFn = STYLE_BUILDERS[profile.style] || buildSideSweptShort;
  styleFn(group, hairMat);

  if (profile.beard && profile.beard !== 'none') {
    const beardMat = getHairMaterial(profile.hairColor, 0.92);
    group.add(buildFacialHair(profile.beard, beardMat));
  }

  if (profile.glasses) {
    group.add(buildBrowlineGlasses());
  }

  return group;
}
