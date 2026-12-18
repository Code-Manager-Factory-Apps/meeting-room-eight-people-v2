import * as THREE from 'three';

const FACE_LANDMARKS = { forehead: 10, chin: 152, left: 234, right: 454 };
const SKIN_FALLBACK = '#d8a88e';
const TAU = Math.PI * 2;

function finiteVector(value) {
  return value && Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z);
}

function landmarkPoint(geometry, landmarkIndex) {
  const position = geometry.getAttribute('position');
  if (!position || landmarkIndex >= position.count) return null;
  return new THREE.Vector3().fromBufferAttribute(position, landmarkIndex);
}

function edgeKey(a, b) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function findBoundaryLoops(geometry) {
  const index = geometry.getIndex();
  const position = geometry.getAttribute('position');
  if (!position) return [];
  const counts = new Map();
  const addTriangle = (a, b, c) => {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = edgeKey(u, v);
      const record = counts.get(key);
      if (record) record.count += 1;
      else counts.set(key, { a: u, b: v, count: 1 });
    }
  };
  if (index) {
    for (let i = 0; i + 2 < index.count; i += 3) addTriangle(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  } else {
    for (let i = 0; i + 2 < position.count; i += 3) addTriangle(i, i + 1, i + 2);
  }
  const adjacency = new Map();
  for (const { a, b, count } of counts.values()) {
    if (count !== 1) continue;
    if (!adjacency.has(a)) adjacency.set(a, []);
    if (!adjacency.has(b)) adjacency.set(b, []);
    adjacency.get(a).push(b);
    adjacency.get(b).push(a);
  }
  const unused = new Set(adjacency.keys());
  const loops = [];
  while (unused.size) {
    const start = unused.values().next().value;
    const loop = [start];
    unused.delete(start);
    let previous = -1;
    let current = start;
    for (let step = 0; step < 2048; step += 1) {
      const next = (adjacency.get(current) || []).find((candidate) => candidate !== previous && (unused.has(candidate) || candidate === start));
      if (next === undefined) break;
      if (next === start) {
        if (loop.length >= 5) loops.push(loop);
        break;
      }
      loop.push(next);
      unused.delete(next);
      previous = current;
      current = next;
    }
  }
  return loops;
}

