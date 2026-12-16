import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07121d);
scene.fog = new THREE.FogExp2(0x07121d, 0.011);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 300);
camera.position.set(0, 7.5, 18.5);
camera.lookAt(0, 0.6, -20);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.55;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xb9e8ff, 0x18202d, 2.7));
const keyLight = new THREE.DirectionalLight(0xe4f6ff, 4.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -18;
keyLight.shadow.camera.right = 18;
keyLight.shadow.camera.top = 22;
keyLight.shadow.camera.bottom = -12;
keyLight.shadow.bias = -0.0002;
keyLight.position.set(-8, 18, 8);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x28cfff, 38, 48, 1.8);
rimLight.position.set(8, 10, -26);
scene.add(rimLight);

const world = new THREE.Group();
scene.add(world);

// Layered sky stars use a wide, distant volume so they remain visible above the racing corridor.
const sky = new THREE.Group();
scene.add(sky);

function createStarTexture() {
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = 64;
  canvasTexture.height = 64;
  const context = canvasTexture.getContext('2d');
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.08, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.28, 'rgba(220,240,255,0.35)');
  glow.addColorStop(1, 'rgba(180,220,255,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarLayer(count, size, opacity, glow = false) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const starTints = [0xe8f5ff, 0xb9e8ff, 0xffe6c4, 0xcbbcff];
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    positions[offset] = (Math.random() - 0.5) * 320;
    positions[offset + 1] = 18 + Math.random() * 105;
    positions[offset + 2] = 35 - Math.random() * 330;
    const tint = new THREE.Color(starTints[Math.floor(Math.random() * starTints.length)]);
    colors[offset] = tint.r;
    colors[offset + 1] = tint.g;
    colors[offset + 2] = tint.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size,
    map: glow ? createStarTexture() : null,
    vertexColors: true,
    transparent: true,
    opacity,
    alphaTest: glow ? 0.01 : 0,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false
  });
  const points = new THREE.Points(geometry, material);
  sky.add(points);
  return points;
}

const distantStars = createStarLayer(1500, 0.11, 0.72);
const mediumStars = createStarLayer(280, 0.19, 0.82, true);
const brightStars = createStarLayer(72, 0.34, 0.88, true);

function createNebulaTexture() {
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = 256;
  canvasTexture.height = 256;
  const context = canvasTexture.getContext('2d');
  const haze = context.createRadialGradient(128, 128, 8, 128, 128, 128);
  haze.addColorStop(0, 'rgba(97,135,255,0.22)');
  haze.addColorStop(0.42, 'rgba(64,126,210,0.1)');
  haze.addColorStop(1, 'rgba(42,74,160,0)');
  context.fillStyle = haze;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvasTexture);
}

const nebulaTexture = createNebulaTexture();
for (const [x, y, z, scale] of [
  [-75, 58, -245, 120],
  [88, 82, -300, 150]
]) {
  const nebula = new THREE.Sprite(new THREE.SpriteMaterial({
    map: nebulaTexture,
    color: 0x9cbaff,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending
  }));
  nebula.position.set(x, y, z);
  nebula.scale.set(scale, scale * 0.62, 1);
  sky.add(nebula);
}

// Corridor floor
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(70, 300, 48, 180),
  new THREE.MeshStandardMaterial({
    color: 0x0b1a25,
    roughness: 0.62,
    metalness: 0.35,
    emissive: 0x04101a,
    emissiveIntensity: 0.55,
    wireframe: false
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.z = -115;
floor.receiveShadow = true;
world.add(floor);

// Grid overlay
const grid = new THREE.GridHelper(300, 60, 0x1ebbd4, 0x12394a);
grid.position.z = -115;
grid.position.y = 0.025;
grid.material.transparent = true;
grid.material.opacity = 0.52;
world.add(grid);

const tunnelRings = [];
for (let index = 0; index < 8; index++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(10.8, 0.03, 8, 96),
    new THREE.MeshBasicMaterial({
      color: index % 2 === 0 ? 0x277c9d : 0x275674,
      transparent: true,
      opacity: 0.24
    })
  );
  ring.position.set(0, 2.8, -38 - index * 32);
  world.add(ring);
  tunnelRings.push(ring);
}

// Side walls and pylons
const sideGlows = [];
for (const side of [-1, 1]) {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 4.5, 300),
    new THREE.MeshStandardMaterial({ color: 0x0b2731, emissive: 0x0a7182, emissiveIntensity: 0.5 })
  );
  wall.position.set(side * 13.5, 2.25, -115);
  world.add(wall);

  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 300),
    new THREE.MeshBasicMaterial({ color: 0x69dff6 })
  );
  rail.position.set(side * 12.8, 3.9, -115);
  world.add(rail);
  sideGlows.push(rail);

  for (let z = 5; z > -250; z -= 12) {
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 4.8, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x0a1a24, emissive: 0x125a68, emissiveIntensity: 0.7 })
    );
    pylon.position.set(side * 13.5, 2.4, z);
    pylon.rotation.z = side * 0.08;
    world.add(pylon);
  }
}

