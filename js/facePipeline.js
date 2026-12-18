import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const FACE_HEIGHT = 0.18;
const TARGET_EYES_Z = 0.044;
const FACE_Y_OFFSET = -0.004;
const LANDMARKS = {
  forehead: 10,
  chin: 152,
  left: 234,
  right: 454,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  rightEyeOuter: 263,
  rightEyeInner: 362,
  leftCheek: 117,
  rightCheek: 346,
  leftCheekMid: 50,
  rightCheekMid: 280,
};
const DEFAULT_SKIN = '#d8a88e';
const loader = new GLTFLoader();

function makeSphere(parent, material, position, scale, widthSegments = 32, heightSegments = 24) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, widthSegments, heightSegments), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Build the full skin-toned volume behind a photo-derived face surface. */
export function buildHeadBacking(skinMaterial) {
  const headGroup = new THREE.Group();
  headGroup.name = 'head-backing';

  // Sculpt the cranium so the back/sides/top form a full 3D head under the hair,
  // while the front facial pocket stays safely recessed behind eyes/cheeks/nose
  // and still receives the face's outer temple/jaw perimeter seamlessly.
  const craniumGeo = new THREE.SphereGeometry(1, 44, 34);
  const pos = craniumGeo.getAttribute('position');
  const rx = 0.087;
  const ry = 0.099;
  const rzBack = 0.099;
  const rzFront = 0.039;
  for (let i = 0; i < pos.count; i += 1) {
    const nx = pos.getX(i);
    const ny = pos.getY(i);
    const nz = pos.getZ(i);
    // Smooth transition between full rear cranium depth and recessed front backing
    const frontBlend = THREE.MathUtils.smoothstep(nz, -0.15, 0.22);
    const rz = THREE.MathUtils.lerp(rzBack, rzFront, frontBlend);
    const x = nx * rx;
    const y = 0.008 + ny * ry;
    const z = -0.022 + nz * rz;
    pos.setXYZ(i, x, y, z);
  }
  craniumGeo.computeVertexNormals();
  const cranium = new THREE.Mesh(craniumGeo, skinMaterial);
  cranium.name = 'skin-cranium';
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  headGroup.add(cranium);

  // Under-jaw fill bridges the lower chin edge cleanly into the neck without protruding
  const jawFill = makeSphere(headGroup, skinMaterial, [0, -0.074, -0.002], [0.056, 0.032, 0.044], 24, 18);
  jawFill.name = 'skin-jaw-base';

  // Smooth anatomical neck cylinder descending cleanly into the collar/torso
  const neckGeo = new THREE.CylinderGeometry(0.042, 0.048, 0.145, 28, 1);
  const neck = new THREE.Mesh(neckGeo, skinMaterial);
  neck.position.set(0, -0.125, -0.022);
  neck.castShadow = true;
  neck.receiveShadow = true;
  neck.name = 'skin-neck';
  headGroup.add(neck);

  const ears = [-1, 1].map((side) => {
    const ear = makeSphere(headGroup, skinMaterial, [side * 0.084, 0.004, -0.014], [0.014, 0.025, 0.013], 24, 18);
    ear.name = side < 0 ? 'left-ear' : 'right-ear';
    ear.rotation.z = side * -0.08;
    return ear;
  });
  return { headGroup, cranium, neck, ears };
}

function vectorAt(attribute, index) {
  if (!attribute || index < 0 || index >= attribute.count) return null;
  return new THREE.Vector3().fromBufferAttribute(attribute, index);
}