function closeInteriorLoops(geometry) {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  if (!position || !uv) return;
  const loops = findBoundaryLoops(geometry);
  if (loops.length < 3) return;
  const bounds = new THREE.Box3().setFromBufferAttribute(position);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const outerLimit = size.x * size.y * 0.12;
  const candidates = loops.map((loop) => {
    const points = loop.map((id) => new THREE.Vector3().fromBufferAttribute(position, id));
    const centroid = points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / points.length);
    let twiceArea = 0;
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      twiceArea += (a.x - center.x) * (b.y - center.y) - (b.x - center.x) * (a.y - center.y);
    }
    const perimeterArea = Math.abs(twiceArea) * 0.5;
    return { loop, centroid, perimeterArea };
  }).filter(({ centroid, perimeterArea }) => (
    perimeterArea < outerLimit
    && Math.abs(centroid.x - center.x) < size.x * 0.34
    && Math.abs(centroid.y - center.y) < size.y * 0.38
  ));
  // The target face mesh has two eye rims and one mouth rim. Restricting the fan
  // to the central three small contours keeps the open silhouette untouched.
  candidates.sort((a, b) => b.perimeterArea - a.perimeterArea);
  const chosen = candidates.slice(0, 3);
  if (!chosen.length) return;
  const positions = Array.from(position.array);
  const uvs = Array.from(uv.array);
  const indices = geometry.getIndex() ? Array.from(geometry.getIndex().array) : Array.from({ length: position.count }, (_, i) => i);
  for (const { loop, centroid } of chosen) {
    let u = 0;
    let v = 0;
    for (const id of loop) {
      u += uv.getX(id);
      v += uv.getY(id);
    }
    const centerIndex = positions.length / 3;
    positions.push(centroid.x, centroid.y, centroid.z);
    uvs.push(u / loop.length, v / loop.length);
    for (let i = 0; i < loop.length; i += 1) indices.push(centerIndex, loop[i], loop[(i + 1) % loop.length]);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  for (const name of ['color', 'skinIndex', 'skinWeight']) {
    const original = geometry.getAttribute(name);
    if (original && original.itemSize === 3 && original.count === position.count) {
      const values = Array.from(original.array);
      const neutral = name === 'color' ? [1, 1, 1] : [0, 0, 0];
      for (let i = 0; i < chosen.length; i += 1) values.push(...neutral);
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
    }
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function alignFaceGeometry(geometry, targetHeight) {
  const position = geometry.getAttribute('position');
  if (!position) return new THREE.Group();
  const forehead = landmarkPoint(geometry, FACE_LANDMARKS.forehead);
  const chin = landmarkPoint(geometry, FACE_LANDMARKS.chin);
  const left = landmarkPoint(geometry, FACE_LANDMARKS.left);
  const right = landmarkPoint(geometry, FACE_LANDMARKS.right);
  const bounds = new THREE.Box3().setFromBufferAttribute(position);
  const center = bounds.getCenter(new THREE.Vector3());
  const pointsValid = [forehead, chin, left, right].every(finiteVector);
  let quaternion = new THREE.Quaternion();
  let landmarkHeight = 0;
  if (pointsValid) {
    const up = forehead.clone().sub(chin);
    landmarkHeight = up.length();
    const side = right.clone().sub(left);
    const normal = side.clone().cross(up).normalize();
    if (normal.z < 0) normal.negate();
    const faceUp = up.normalize();
    const faceRight = faceUp.clone().cross(normal).normalize();
    const basis = new THREE.Matrix4().makeBasis(faceRight, faceUp, normal);
    quaternion.setFromRotationMatrix(basis).invert();
  }
  const height = pointsValid && landmarkHeight > 1e-5 ? landmarkHeight : bounds.max.y - bounds.min.y;
  return { scale: targetHeight / Math.max(height, 1e-5), center, quaternion };
}

function sampleSkinColor(texture, fallback) {
  const color = new THREE.Color(fallback || SKIN_FALLBACK);
  const image = texture && texture.image;
  if (!image || typeof document === 'undefined') return color;
  try {
    const canvas = document.createElement('canvas');
    const width = Math.max(1, image.naturalWidth || image.videoWidth || image.width || 1);
    const height = Math.max(1, image.naturalHeight || image.videoHeight || image.height || 1);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return color;
    context.drawImage(image, 0, 0, width, height);
    const imageData = context.getImageData(0, 0, width, height).data;
    const cheekSamples = [];
    const regions = [
      [0.34, 0.54], [0.40, 0.52], [0.43, 0.57], [0.36, 0.60], [0.60, 0.54], [0.64, 0.52], [0.57, 0.57], [0.62, 0.60],
      [0.34, 0.46], [0.40, 0.46], [0.60, 0.46], [0.66, 0.46],
    ];
    for (const [u, v] of regions) {
      for (const flipV of [false, true]) {
        const x = Math.min(width - 1, Math.max(0, Math.round(u * (width - 1))));
        const y = Math.min(height - 1, Math.max(0, Math.round((flipV ? 1 - v : v) * (height - 1))));
        const offset = (y * width + x) * 4;
        const red = imageData[offset] / 255;
        const green = imageData[offset + 1] / 255;
        const blue = imageData[offset + 2] / 255;
        const sample = new THREE.Color().setRGB(red, green, blue, THREE.SRGBColorSpace);
        const max = Math.max(red, green, blue);
        const min = Math.min(red, green, blue);
        const luma = red * 0.2126 + green * 0.7152 + blue * 0.0722;
        const saturation = max > 0 ? (max - min) / max : 0;
        if (luma <= 0.80 && saturation >= 0.15 && imageData[offset + 3] > 180) cheekSamples.push(sample);
      }
    }
    if (cheekSamples.length) {
      cheekSamples.sort((a, b) => (a.r + a.g + a.b) - (b.r + b.g + b.b));
      const middle = cheekSamples.slice(Math.floor(cheekSamples.length * 0.2), Math.ceil(cheekSamples.length * 0.8));
      color.setRGB(
        middle.reduce((sum, sample) => sum + sample.r, 0) / middle.length,
        middle.reduce((sum, sample) => sum + sample.g, 0) / middle.length,
        middle.reduce((sum, sample) => sum + sample.b, 0) / middle.length,
        THREE.LinearSRGBColorSpace,
      );
    }
  } catch {
    // Cross-origin or unsupported image sources use the per-person fallback.
  }
  return color;
}

function mesh(material, geometry, parent, position = [0, 0, 0]) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...position);
  result.castShadow = true;
  result.receiveShadow = true;
  parent.add(result);
  return result;
}