// Quadcopter drone
const craft = new THREE.Group();
const skinPalette = {
  ice: { body: 0x315563, trim: 0x82ecff, glow: 0x19cfff, emissive: 0x0a2531 },
  solar: { body: 0x57412a, trim: 0xffd277, glow: 0xff8a30, emissive: 0x38220b },
  nova: { body: 0x443453, trim: 0xffa1ef, glow: 0xe84aff, emissive: 0x2d0c3b }
};
const skinCatalog = {
  ice: { name: 'Glacier', cost: 0 },
  solar: { name: 'Solar', cost: 120 },
  nova: { name: 'Nova', cost: 240 }
};
const machineCatalog = {
  swiftwing: {
    name: 'Swiftwing',
    cost: 0,
    speed: 1,
    handling: 1,
    scale: 1,
    armor: 0,
    description: 'Balanced starter craft.'
  },
  bulwark: {
    name: 'Bulwark',
    cost: 220,
    speed: 0.9,
    handling: 0.92,
    scale: 1.08,
    armor: 1,
    description: 'Heavy frame with one impact guard per run.'
  },
  phantom: {
    name: 'Phantom',
    cost: 380,
    speed: 1.12,
    handling: 1.18,
    scale: 0.88,
    armor: 0,
    description: 'Light frame with extra speed and handling.'
  }
};
const upgradeCatalog = {
  engine: { name: 'Engine', description: 'Adds 1.5 starting speed per level.', costs: [80, 150, 240] },
  handling: { name: 'Handling', description: 'Improves steering response per level.', costs: [70, 130, 210] },
  shield: { name: 'Shield', description: 'Absorbs one collision per level, each run.', costs: [110, 190, 280] }
};
const playerStorageKey = 'voidRunnerPilot-v1';
function loadPlayer() {
  const defaults = {
    credits: 0,
    unlockedSkins: ['ice'],
    selectedSkin: 'ice',
    unlockedMachines: ['swiftwing'],
    selectedMachine: 'swiftwing',
    upgrades: { engine: 0, handling: 0, shield: 0 },
    settings: { sound: true, vibration: true }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(playerStorageKey) || 'null');
    if (!saved || typeof saved !== 'object') return defaults;
    const unlockedSkins = [...new Set(['ice', ...(Array.isArray(saved.unlockedSkins)
      ? saved.unlockedSkins.filter((skin) => Object.hasOwn(skinCatalog, skin))
      : [])])];
    const unlockedMachines = [...new Set(['swiftwing', ...(Array.isArray(saved.unlockedMachines)
      ? saved.unlockedMachines.filter((machine) => Object.hasOwn(machineCatalog, machine))
      : [])])];
    return {
      ...defaults,
      credits: Number.isSafeInteger(saved.credits) && saved.credits >= 0 ? saved.credits : 0,
      unlockedSkins,
      selectedSkin: unlockedSkins.includes(saved.selectedSkin) ? saved.selectedSkin : 'ice',
      unlockedMachines,
      selectedMachine: unlockedMachines.includes(saved.selectedMachine) ? saved.selectedMachine : 'swiftwing',
      upgrades: Object.fromEntries(Object.keys(upgradeCatalog).map((upgrade) => [
        upgrade,
        Number.isSafeInteger(saved.upgrades?.[upgrade])
          ? THREE.MathUtils.clamp(saved.upgrades[upgrade], 0, upgradeCatalog[upgrade].costs.length)
          : 0
      ])),
      settings: {
        sound: saved.settings?.sound !== false,
        vibration: saved.settings?.vibration !== false
      }
    };
  } catch (error) {
    console.warn('Could not load saved pilot progress; starting with defaults.', error);
    return defaults;
  }
}
const player = loadPlayer();
let activeSkin = player.selectedSkin;
let activeMachine = player.selectedMachine;
let modalOpen = false;
let noticeTimer;
let audioContext;
function savePlayer() {
  try {
    localStorage.setItem(playerStorageKey, JSON.stringify(player));
  } catch (error) {
    console.error('Could not save pilot progress.', error);
    showNotice('Progress could not be saved on this device.');
  }
}
function showNotice(message) {
  const notice = document.querySelector('#gameNotice');
  notice.textContent = message;
  notice.classList.add('visible');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('visible'), 2600);
}
function openModal(id) {
  document.querySelectorAll('.modal-backdrop').forEach((modal) => { modal.hidden = true; });
  const modal = document.querySelector(`#${id}`);
  modal.hidden = false;
  modalOpen = true;
  modal.querySelector('.modal-close').focus();
}
function closeModals() {
  document.querySelectorAll('.modal-backdrop').forEach((modal) => { modal.hidden = true; });
  modalOpen = false;
}
const hullMaterial = new THREE.MeshStandardMaterial({
  color: skinPalette.ice.body,
  emissive: skinPalette.ice.emissive,
  emissiveIntensity: 0.7,
  metalness: 0.82,
  roughness: 0.2
});
const trimMaterial = new THREE.MeshStandardMaterial({
  color: skinPalette.ice.trim,
  emissive: skinPalette.ice.glow,
  emissiveIntensity: 1.8,
  metalness: 0.6,
  roughness: 0.24
});
const darkFrameMaterial = new THREE.MeshStandardMaterial({
  color: 0x17252e, metalness: 0.78, roughness: 0.3
});
const motorMaterial = new THREE.MeshStandardMaterial({
  color: 0x0b1218, metalness: 0.88, roughness: 0.24
});
const propellerMaterial = new THREE.MeshStandardMaterial({
  color: 0x82919a, metalness: 0.48, roughness: 0.32, transparent: true, opacity: 0.82
});
const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.3, 6, 14), hullMaterial);
hull.rotation.x = Math.PI / 2;
hull.scale.set(1, 0.72, 0.8);
hull.position.y = 0.88;
hull.castShadow = true;
craft.add(hull);