function canonicalizeGeometry(geometry) {
  const position = geometry.getAttribute('position');
  if (!position || position.count < 4) throw new Error('Face GLB has no usable POSITION data');
  const bounds = new THREE.Box3().setFromBufferAttribute(position);
  const center = bounds.getCenter(new THREE.Vector3());
  const forehead = vectorAt(position, LANDMARKS.forehead);
  const chin = vectorAt(position, LANDMARKS.chin);
  const left = vectorAt(position, LANDMARKS.left);
  const right = vectorAt(position, LANDMARKS.right);

  let rotation = new THREE.Quaternion();
  let landmarkHeight = 0;
  if (forehead && chin && left && right) {
    const up = forehead.clone().sub(chin);
    landmarkHeight = up.length();
    const across = right.clone().sub(left);
    if (landmarkHeight > 1e-6 && across.length() > 1e-6) {
      up.normalize();
      const front = across.clone().cross(up).normalize();
      if (front.z < 0) front.negate();
      // The resulting local axes are right, up, front. This straightens roll and yaw
      // in the source portrait before applying a single uniform scale.
      const faceRight = up.clone().cross(front).normalize();
      const basis = new THREE.Matrix4().makeBasis(faceRight, up, front);
      rotation.setFromRotationMatrix(basis).invert();
    }
  }

  const height = landmarkHeight > 1e-6 ? landmarkHeight : bounds.max.y - bounds.min.y;
  const scale = FACE_HEIGHT / Math.max(height, 1e-6);
  const centered = new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z);
  const scaled = new THREE.Matrix4().makeScale(scale, scale, scale);
  const rotated = new THREE.Matrix4().makeRotationFromQuaternion(rotation);
  const transform = new THREE.Matrix4().copy(rotated).multiply(scaled).multiply(centered);
  geometry.applyMatrix4(transform);

  // Align face precisely in head-local space using canonicalized landmarks so the
  // entire facial surface (eyes, cheeks, nose, mouth, forehead, chin) sits cleanly
  // in front of the cranium while outer temple/jaw edges tuck into the backing.
  const alignedPos = geometry.getAttribute('position');
  const fh = vectorAt(alignedPos, LANDMARKS.forehead);
  const ch = vectorAt(alignedPos, LANDMARKS.chin);
  const eyePoints = [
    vectorAt(alignedPos, LANDMARKS.leftEyeOuter),
    vectorAt(alignedPos, LANDMARKS.leftEyeInner),
    vectorAt(alignedPos, LANDMARKS.rightEyeOuter),
    vectorAt(alignedPos, LANDMARKS.rightEyeInner),
  ].filter(Boolean);

  if (fh && ch) {
    const midX = (fh.x + ch.x) * 0.5;
    const midY = (fh.y + ch.y) * 0.5;
    const eyesZ = eyePoints.length
      ? eyePoints.reduce((sum, p) => sum + p.z, 0) / eyePoints.length
      : fh.z - 0.015;
    geometry.translate(-midX, -midY + FACE_Y_OFFSET, TARGET_EYES_Z - eyesZ);
  } else {
    geometry.translate(0, FACE_Y_OFFSET, TARGET_EYES_Z);
  }

  geometry.computeBoundingBox();
  return { scale, center, bounds: geometry.boundingBox.clone() };
}

function edgeKey(a, b) { return a < b ? `${a}:${b}` : `${b}:${a}`; }

function boundaryLoops(geometry) {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const edgeUse = new Map();
  const addTriangle = (a, b, c) => {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = edgeKey(u, v);
      const edge = edgeUse.get(key);
      if (edge) edge.count += 1;
      else edgeUse.set(key, { a: u, b: v, count: 1 });
    }
  };
  if (index) {
    for (let i = 0; i + 2 < index.count; i += 3) addTriangle(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  } else {
    for (let i = 0; i + 2 < position.count; i += 3) addTriangle(i, i + 1, i + 2);
  }
  const adjacent = new Map();
  for (const edge of edgeUse.values()) {
    if (edge.count !== 1) continue;
    if (!adjacent.has(edge.a)) adjacent.set(edge.a, []);
    if (!adjacent.has(edge.b)) adjacent.set(edge.b, []);
    adjacent.get(edge.a).push(edge.b);
    adjacent.get(edge.b).push(edge.a);
  }
  const remaining = new Set(adjacent.keys());
  const loops = [];
  while (remaining.size) {
    const start = remaining.values().next().value;
    const loop = [start];
    remaining.delete(start);
    let previous = -1;
    let current = start;
    for (let step = 0; step < 2048; step += 1) {
      const next = (adjacent.get(current) || []).find((id) => id !== previous && (remaining.has(id) || id === start));
      if (next === undefined) break;
      if (next === start) {
        if (loop.length >= 5) loops.push(loop);
        break;
      }
      loop.push(next);
      remaining.delete(next);
      previous = current;
      current = next;
    }
  }
  return loops;
}