function ellipsoid(parent, material, position, scale, detail = 24) {
  const result = mesh(material, new THREE.SphereGeometry(1, detail, Math.max(16, detail - 4)), parent, position);
  result.scale.set(...scale);
  return result;
}

function makeHairCap(parent, material, style) {
  const rx = 0.091;
  const ry = 0.111;
  const rz = 0.098;
  const cy = 0.014;
  const cz = -0.024;
  const segments = 56;
  const rings = 20;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= rings; j += 1) {
    const t = j / rings;
    for (let i = 0; i <= segments; i += 1) {
      const theta = TAU * i / segments;
      const frontness = Math.cos(theta);
      let hairline = frontness > 0.48 ? (style === 'shoulder_long' || style === 'long_wavy' ? 0.051 : 0.063) : (frontness > -0.15 ? 0.005 : -0.084);
      if (style === 'wavy_bob') hairline += frontness > 0 ? 0.002 : -0.008;
      const cosine = THREE.MathUtils.clamp((hairline - cy) / ry, -0.94, 0.88);
      const maxPhi = Math.acos(cosine);
      const phi = t * maxPhi;
      const sinPhi = Math.sin(phi);
      const wave = style === 'tousled_wavy' || style === 'wavy_bob' ? Math.sin(theta * 8 + phi * 3) * 0.0016 : 0;
      positions.push(
        (rx + wave) * sinPhi * Math.sin(theta),
        cy + ry * Math.cos(phi),
        cz + (rz + wave) * sinPhi * Math.cos(theta),
      );
      uvs.push(i / segments, t);
    }
  }
  for (let j = 0; j < rings; j += 1) {
    for (let i = 0; i < segments; i += 1) {
      const a = j * (segments + 1) + i;
      const b = a + segments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const cap = mesh(material, geometry, parent);
  cap.name = 'natural skull hugging hair shell';
  return cap;
}

function tube(parent, material, points, radius, tubularSegments = 24, radialSegments = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  return mesh(material, new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false), parent);
}