const canopy = new THREE.Mesh(
  new THREE.SphereGeometry(0.48, 20, 14),
  new THREE.MeshPhysicalMaterial({
    color: 0x6bb8c8,
    emissive: 0x12313a,
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.19,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08
  })
);
canopy.scale.set(1.05, 0.5, 1.35);
canopy.position.set(0, 1.12, 0.08);
craft.add(canopy);

const cameraHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.25, 0.4), darkFrameMaterial);
cameraHousing.position.set(0, 0.79, -0.95);
cameraHousing.castShadow = true;
craft.add(cameraHousing);
const cameraLens = new THREE.Mesh(
  new THREE.SphereGeometry(0.15, 16, 12),
  new THREE.MeshPhysicalMaterial({
    color: 0x07121d, metalness: 0.9, roughness: 0.08, clearcoat: 1
  })
);
cameraLens.scale.set(1, 0.85, 0.55);
cameraLens.position.set(0, 0.8, -1.17);
craft.add(cameraLens);
const cameraLensRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 10, 24), trimMaterial);
cameraLensRing.position.set(0, 0.8, -1.13);
craft.add(cameraLensRing);

const motorOffsets = [
  { x: -1.62, z: -1.2, direction: 1 },
  { x: 1.62, z: -1.2, direction: -1 },
  { x: -1.62, z: 1.2, direction: -1 },
  { x: 1.62, z: 1.2, direction: 1 }
];
const propellers = [];
for (const [index, motorPosition] of motorOffsets.entries()) {
  const { x, z, direction } = motorPosition;
  const armDirection = new THREE.Vector3(x, 0.04, z);
  const armLength = armDirection.length();
  const armQuaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    armDirection.clone().normalize()
  );
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.13, armLength, 10),
    darkFrameMaterial
  );
  arm.position.set(x * 0.5, 0.84, z * 0.5);
  arm.quaternion.copy(armQuaternion);
  arm.castShadow = true;
  craft.add(arm);

  const armStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, armLength * 0.64, 8),
    trimMaterial
  );
  armStripe.position.set(x * 0.62, 0.88, z * 0.62);
  armStripe.quaternion.copy(armQuaternion);
  craft.add(armStripe);

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.33, 0.3, 16), motorMaterial);
  motor.position.set(x, 0.98, z);
  motor.castShadow = true;
  craft.add(motor);
  const motorCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.08, 16), trimMaterial);
  motorCap.position.set(x, 1.17, z);
  craft.add(motorCap);

  const rotor = new THREE.Group();
  rotor.position.set(x, 1.22, z);
  const blurDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 0.012, 32),
    new THREE.MeshBasicMaterial({
      color: 0x9bb7c2, transparent: true, opacity: 0.13, depthWrite: false
    })
  );
  rotor.add(blurDisc);

  const blade = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 1.12, 4, 8),
    propellerMaterial
  );
  blade.rotation.z = Math.PI / 2;
  blade.position.y = 0.025;
  blade.castShadow = true;
  rotor.add(blade);
  const propellerHub = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 10),
    darkFrameMaterial
  );
  propellerHub.position.y = 0.055;
  rotor.add(propellerHub);
  craft.add(rotor);
  propellers.push({ rotor, direction, phase: index * 0.4 });

  const navigationLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshBasicMaterial({ color: index % 2 === 0 ? 0xff5569 : 0x52ffbd })
  );
  navigationLight.position.set(x * 0.88, 0.93, z * 0.88);
  craft.add(navigationLight);

  const rotorLight = new THREE.PointLight(skinPalette.ice.glow, 2.4, 5, 2);
  rotorLight.position.set(x, 1.12, z);
  craft.add(rotorLight);
}

for (const side of [-1, 1]) {
  const landingLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 0.58, 8),
    darkFrameMaterial
  );
  landingLeg.position.set(side * 0.72, 0.48, 0.28);
  landingLeg.rotation.z = side * -0.28;
  craft.add(landingLeg);

  const skid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1.45, 8),
    darkFrameMaterial
  );
  skid.rotation.x = Math.PI / 2;
  skid.position.set(side * 0.82, 0.19, 0.32);
  craft.add(skid);
}

