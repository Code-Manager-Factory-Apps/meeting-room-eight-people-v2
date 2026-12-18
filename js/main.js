import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CAMERA_PRESETS, getPresetById } from './presets.js';
import { buildRoom } from './roomBuilder.js';
import { buildExterior } from './exteriorBuilder.js';
import { buildFurniture } from './furnitureBuilder.js';
import { buildAllPeople } from './peopleBuilder.js';

const canvasHost = document.querySelector('#canvas-host');
const loadingBanner = document.querySelector('#loading-banner');
const errorBanner = document.querySelector('#error-banner');
const titleElement = document.querySelector('#view-title');
const captionElement = document.querySelector('#view-caption');
const presetBar = document.querySelector('#preset-bar');
const presetScroll = document.querySelector('.preset-scroll');
const presetButtons = [...document.querySelectorAll('#preset-bar [data-preset]')];
const orbitButton = document.querySelector('#btn-orbit');
const fullscreenButton = document.querySelector('#btn-fullscreen');

const ROOM_CAMERA_BOUNDS = Object.freeze({
  minX: -3.45,
  maxX: 3.45,
  minY: 1.20,
  maxY: 2.45,
  minZ: -2.40,
  maxZ: 2.40,
});

const ROOM_TARGET_BOUNDS = Object.freeze({
  minX: -3.40,
  maxX: 3.40,
  minY: 0.05,
  maxY: 2.40,
  minZ: -2.45,
  maxZ: 2.50,
});

const captions = {
  photo: 'A considered space for good ideas.',
  entrance: 'A clear welcome into the room.',
  window: 'Dusk settles beyond the glass.',
  side: 'A closer look along the table.',
  rear: 'The room, from the window side.',
  people: 'Eight seats. One shared table.',
  top: 'A plan of the whole space.',
};

const scene = new THREE.Scene();
scene.background = new THREE.Color('#273b59');
scene.fog = new THREE.FogExp2('#2b4060', 0.011);

const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.setAttribute('aria-label', 'Interactive 3D view of the meeting room');
canvasHost.append(renderer.domElement);

/**
 * Procedural indoor room reflection environment map for glossy floor tiles, glass, and brushed steel.
 */
function buildRoomEnvironmentMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#303842');

  // Ceiling warm downlight strips & pendant glow discs
  const warmGlow = new THREE.MeshBasicMaterial({ color: 0xfff0d4 });
  const brightWarm = new THREE.MeshBasicMaterial({ color: 0xfff7e6 });
  for (const x of [-2.4, -0.75, 0.30, 1.35, 2.5]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 3.6), warmGlow);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(x, 2.7, 0);
    envScene.add(strip);
  }
  for (const x of [-0.75, 0.30, 1.35]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), brightWarm);
    lamp.position.set(x, 2.05, -0.25);
    envScene.add(lamp);
  }

  // Cool blue dusk window wall reflection on -Z
  const duskWindowMat = new THREE.MeshBasicMaterial({ color: 0x628ec8 });
  const winPanel = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.4), duskWindowMat);
  winPanel.position.set(0, 1.3, -2.7);
  envScene.add(winPanel);

  // Soft neutral interior bounce walls & floor
  const wallBounce = new THREE.MeshBasicMaterial({ color: 0x9fa3a6, side: THREE.DoubleSide });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.8), wallBounce);
  backWall.position.set(0, 1.35, 2.7);
  backWall.rotation.y = Math.PI;
  envScene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.8), wallBounce);
  leftWall.position.set(-3.8, 1.35, 0);
  leftWall.rotation.y = Math.PI / 2;
  envScene.add(leftWall);

  const posterBounce = new THREE.MeshBasicMaterial({ color: 0x3b4d63, side: THREE.DoubleSide });
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.8), posterBounce);
  rightWall.position.set(3.8, 1.35, 0);
  rightWall.rotation.y = -Math.PI / 2;
  envScene.add(rightWall);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return envRT;
}

const roomEnvRT = buildRoomEnvironmentMap();