function makeHair(parent, style, color) {
  const hairMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.01 });
  const styleKey = style || 'short_spiky';
  makeHairCap(parent, hairMaterial, styleKey);
  // Individually sculpted locks create a broken hairline and directional volume.
  const swept = styleKey === 'main_swept' || styleKey === 'swept_medium';
  const long = styleKey === 'shoulder_long' || styleKey === 'long_wavy' || styleKey === 'swept_medium';
  const bob = styleKey === 'wavy_bob';
  const braided = styleKey === 'braids';
  const tousled = styleKey === 'tousled_wavy' || styleKey === 'short_spiky';
  const topCount = swept ? 7 : (braided ? 4 : 9);
  for (let i = 0; i < topCount; i += 1) {
    const t = i / Math.max(1, topCount - 1);
    const x = -0.056 + t * 0.112;
    const lift = swept ? 0.012 + (1 - t) * 0.012 : (tousled ? 0.010 + (i % 3) * 0.003 : 0.006);
    tube(parent, hairMaterial, [
      [x - 0.015, 0.055, 0.034],
      [x - 0.004, 0.082 + lift, 0.027],
      [x + 0.015 + (swept ? 0.022 : 0), 0.080 + lift, -0.002],
      [x + 0.022 + (swept ? 0.024 : 0), 0.062, -0.040],
    ], swept ? 0.011 : 0.009, 18, 7);
  }
  // Temple panels and a continuous rear section hide the backing perimeter.
  for (const side of [-1, 1]) {
    ellipsoid(parent, hairMaterial, [side * 0.076, -0.003, -0.022], [0.024, 0.071, 0.054], 20);
    tube(parent, hairMaterial, [
      [side * 0.070, 0.050, -0.012],
      [side * 0.087, 0.018, -0.030],
      [side * 0.080, -0.037, -0.050],
      [side * 0.062, -0.082, -0.047],
    ], 0.016, 24, 8);
  }
  ellipsoid(parent, hairMaterial, [0, -0.045, -0.071], [0.079, 0.066, 0.032], 24);
  if (long || bob) {
    for (const side of [-1, 1]) {
      const end = styleKey === 'shoulder_long' || styleKey === 'long_wavy' ? -0.265 : -0.165;
      const wave = styleKey === 'long_wavy' ? 0.012 : (bob ? 0.006 : 0.003);
      for (let strand = 0; strand < 4; strand += 1) {
        const x = side * (0.070 + strand * 0.006);
        tube(parent, hairMaterial, [
          [x, 0.014, -0.018],
          [x + side * wave, -0.055, -0.026],
          [x - side * wave, -0.125, -0.035],
          [x + side * wave * 0.65, end, -0.040],
        ], 0.011 + (strand % 2) * 0.002, 26, 7);
      }
    }
  }
  if (braided) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row += 1) {
        const x = side * (0.028 + row * 0.023);
        tube(parent, hairMaterial, [[x, 0.081, 0.018], [x + side * 0.006, 0.057, 0.050], [x, 0.031, 0.063], [x - side * 0.006, 0.004, 0.044], [x, -0.020, 0.018]], 0.0065, 28, 6);
      }
      tube(parent, hairMaterial, [[side * 0.078, 0.018, -0.010], [side * 0.091, -0.044, -0.023], [side * 0.083, -0.125, -0.028], [side * 0.070, -0.232, -0.035]], 0.014, 32, 8);
    }
  }
}

function makeBeard(parent, style, color) {
  if (!style || style === 'none') return;
  const beardMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.94 });
  if (style === 'full') {
    ellipsoid(parent, beardMaterial, [0, -0.065, 0.043], [0.069, 0.049, 0.034], 24);
    for (const side of [-1, 1]) ellipsoid(parent, beardMaterial, [side * 0.052, -0.023, 0.026], [0.024, 0.047, 0.030], 20);
    ellipsoid(parent, beardMaterial, [0, -0.021, 0.069], [0.043, 0.015, 0.018], 20);
  } else {
    ellipsoid(parent, beardMaterial, [0, -0.062, 0.044], [0.058, 0.027, 0.024], 22);
    ellipsoid(parent, beardMaterial, [0, -0.020, 0.070], [0.041, 0.013, 0.015], 20);
    for (const side of [-1, 1]) ellipsoid(parent, beardMaterial, [side * 0.054, -0.026, 0.023], [0.014, 0.033, 0.022], 18);
  }
}

function makeGlasses(parent) {
  const frame = new THREE.MeshStandardMaterial({ color: '#282522', roughness: 0.36, metalness: 0.18 });
  const lens = new THREE.MeshStandardMaterial({ color: '#b7c8cb', roughness: 0.18, metalness: 0.04, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 24; i += 1) {
      const angle = TAU * i / 24;
      points.push([side * 0.032 + Math.cos(angle) * 0.031, 0.012 + Math.sin(angle) * 0.022, 0.083]);
    }
    tube(parent, frame, points, 0.0025, 48, 5);
    ellipsoid(parent, lens, [side * 0.032, 0.012, 0.080], [0.029, 0.020, 0.0014], 20);
    tube(parent, frame, [[side * 0.061, 0.016, 0.080], [side * 0.073, 0.017, 0.052], [side * 0.083, 0.006, -0.030]], 0.0024, 12, 5);
  }
  tube(parent, frame, [[-0.003, 0.013, 0.083], [0, 0.018, 0.088], [0.003, 0.013, 0.083]], 0.0025, 10, 5);
}