craft.position.set(0, 0.05, 5);
scene.add(craft);

const skinButtons = document.querySelectorAll('.skin-option');
function setSkin(skinName) {
  const palette = skinPalette[skinName];
  if (!palette || !player.unlockedSkins.includes(skinName)) return;
  activeSkin = skinName;
  player.selectedSkin = skinName;
  hullMaterial.color.setHex(palette.body);
  hullMaterial.emissive.setHex(palette.emissive);
  trimMaterial.color.setHex(palette.trim);
  trimMaterial.emissive.setHex(palette.glow);
  craft.children.forEach((part) => {
    if (part.isPointLight) part.color.setHex(palette.glow);
  });
  engineTrail.material.color.setHex(palette.glow);
  skinButtons.forEach((button) => {
    const selected = button.dataset.skin === skinName;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  renderSkinPicker();
  savePlayer();
  renderHangar();
}
skinButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (!player.unlockedSkins.includes(button.dataset.skin)) {
      showNotice('Unlock that skin in the hangar with collected cores.');
      return;
    }
    setSkin(button.dataset.skin);
  });
});

const obstacles = [];
const cores = [];
const bursts = [];
const clock = new THREE.Clock();
let running = false;
let distance = 0;
let coreCount = 0;
let speed = 19;
let targetX = 0;
let targetY = 0;
let spawnTimer = 0;
let coreTimer = 0;
let hitCooldown = 0;

const engineParticleCount = 72;
const enginePositions = new Float32Array(engineParticleCount * 3);
const engineGeometry = new THREE.BufferGeometry();
engineGeometry.setAttribute('position', new THREE.BufferAttribute(enginePositions, 3));
const engineTrail = new THREE.Points(
  engineGeometry,
  new THREE.PointsMaterial({
    color: skinPalette.ice.glow,
    size: 0.075,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  })
);
scene.add(engineTrail);
setSkin(activeSkin);
applyMachine(activeMachine);
renderSkinPicker();
renderHangar();
const engineParticleLives = Array.from({ length: engineParticleCount }, () => Math.random());
let shieldCharges = 0;
let currentSector = 1;

function renderSkinPicker() {
  skinButtons.forEach((button) => {
    const skin = button.dataset.skin;
    const unlocked = player.unlockedSkins.includes(skin);
    const label = button.querySelector('span:last-child');
    button.classList.toggle('selected', activeSkin === skin);
    button.classList.toggle('locked', !unlocked);
    button.setAttribute('aria-pressed', String(activeSkin === skin));
    label.textContent = unlocked ? skinCatalog[skin].name.toUpperCase() : `LOCKED · ${skinCatalog[skin].cost}`;
  });
}

function renderHangar() {
  const machineContainer = document.querySelector('#machineItems');
  const skinContainer = document.querySelector('#skinItems');
  const upgradeContainer = document.querySelector('#upgradeItems');
  if (!machineContainer || !skinContainer || !upgradeContainer) return;

  document.querySelector('#walletBalance').textContent = player.credits;
  machineContainer.innerHTML = Object.entries(machineCatalog).map(([id, machine]) => {
    const owned = player.unlockedMachines.includes(id);
    const selected = activeMachine === id;
    const action = owned ? 'select-machine' : 'buy-machine';
    const buttonText = selected ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY · ${machine.cost} CORES`;
    return `<article class="hangar-item${selected ? ' selected' : ''}">
      <strong>${machine.name}</strong>
      <p>${machine.description}</p>
      <span class="item-meta">${Math.round(machine.speed * 100)}% SPEED · ${Math.round(machine.handling * 100)}% HANDLING${machine.armor ? ' · 1 ARMOR' : ''}</span>
      <button type="button" data-action="${action}" data-id="${id}" ${selected ? 'disabled' : ''}>${buttonText}</button>
    </article>`;
  }).join('');

  skinContainer.innerHTML = Object.entries(skinCatalog).map(([id, skin]) => {
    const owned = player.unlockedSkins.includes(id);
    const selected = activeSkin === id;
    const action = owned ? 'select-skin' : 'buy-skin';
    const buttonText = selected ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY · ${skin.cost} CORES`;
    return `<article class="hangar-item${selected ? ' selected' : ''}">
      <strong>${skin.name}</strong>
      <p>${owned ? 'Colorway unlocked for your fleet.' : 'Unlock this colorway for every machine.'}</p>
      <span class="item-meta">${owned ? 'OWNED' : 'COSMETIC COLORWAY'}</span>
      <button type="button" data-action="${action}" data-id="${id}" ${selected ? 'disabled' : ''}>${buttonText}</button>
    </article>`;
  }).join('');

  upgradeContainer.innerHTML = Object.entries(upgradeCatalog).map(([id, upgrade]) => {
    const level = player.upgrades[id];
    const cost = upgrade.costs[level];
    return `<article class="hangar-item">
      <strong>${upgrade.name} · LV ${level}/${upgrade.costs.length}</strong>
      <p>${upgrade.description}</p>
      <span class="item-meta">${level === upgrade.costs.length ? 'MAX LEVEL' : `NEXT UPGRADE · ${cost} CORES`}</span>
      <button type="button" data-action="buy-upgrade" data-id="${id}" ${cost === undefined ? 'disabled' : ''}>
        ${cost === undefined ? 'MAXED' : `UPGRADE · ${cost}`}
      </button>
    </article>`;
  }).join('');
}

