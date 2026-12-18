export const CAMERA_PRESETS = Object.freeze([
  { id: 'photo', label: 'Overview', position: [-3.3, 2.2, 2.2], target: [0.35, 1.18, -0.3], fov: 56 },
  { id: 'entrance', label: 'Entrance', position: [-0.25, 1.58, 0.85], target: [-2.00, 1.32, 2.50], fov: 62 },
  { id: 'window', label: 'Window', position: [1.85, 1.68, 1.45], target: [-0.35, 1.28, -2.45], fov: 58 },
  { id: 'side', label: 'Side', position: [-3.3, 1.82, 0.35], target: [0.7, 1.05, -0.25], fov: 58 },
  { id: 'rear', label: 'Rear', position: [3.3, 1.85, -2.15], target: [-0.5, 1.05, 0.45], fov: 58 },
  { id: 'people', label: 'People', position: [-2.05, 1.60, -0.48], target: [-0.22, 1.28, 0.56], fov: 46 },
  { id: 'top', label: 'Plan', position: [0, 2.45, 0.16], target: [0, 0.05, 0], fov: 104, hideCeiling: true },
]);

export function getPresetById(id) {
  return CAMERA_PRESETS.find((preset) => preset.id === id);
}