function buildHeadBacking(parent, skinColor, spec) {
  const skinMaterial = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.0 });
  const head = ellipsoid(parent, skinMaterial, [0, 0.006, -0.056], [0.091, 0.103, 0.088], 32);
  head.name = 'skin matched 3D cranium backing';
  ellipsoid(parent, skinMaterial, [0, -0.109, -0.012], [0.039, 0.073, 0.043], 24).name = 'neck';
  for (const side of [-1, 1]) {
    ellipsoid(parent, skinMaterial, [side * 0.083, -0.002, 0.001], [0.018, 0.029, 0.020], 20).name = 'ear';
    ellipsoid(parent, skinMaterial, [side * 0.067, -0.028, 0.014], [0.012, 0.018, 0.012], 16);
  }
  // A small submental pad closes the lower mask edge without changing face scale.
  ellipsoid(parent, skinMaterial, [0, -0.079, -0.008], [0.055, 0.018, 0.024], 20);
  makeHair(parent, spec.hairStyle, spec.hair || '#38271e');
  makeBeard(parent, spec.beard, spec.beardColor || spec.hair || '#38271e');
  if (spec.glasses) makeGlasses(parent);
  return skinMaterial;
}

function normalizeMaterials(root) {
  const faceMeshes = [];
  let texture = null;
  root.traverse((object) => {
    if (!object.isMesh) return;
    faceMeshes.push(object);
    for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
      if (material && material.map) {
        material.map.colorSpace = THREE.SRGBColorSpace;
        material.map.needsUpdate = true;
        texture ||= material.map;
      }
      if (material) {
        material.side = THREE.DoubleSide;
        material.roughness = 0.78;
        material.metalness = 0;
        material.needsUpdate = true;
      }
    }
  });
  return { faceMeshes, texture };
}

/** Load, align, skin and integrate one photo-derived MediaPipe face mesh. */
export async function buildPersonHead(spec, gltfLoader) {
  if (!spec || !spec.faceGlb) throw new Error('buildPersonHead requires spec.faceGlb');
  if (!gltfLoader || typeof gltfLoader.loadAsync !== 'function') throw new Error('buildPersonHead requires a GLTFLoader with loadAsync()');
  const gltf = await gltfLoader.loadAsync(spec.faceGlb);
  const faceRoot = gltf.scene || gltf.scenes?.[0];
  if (!faceRoot) throw new Error(`Face GLB has no scene: ${spec.faceGlb}`);
  const { faceMeshes, texture } = normalizeMaterials(faceRoot);
  if (!faceMeshes.length) throw new Error(`Face GLB contains no mesh: ${spec.faceGlb}`);

  const targetHeight = spec.faceH || spec.faceHeight || 0.18;
  const headGroup = new THREE.Group();
  headGroup.name = `${spec.name || spec.id || 'person'} head`;
  const faceGroup = new THREE.Group();
  faceGroup.name = 'aligned photoreal face';
  headGroup.add(faceGroup);
  const anchor = faceMeshes[0];
  const alignment = alignFaceGeometry(anchor.geometry, targetHeight);
  // GLB output is a single face surface; apply the same rigid transform and
  // uniform scale to any additional primitive in that scene.
  const sourceCenter = alignment.center;
  const scale = alignment.scale;
  for (const faceMesh of faceMeshes) {
    const position = faceMesh.geometry.getAttribute('position');
    if (position) {
      const point = new THREE.Vector3();
      for (let i = 0; i < position.count; i += 1) {
        point.fromBufferAttribute(position, i).sub(sourceCenter).applyQuaternion(alignment.quaternion).multiplyScalar(scale);
        position.setXYZ(i, point.x, point.y, point.z);
      }
      position.needsUpdate = true;
    }
    faceMesh.position.set(0, 0, 0);
    faceMesh.quaternion.identity();
    faceMesh.scale.setScalar(1);
    faceMesh.geometry.deleteAttribute('normal');
    closeInteriorLoops(faceMesh.geometry);
    faceMesh.geometry.computeVertexNormals();
    faceMesh.frustumCulled = false;
    faceGroup.add(faceMesh);
  }
  // The face and its anatomical backing share a centered, front-facing frame.
  const skinColor = sampleSkinColor(texture, spec.skinFallback || SKIN_FALLBACK);
  buildHeadBacking(headGroup, skinColor, spec);
  return { headGroup, skinColor, hasFaceTexture: Boolean(texture), faceMesh: anchor };
}