const storeProducts = [
  { id: 'voidrunner_cores_250', name: 'Core Cache', detail: '250 energy cores', price: '$0.99*' },
  { id: 'voidrunner_solar_pack', name: 'Solar Pilot Pack', detail: 'Solar skin + 400 cores', price: '$1.99*' },
  { id: 'voidrunner_fleet_bundle', name: 'Fleet Bundle', detail: 'Nova skin + 900 cores', price: '$4.99*' }
];
document.querySelector('#storeItems').innerHTML = storeProducts.map((product) => `
  <article class="hangar-item">
    <strong>${product.name}</strong>
    <p>${product.detail}</p>
    <span class="item-meta">${product.price} · DEMO PRICE</span>
    <span class="item-meta">ID: ${product.id}</span>
    <button type="button" data-action="preview-product" data-id="${product.id}">PREVIEW OFFER</button>
  </article>
`).join('');

function updateProgressHud() {
  const sector = Math.floor(distance / 500) + 1;
  document.querySelector('#level').textContent = String(sector).padStart(2, '0');
  document.querySelector('#shieldCount').textContent = shieldCharges;
  if (sector > currentSector) {
    currentSector = sector;
    showNotice(`SECTOR ${String(sector).padStart(2, '0')} REACHED`);
  }
}

function applyMachine(machineId) {
  activeMachine = machineId;
  player.selectedMachine = machineId;
  craft.scale.setScalar(machineCatalog[machineId].scale);
}

function buyWithCores(cost) {
  if (player.credits < cost) {
    showNotice(`You need ${cost - player.credits} more cores for this upgrade.`);
    return false;
  }
  player.credits -= cost;
  savePlayer();
  return true;
}

function handleHangarAction(action, id) {
  if (action === 'select-machine' && player.unlockedMachines.includes(id)) {
    applyMachine(id);
    savePlayer();
    renderHangar();
    return;
  }
  if (action === 'buy-machine' && Object.hasOwn(machineCatalog, id) &&
      buyWithCores(machineCatalog[id].cost)) {
    player.unlockedMachines.push(id);
    applyMachine(id);
    savePlayer();
    renderHangar();
    showNotice(`${machineCatalog[id].name} added to your fleet.`);
    return;
  }
  if (action === 'select-skin' && player.unlockedSkins.includes(id)) {
    setSkin(id);
    return;
  }
  if (action === 'buy-skin' && Object.hasOwn(skinCatalog, id) &&
      buyWithCores(skinCatalog[id].cost)) {
    player.unlockedSkins.push(id);
    setSkin(id);
    renderHangar();
    showNotice(`${skinCatalog[id].name} skin unlocked.`);
    return;
  }
  if (action === 'buy-upgrade' && Object.hasOwn(upgradeCatalog, id)) {
    const level = player.upgrades[id];
    const cost = upgradeCatalog[id].costs[level];
    if (cost !== undefined && buyWithCores(cost)) {
      player.upgrades[id]++;
      savePlayer();
      renderHangar();
      showNotice(`${upgradeCatalog[id].name} upgraded to level ${player.upgrades[id]}.`);
    }
    return;
  }
  if (action === 'preview-product') {
    showNotice('Google Play Billing is not connected. This demo offer will not charge you.');
  }
}

document.querySelector('#machineItems').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) handleHangarAction(button.dataset.action, button.dataset.id);
});
document.querySelector('#skinItems').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) handleHangarAction(button.dataset.action, button.dataset.id);
});
document.querySelector('#upgradeItems').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) handleHangarAction(button.dataset.action, button.dataset.id);
});
document.querySelector('#storeItems').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) handleHangarAction(button.dataset.action, button.dataset.id);
});

document.querySelector('#settingsButton').addEventListener('click', () => openModal('settingsModal'));
document.querySelector('#hangarButton').addEventListener('click', () => {
  renderHangar();
  openModal('hangarModal');
});
document.querySelector('#shopButton').addEventListener('click', () => openModal('shopModal'));
document.querySelector('#gameOverHangarButton').addEventListener('click', () => {
  renderHangar();
  openModal('hangarModal');
});
document.querySelector('#gameOverShopButton').addEventListener('click', () => openModal('shopModal'));
document.querySelector('#hangarShopButton').addEventListener('click', () => openModal('shopModal'));
document.querySelector('#storeHangarButton').addEventListener('click', () => {
  renderHangar();
  openModal('hangarModal');
});
document.querySelectorAll('[data-close-modal]').forEach((button) => {
  button.addEventListener('click', closeModals);
});
document.querySelectorAll('.modal-backdrop').forEach((modal) => {
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModals();
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalOpen) closeModals();
});
document.querySelector('#soundToggle').checked = player.settings.sound;
document.querySelector('#vibrationToggle').checked = player.settings.vibration;
document.querySelector('#soundToggle').addEventListener('change', (event) => {
  player.settings.sound = event.currentTarget.checked;
  savePlayer();
});
document.querySelector('#vibrationToggle').addEventListener('change', (event) => {
  player.settings.vibration = event.currentTarget.checked;
  savePlayer();
});