// Warm room bounce and cool window-side dusk fill keep both seating rows evenly lit
// without washing out the glossy floor tiles or exterior dusk palette.
scene.add(new THREE.HemisphereLight(0xdce6ee, 0x67584a, 1.35));
const warmKey = new THREE.DirectionalLight(0xffdfbd, 1.75);
warmKey.position.set(-2.8, 4.5, 3.8);
warmKey.castShadow = true;
warmKey.shadow.mapSize.set(2048, 2048);
warmKey.shadow.camera.left = -5;
warmKey.shadow.camera.right = 5;
warmKey.shadow.camera.top = 5;
warmKey.shadow.camera.bottom = -5;
warmKey.shadow.bias = -0.00015;
warmKey.shadow.normalBias = 0.025;
scene.add(warmKey);
const frontSoftbox = new THREE.DirectionalLight(0xffead5, 1.25);
frontSoftbox.position.set(0, 3.0, 4.5);
scene.add(frontSoftbox);
const rowAFill = new THREE.DirectionalLight(0xffe8d2, 0.85);
rowAFill.position.set(0, 2.4, 1.6);
scene.add(rowAFill);
const rowBFill = new THREE.DirectionalLight(0xc4ddf4, 0.95);
rowBFill.position.set(0, 3.2, -2.1);
scene.add(rowBFill);
const duskFill = new THREE.DirectionalLight(0x8bb6e6, 0.78);
duskFill.position.set(1.0, 3.0, -3.4);
scene.add(duskFill);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.enablePan = false;
controls.minDistance = 0.85;
controls.maxDistance = 5.4;
controls.minPolarAngle = 0.01;
controls.maxPolarAngle = Math.PI * 0.54;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.55;

let activePresetId = 'photo';
let ceilingGroup = null;
let animationFrame = 0;
let disposed = false;
let paused = false;

function clampCameraToRoom() {
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, ROOM_CAMERA_BOUNDS.minX, ROOM_CAMERA_BOUNDS.maxX);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, ROOM_CAMERA_BOUNDS.minY, ROOM_CAMERA_BOUNDS.maxY);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, ROOM_CAMERA_BOUNDS.minZ, ROOM_CAMERA_BOUNDS.maxZ);
  controls.target.x = THREE.MathUtils.clamp(controls.target.x, ROOM_TARGET_BOUNDS.minX, ROOM_TARGET_BOUNDS.maxX);
  controls.target.y = THREE.MathUtils.clamp(controls.target.y, ROOM_TARGET_BOUNDS.minY, ROOM_TARGET_BOUNDS.maxY);
  controls.target.z = THREE.MathUtils.clamp(controls.target.z, ROOM_TARGET_BOUNDS.minZ, ROOM_TARGET_BOUNDS.maxZ);
}

function computeResponsiveFov(baseFov, aspect, presetId) {
  if (aspect >= 1.25) return baseFov;
  const baseRad = THREE.MathUtils.degToRad(baseFov);
  const refAspect = presetId === 'top' ? 1.15 : 1.16;
  const desiredHalfV = Math.atan(Math.tan(baseRad * 0.5) * (refAspect / Math.max(aspect, 0.38)));
  const maxFov = presetId === 'top' ? 132 : 100;
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(desiredHalfV * 2), baseFov, maxFov);
}

function updateScrollCue() {
  if (!presetScroll || !presetBar) return;
  const maxScroll = presetScroll.scrollWidth - presetScroll.clientWidth;
  const canLeft = maxScroll > 4 && presetScroll.scrollLeft > 4;
  const canRight = maxScroll > 4 && presetScroll.scrollLeft < maxScroll - 4;
  presetScroll.dataset.scrollLeft = String(canLeft);
  presetScroll.dataset.scrollRight = String(canRight);
  presetBar.dataset.scrollRight = String(canRight);
}

function renderNow() {
  renderer.render(scene, camera);
}

function applyPresetCamera(preset) {
  const aspect = camera.aspect || 1;
  if (preset.id === 'top' && aspect < 0.85) {
    // On portrait screens, align the 7.4 m room length along the tall viewport axis
    camera.position.set(0.16, preset.position[1], 0);
  } else {
    camera.position.set(...preset.position);
  }
  controls.target.set(...preset.target);
  clampCameraToRoom();
  camera.fov = computeResponsiveFov(preset.fov, aspect, preset.id);
  camera.updateProjectionMatrix();
  controls.update();
  clampCameraToRoom();
}

