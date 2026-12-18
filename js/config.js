export const ROOM_BOUNDS = Object.freeze({ minX: -3.7, maxX: 3.7, minZ: -2.6, maxZ: 2.6, height: 2.7 });

export const PRESETS = Object.freeze([
  { id: 'photo', label: 'Overview', position: [-3.30, 2.18, 2.20], target: [0.35, 1.15, -0.30], fov: 56 },
  { id: 'entrance', label: 'Entrance', position: [-0.65, 1.62, 1.30], target: [-2.35, 1.32, 2.58], fov: 58 },
  { id: 'window', label: 'Window', position: [0.35, 1.65, 1.55], target: [0.35, 1.35, -2.58], fov: 60 },
  { id: 'side', label: 'Side', position: [-3.30, 1.72, 0.35], target: [0.70, 1.05, -0.25], fov: 58 },
  { id: 'rear', label: 'Rear', position: [3.30, 1.85, -2.15], target: [-0.50, 1.05, 0.45], fov: 58 },
  { id: 'people', label: 'People', position: [-1.85, 1.56, -0.42], target: [-0.25, 1.36, 0.54], fov: 44 },
  { id: 'top', label: 'Plan', position: [0, 8.20, 0.22], target: [0, 0.10, 0], fov: 46 },
]);

export const PEOPLE_SPECS = Object.freeze([
  { id: 'main', name: 'Main Presenter', x: -1.05, z: 0.62, yaw: Math.PI, faceH: 0.184, skinFallback: '#d8a88e', hairStyle: 'main_swept', hair: '#2b1f18', outfit: '#1c2536', shirt: '#74a3d6', sleeves: 'blazer', isMain: true, beard: 'short', faceGlb: 'assets/faces/main.glb' },
  { id: 'colleague1', name: 'Claire', x: -0.15, z: 0.62, yaw: Math.PI, faceH: 0.174, skinFallback: '#e0b5a4', hairStyle: 'shoulder_long', hair: '#5a3a26', outfit: '#4f6b5b', shirt: '#ebe6dc', sleeves: 'blazer', faceGlb: 'assets/faces/colleague1.glb' },
  { id: 'colleague2', name: 'Amara', x: 0.75, z: 0.62, yaw: Math.PI, faceH: 0.174, skinFallback: '#8d573b', hairStyle: 'braids', hair: '#1b1513', outfit: '#b45538', shirt: '#b45538', sleeves: 'rolled', faceGlb: 'assets/faces/colleague2.glb' },
  { id: 'colleague3', name: 'Hana', x: 1.65, z: 0.62, yaw: Math.PI, faceH: 0.172, skinFallback: '#e2bfa8', hairStyle: 'wavy_bob', hair: '#38251c', outfit: '#b83c3c', shirt: '#f2e9e4', sleeves: 'blazer', faceGlb: 'assets/faces/colleague3.glb' },
  { id: 'colleague4', name: 'Lina', x: -1.05, z: -1.12, yaw: 0, faceH: 0.174, skinFallback: '#b87c52', hairStyle: 'long_wavy', hair: '#1b1615', outfit: '#265864', shirt: '#f0ece4', sleeves: 'blazer', faceGlb: 'assets/faces/colleague4.glb' },
  { id: 'colleague5', name: 'David', x: -0.15, z: -1.12, yaw: 0, faceH: 0.182, skinFallback: '#d7a78e', hairStyle: 'short_spiky', hair: '#4e3a2d', outfit: '#3d444d', shirt: '#b58638', sleeves: 'blazer', faceGlb: 'assets/faces/colleague5.glb' },
  { id: 'colleague6', name: 'Lucas', x: 0.75, z: -1.12, yaw: 0, faceH: 0.182, skinFallback: '#d4a489', hairStyle: 'tousled_wavy', hair: '#594030', outfit: '#4f5e42', shirt: '#c8ccd0', sleeves: 'rolled', faceGlb: 'assets/faces/colleague6.glb' },
  { id: 'colleague7', name: 'Martin', x: 1.65, z: -1.12, yaw: 0, faceH: 0.184, skinFallback: '#d5a387', hairStyle: 'swept_medium', hair: '#4a3022', outfit: '#354d6b', shirt: '#354d6b', sleeves: 'rolled', beard: 'full', glasses: true, faceGlb: 'assets/faces/colleague7.glb' },
]);