function createCoreBurst(position) {
  const count = 24;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    const direction = new THREE.Vector3(
      Math.random() * 2 - 1,
      Math.random() * 2 - 1,
      Math.random() * 2 - 1
    ).normalize();
    velocities.push(direction.multiplyScalar(1.6 + Math.random() * 4));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: skinPalette[activeSkin].trim,
    size: 0.16,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const points = new THREE.Points(geometry, material);
  points.position.copy(position);
  scene.add(points);
  bursts.push({ points, velocities, age: 0, lifetime: 0.65 });
}

function makeObstacle() {
  const type = Math.random();
  const group = new THREE.Group();
  if (type < 0.55) {
    group.userData.height = 2.3;
    group.userData.kind = 'barrier';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.3, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x25101a, emissive: 0x80142d, emissiveIntensity: 0.7, metalness: 0.7, roughness: 0.3 })
    );
    body.castShadow = true;
    body.receiveShadow = true;
    body.position.y = 1.15;
    group.add(body);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.08, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xff3a70 })
    );
    stripe.position.y = 1.15;
    group.add(stripe);
    const warningLight = new THREE.PointLight(0xff285f, 4, 8);
    warningLight.position.set(0, 2.1, 0.4);
    group.add(warningLight);
  } else {
    group.userData.height = 5.5;
    group.userData.kind = 'pillars';
    for (let i = -1; i <= 1; i += 2) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 5.5, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x281018, emissive: 0x8b1438, emissiveIntensity: 0.65, metalness: 0.7 })
      );
      pillar.position.set(i * 3.5, 2.75, 0);
      pillar.castShadow = true;
      group.add(pillar);
    }
  }
  group.position.set((Math.random() - 0.5) * 19, 0, -95);
  scene.add(group);
  obstacles.push(group);
}

function makeCore() {
  const core = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0x8ff7ff,
      emissive: 0x44dced,
      emissiveIntensity: 2.2,
      metalness: 0.35,
      roughness: 0.1
    })
  );
  core.add(gem);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.025, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x69eaff, transparent: true, opacity: 0.9 })
  );
  ring.rotation.x = Math.PI / 2;
  core.add(ring);
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0x38d9ff,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  core.add(aura);
  core.add(new THREE.PointLight(0x43e8ff, 3.5, 7, 2));
  core.position.set((Math.random() - 0.5) * 18, 1.5 + Math.random() * 3, -95);
  scene.add(core);
  cores.push(core);
}

const keys = {};
const isTouchDevice =
  navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
document.documentElement.classList.toggle('touch-device', isTouchDevice);

addEventListener('keydown', (event) => { keys[event.key.toLowerCase()] = true; });
addEventListener('keyup', (event) => { keys[event.key.toLowerCase()] = false; });

document.querySelectorAll('.mobile-pad button').forEach((button) => {
  const key = button.dataset.key;
  const press = (event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    keys[key] = true;
    button.classList.add('active');
  };
  const release = (event) => {
    event.preventDefault();
    keys[key] = false;
    button.classList.remove('active');
  };
  button.addEventListener('pointerdown', press);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('pointerleave', (event) => {
    if (event.buttons === 0) release(event);
  });
});

function startGame() {
  closeModals();
  running = true;
  document.querySelector('#flightSpeed').classList.add('active');
  distance = 0;
  coreCount = 0;
  speed = (19 + player.upgrades.engine * 1.5) * machineCatalog[activeMachine].speed;
  targetX = 0;
  targetY = 0;
  currentSector = 1;
  shieldCharges = machineCatalog[activeMachine].armor + player.upgrades.shield;
  document.querySelector('#shieldCount').textContent = shieldCharges;
  if (player.settings.sound && !audioContext) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (AudioContextConstructor) audioContext = new AudioContextConstructor();
  }
  spawnTimer = 0;
  coreTimer = 0;
  hitCooldown = 0;
  obstacles.forEach((item) => scene.remove(item));
  cores.forEach((item) => scene.remove(item));
  bursts.forEach((burst) => {
    scene.remove(burst.points);
    burst.points.geometry.dispose();
    burst.points.material.dispose();
  });
  obstacles.length = 0;
  cores.length = 0;
  bursts.length = 0;
  craft.position.set(0, 0.05, 5);
  document.querySelector('#startScreen').style.display = 'none';
  document.querySelector('#gameOver').hidden = true;
  document.querySelector('#mobileControls').classList.add('active');
  document.querySelector('#distance').textContent = '0000';
  document.querySelector('#cores').textContent = '0';
}