function closeEyeAndMouthHoles(geometry) {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  if (!position || !uv) return;
  const box = new THREE.Box3().setFromBufferAttribute(position);
  const size = box.getSize(new THREE.Vector3());
  const loops = boundaryLoops(geometry);
  if (!loops.length) return;

  const candidates = loops.map((loop) => {
    const points = loop.map((id) => vectorAt(position, id));
    const centroid = points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / points.length);
    let twiceArea = 0;
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      twiceArea += a.x * b.y - b.x * a.y;
    }
    return { loop, centroid, area: Math.abs(twiceArea) * 0.5, ccw: twiceArea >= 0 };
  }).filter(({ centroid, area }) => (
    // Keep the central eye/mouth openings while leaving the outer face silhouette open.
    Math.abs(centroid.x) < size.x * 0.36
    && centroid.y > -size.y * 0.36 && centroid.y < size.y * 0.30
    && area < size.x * size.y * 0.12
  ));

  // Usually there are exactly three contours. Sorting by area retains the larger
  // eye/mouth openings first if the exporter produced additional tiny seams.
  candidates.sort((a, b) => b.area - a.area);
  const selected = candidates.slice(0, 3);
  if (!selected.length) return;
  const positions = Array.from(position.array);
  const uvs = Array.from(uv.array);
  const indices = geometry.getIndex()
    ? Array.from(geometry.getIndex().array)
    : Array.from({ length: position.count }, (_, i) => i);
  for (const { loop, centroid, ccw } of selected) {
    let u = 0;
    let v = 0;
    // The center UV is the boundary's interpolated average, keeping the cheek/skin
    // photo continuous over the small eye and inner-mouth openings.
    for (const id of loop) { u += uv.getX(id); v += uv.getY(id); }
    const centerIndex = positions.length / 3;
    positions.push(centroid.x, centroid.y, centroid.z);
    uvs.push(u / loop.length, v / loop.length);
    for (let i = 0; i < loop.length; i += 1) {
      const a = loop[i];
      const b = loop[(i + 1) % loop.length];
      if (ccw) indices.push(centerIndex, a, b);
      else indices.push(centerIndex, b, a);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function sampleSkinColor(texture, fallback, geometry) {
  const result = new THREE.Color(fallback || DEFAULT_SKIN);
  const image = texture?.image;
  if (!image || typeof document === 'undefined') return result;
  try {
    const canvas = document.createElement('canvas');
    const width = Math.max(1, image.naturalWidth || image.videoWidth || image.width || 1);
    const height = Math.max(1, image.naturalHeight || image.videoHeight || image.height || 1);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return result;
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;
    const uv = geometry.getAttribute('uv');
    const positions = geometry.getAttribute('position');
    const samples = [];
    const cheekIds = [
      LANDMARKS.leftCheek,
      LANDMARKS.rightCheek,
      LANDMARKS.leftCheekMid,
      LANDMARKS.rightCheekMid,
    ];
    const offsets = [[0, 0], [-0.01, 0], [0.01, 0], [0, -0.01], [0, 0.01], [-0.016, 0.008], [0.016, 0.008]];
    // GLTFLoader sets texture.flipY = false (top-left UV origin matching Canvas2D).
    // Only sample the texture's actual V orientation — never the mirrored V.
    const flipV = Boolean(texture.flipY);
    for (const id of cheekIds) {
      if (id >= uv.count || id >= positions.count) continue;
      const u0 = uv.getX(id);
      const v0 = uv.getY(id);
      for (const [du, dv] of offsets) {
        const x = THREE.MathUtils.clamp(Math.round((u0 + du) * (width - 1)), 0, width - 1);
        const rawV = v0 + dv;
        const y = THREE.MathUtils.clamp(Math.round((flipV ? 1 - rawV : rawV) * (height - 1)), 0, height - 1);
        const i = (y * width + x) * 4;
        const r = pixels[i] / 255;
        const g = pixels[i + 1] / 255;
        const b = pixels[i + 2] / 255;
        const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
        const maximum = Math.max(r, g, b);
        const minimum = Math.min(r, g, b);
        const saturation = maximum > 0 ? (maximum - minimum) / maximum : 0;
        if (pixels[i + 3] > 180 && luma >= 0.20 && luma <= 0.80 && saturation >= 0.15) {
          samples.push(new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace));
        }
      }
    }
    if (samples.length >= 4) {
      samples.sort((a, b) => (a.r + a.g + a.b) - (b.r + b.g + b.b));
      const start = Math.floor(samples.length * 0.25);
      const end = Math.max(start + 1, Math.ceil(samples.length * 0.75));
      const middle = samples.slice(start, end);
      result.setRGB(
        middle.reduce((sum, color) => sum + color.r, 0) / middle.length,
        middle.reduce((sum, color) => sum + color.g, 0) / middle.length,
        middle.reduce((sum, color) => sum + color.b, 0) / middle.length,
        THREE.LinearSRGBColorSpace,
      );
    }
  } catch {
    // A blocked canvas read falls back to the explicit skin tone on the person spec.
  }
  return result;
}

/** Load, front-align, close inner contours, and integrate one photo face surface. */
export async function loadAndIntegrateFace(headGroup, spec, skinMaterial) {
  const facePath = spec.faceGlb || spec.faceUrl || `./assets/faces/${spec.id === 'main' ? 'main' : spec.id}.glb`;
  const gltf = await loader.loadAsync(facePath);
  const sourceMesh = [];
  gltf.scene.traverse((node) => { if (node.isMesh && node.geometry?.getAttribute('position')) sourceMesh.push(node); });
  if (!sourceMesh.length) throw new Error(`No face mesh found in ${facePath}`);
  const source = sourceMesh[0];
  const geometry = source.geometry.clone();
  const { bounds } = canonicalizeGeometry(geometry);
  closeEyeAndMouthHoles(geometry);
  geometry.computeVertexNormals();

  const sourceMaterial = Array.isArray(source.material) ? source.material[0] : source.material;
  const texture = sourceMaterial?.map || null;
  if (texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    roughness: sourceMaterial?.roughness ?? 0.78,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const faceMesh = new THREE.Mesh(geometry, material);
  faceMesh.name = `${spec.id || 'person'}-photographic-face`;
  faceMesh.castShadow = true;
  faceMesh.receiveShadow = true;
  headGroup.add(faceMesh);

  const skinColor = sampleSkinColor(texture, spec.skinFallback || spec.skin || DEFAULT_SKIN, geometry);
  skinMaterial.color.copy(skinColor);
  return { faceMesh, skinColor, hasFaceTexture: Boolean(texture), bounds };
}