function selectPreset(id) {
  const preset = getPresetById(id);
  if (!preset) return false;
  activePresetId = preset.id;
  applyPresetCamera(preset);
  if (ceilingGroup) ceilingGroup.visible = !preset.hideCeiling;
  for (const button of presetButtons) {
    const active = button.dataset.preset === preset.id;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  titleElement.textContent = preset.label;
  captionElement.textContent = captions[preset.id] ?? '';
  renderNow();
  return true;
}

for (const button of presetButtons) {
  button.addEventListener('click', () => selectPreset(button.dataset.preset));
}

if (presetScroll) {
  presetScroll.addEventListener('scroll', updateScrollCue, { passive: true });
}

orbitButton.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  orbitButton.setAttribute('aria-pressed', String(controls.autoRotate));
  orbitButton.title = controls.autoRotate ? 'Stop auto orbit' : 'Start auto orbit';
});

fullscreenButton.addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) await document.querySelector('#app').requestFullscreen();
    else await document.exitFullscreen();
  } catch (error) {
    console.warn('Fullscreen is unavailable in this browser.', error);
  }
});
document.addEventListener('fullscreenchange', () => {
  const isFullscreen = Boolean(document.fullscreenElement);
  fullscreenButton.title = isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
});

function resize() {
  if (disposed) return;
  const width = Math.max(1, canvasHost.clientWidth);
  const height = Math.max(1, canvasHost.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const preset = getPresetById(activePresetId);
  if (preset) {
    camera.fov = computeResponsiveFov(preset.fov, camera.aspect, preset.id);
    if (preset.id === 'top') {
      if (camera.aspect < 0.85) camera.position.set(0.16, preset.position[1], 0);
      else camera.position.set(...preset.position);
      clampCameraToRoom();
      controls.update();
    }
  }
  camera.updateProjectionMatrix();
  updateScrollCue();
  renderNow();
}

const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(canvasHost);
window.addEventListener('resize', resize, { passive: true });
selectPreset('photo');
resize();

function animate() {
  if (disposed || paused) {
    animationFrame = 0;
    return;
  }
  animationFrame = window.requestAnimationFrame(animate);
  controls.update();
  clampCameraToRoom();
  renderNow();
}
animate();

async function assembleRoom() {
  try {
    const roomResult = buildRoom(scene, { envMap: roomEnvRT.texture });
    ceilingGroup = roomResult.ceilingGroup;
    buildExterior(scene);
    buildFurniture(scene);
    const peopleResult = await buildAllPeople(scene);
    const people = peopleResult.people.map(({ id, name, isMain, faceGlb, hasFaceTexture }) => ({
      id,
      name,
      isMain: Boolean(isMain),
      faceGlb,
      hasFaceTexture: Boolean(hasFaceTexture),
    }));

    window.__MEETING_ROOM__ = {
      presets: CAMERA_PRESETS.map(({ id, label }) => ({ id, label })),
      selectPreset,
      get activePresetId() { return activePresetId; },
      set activePresetId(value) { selectPreset(value); },
      people,
      scene,
      camera,
      renderer,
    };
    selectPreset(activePresetId);
    updateScrollCue();
    loadingBanner.classList.add('is-hidden');
    window.setTimeout(() => loadingBanner.remove(), 350);
  } catch (error) {
    console.error('Meeting room failed to initialize:', error);
    loadingBanner.classList.add('is-hidden');
    errorBanner.hidden = false;
  }
}

window.addEventListener('pagehide', (event) => {
  paused = true;
  if (animationFrame) {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }
  if (!event.persisted) {
    disposed = true;
    resizeObserver.disconnect();
    controls.dispose();
    roomEnvRT.dispose();
    renderer.dispose();
  }
});

window.addEventListener('pageshow', (event) => {
  if (disposed) return;
  if (event.persisted || paused) {
    paused = false;
    resize();
    controls.update();
    clampCameraToRoom();
    if (!animationFrame) animate();
  }
});

assembleRoom();