function endGame() {
  running = false;
  document.querySelector('#flightSpeed').classList.remove('active');
  document.querySelector('#mobileControls').classList.remove('active');
  document.querySelector('#finalDistance').textContent = `${Math.floor(distance)} M`;
  document.querySelector('#finalCores').textContent = coreCount;
  document.querySelector('#gameOver').hidden = false;
}

document.querySelector('#startButton').addEventListener('click', startGame);
document.querySelector('#restartButton').addEventListener('click', startGame);

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const isPlaying = running && !modalOpen;

  sky.rotation.y = Math.sin(elapsed * 0.06) * 0.012;
  sky.rotation.z = Math.sin(elapsed * 0.04) * 0.003;
  sky.position.x = craft.position.x * 0.012;
  mediumStars.material.opacity = 0.76 + Math.sin(elapsed * 1.15 + 0.8) * 0.06;
  brightStars.material.opacity = 0.82 + Math.sin(elapsed * 1.7) * 0.08;
  for (const propeller of propellers) {
    propeller.rotor.rotation.y =
      propeller.phase + propeller.direction * elapsed * (isPlaying ? 44 : 4);
  }
  grid.position.z += isPlaying ? speed * delta * 0.2 : delta * 1.2;
  if (grid.position.z > -108) grid.position.z = -115;
  floor.position.z += isPlaying ? speed * delta * 0.2 : delta * 1.2;
  if (floor.position.z > -108) floor.position.z = -115;
  for (const ring of tunnelRings) {
    ring.position.z += isPlaying ? speed * delta * 0.2 : delta * 1.2;
    if (ring.position.z > 14) ring.position.z -= 240;
  }

  for (let i = 0; i < engineParticleCount; i++) {
    const offset = i * 3;
    engineParticleLives[i] += delta * (isPlaying ? 1.35 : 0.55);
    if (engineParticleLives[i] >= 1) {
      engineParticleLives[i] = Math.random() * 0.35;
    }
    const life = engineParticleLives[i];
    const motor = motorOffsets[i % motorOffsets.length];
    enginePositions[offset] = craft.position.x + motor.x + Math.sin(i * 3.1 + elapsed * 8) * 0.09;
    enginePositions[offset + 1] = craft.position.y + 1.08 - life * 0.48 + Math.cos(i * 2.7 + elapsed * 6) * 0.06;
    enginePositions[offset + 2] = craft.position.z + motor.z + life * (isPlaying ? 2.4 : 0.8);
  }
  engineGeometry.attributes.position.needsUpdate = true;
  engineTrail.material.opacity = isPlaying ? 0.34 : 0.16;

  for (let i = bursts.length - 1; i >= 0; i--) {
    const burst = bursts[i];
    burst.age += delta;
    const positions = burst.points.geometry.attributes.position.array;
    for (let particle = 0; particle < burst.velocities.length; particle++) {
      const velocity = burst.velocities[particle];
      const offset = particle * 3;
      positions[offset] = velocity.x * burst.age;
      positions[offset + 1] = velocity.y * burst.age - 1.2 * burst.age * burst.age;
      positions[offset + 2] = velocity.z * burst.age;
    }
    burst.points.geometry.attributes.position.needsUpdate = true;
    burst.points.material.opacity = Math.max(0, 1 - burst.age / burst.lifetime);
    if (burst.age >= burst.lifetime) {
      scene.remove(burst.points);
      burst.points.geometry.dispose();
      burst.points.material.dispose();
      bursts.splice(i, 1);
    }
  }

  if (isPlaying) {
    const machine = machineCatalog[activeMachine];
    const handling = machine.handling * (1 + player.upgrades.handling * 0.12);
    const horizontalRate = (isTouchDevice ? 6.5 : 15) * handling;
    const verticalRate = (isTouchDevice ? 4 : 9) * handling;
    if (keys.a || keys.arrowleft) targetX -= horizontalRate * delta;
    if (keys.d || keys.arrowright) targetX += horizontalRate * delta;
    if (keys.w || keys.arrowup) targetY += verticalRate * delta;
    if (keys.s || keys.arrowdown) targetY -= verticalRate * delta;
    targetX = THREE.MathUtils.clamp(targetX, -10.5, 10.5);
    targetY = THREE.MathUtils.clamp(targetY, -0.2, 4.2);

    craft.position.x = THREE.MathUtils.damp(craft.position.x, targetX, 7 * handling, delta);
    craft.position.y = THREE.MathUtils.damp(
      craft.position.y,
      targetY + Math.sin(elapsed * 14) * 0.012,
      7 * handling,
      delta
    );
    craft.rotation.z = THREE.MathUtils.damp(craft.rotation.z, -(craft.position.x - targetX) * 0.035 - (targetX - craft.position.x) * 0.025, 8, delta);
    craft.rotation.x = THREE.MathUtils.damp(craft.rotation.x, (targetY - craft.position.y) * 0.035, 8, delta);

    speed = Math.min(42, (19 + distance * 0.012 + player.upgrades.engine * 1.5) * machine.speed);
    distance += speed * delta * 0.9;
    document.querySelector('#distance').textContent = String(Math.floor(distance)).padStart(4, '0');
    const speedKmh = Math.round(speed * 3.6);
    document.querySelector('#speed').textContent = speedKmh;
    document.querySelector('#flightSpeedValue').textContent = speedKmh;
    const speedPercent = THREE.MathUtils.clamp((speedKmh / 160) * 100, 0, 100);
    const speedMeter = document.querySelector('.speed-meter-track');
    speedMeter.setAttribute('aria-valuenow', String(speedKmh));
    document.querySelector('#speedMeterFill').style.height = `${speedPercent}%`;
    updateProgressHud();

    spawnTimer -= delta;
    coreTimer -= delta;
    hitCooldown -= delta;
    if (spawnTimer <= 0) {
      makeObstacle();
      spawnTimer = Math.max(0.62, 1.35 - distance * 0.0008);
    }
    if (coreTimer <= 0) {
      makeCore();
      coreTimer = 1.4 + Math.random() * 1.8;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const item = obstacles[i];
      item.position.z += speed * delta;
      item.rotation.y = Math.sin(elapsed * 2 + i) * 0.02;
      if (item.position.z > 12) {
        scene.remove(item);
        obstacles.splice(i, 1);
      } else {
        let collided = false;
        if (item.userData.kind === 'barrier') {
          collided =
            Math.abs(item.position.x - craft.position.x) < 2.8 &&
            craft.position.y < item.userData.height - 0.35;
        } else {
          const nearPillar = [-3.5, 3.5].some(
            (offset) => Math.abs(item.position.x + offset - craft.position.x) < 1.05
          );
          collided = nearPillar;
        }

        if (item.position.z > 2 && item.position.z < 7 &&
          collided && hitCooldown <= 0) {
          hitCooldown = 1;
          const flash = document.querySelector('#damageFlash');
          flash.classList.remove('active');
          void flash.offsetWidth;
          flash.classList.add('active');
          if (player.settings.vibration && navigator.vibrate) navigator.vibrate(140);
          if (shieldCharges > 0) {
            shieldCharges--;
            document.querySelector('#shieldCount').textContent = shieldCharges;
            scene.remove(item);
            obstacles.splice(i, 1);
            showNotice(`Impact absorbed. ${shieldCharges} shield charges remain.`);
            continue;
          }
          endGame();
        }
      }
    }

    for (let i = cores.length - 1; i >= 0; i--) {
      const core = cores[i];
      core.position.z += speed * delta;
      core.rotation.y += delta * 2.8;
      core.children[1].rotation.z += delta;
      if (core.position.z > 12) {
        scene.remove(core);
        cores.splice(i, 1);
      } else if (core.position.distanceTo(craft.position) < 2) {
        coreCount++;
        player.credits++;
        savePlayer();
        document.querySelector('#cores').textContent = coreCount;
        if (modalOpen) renderHangar();
        if (player.settings.sound && audioContext) {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(620, audioContext.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(980, audioContext.currentTime + 0.12);
          gain.gain.setValueAtTime(0.06, audioContext.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.14);
          oscillator.connect(gain);
          gain.connect(audioContext.destination);
          oscillator.start();
          oscillator.stop(audioContext.currentTime + 0.14);
        }
        createCoreBurst(core.position);
        scene.remove(core);
        cores.splice(i, 1);
      }
    }

  } else if (!running) {
    craft.position.y = 0.15 + Math.sin(elapsed * 1.5) * 0.12;
    craft.rotation.z = Math.sin(elapsed * 0.8) * 0.025;
  }

  const steeringLead = targetX - craft.position.x;
  const cameraSideOffset =
    craft.position.x * 0.68 + steeringLead * 0.18 + craft.rotation.z * 1.8;
  camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraSideOffset, 3.2, delta);
  camera.position.y = THREE.MathUtils.damp(
    camera.position.y,
    7.5 + craft.position.y * 0.48 + craft.rotation.x * 1.2 + Math.sin(elapsed * 0.7) * 0.16,
    3.5,
    delta
  );
  const portraitZoom = 1 - Math.min(innerWidth / innerHeight, 1);
  const followDistance = 13.5 + portraitZoom * 5;
  camera.position.z = THREE.MathUtils.damp(
    camera.position.z,
    craft.position.z + followDistance,
    4,
    delta
  );
  camera.lookAt(
    craft.position.x * 0.52 + steeringLead * 0.12,
    craft.position.y + 0.85,
    craft.position.z - 23
  );
  camera.rotation.z = THREE.MathUtils.damp(camera.rotation.z, -craft.rotation.z * 0.24, 3, delta);
  renderer.render(scene, camera);
}

animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
