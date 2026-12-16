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

// Star field
const starPositions = [];
for (let i = 0; i < 900; i++) {
  const radius = 40 + Math.random() * 110;
  const angle = Math.random() * Math.PI * 2;
  starPositions.push(Math.cos(angle) * radius, 8 + Math.random() * 55, -Math.random() * 180);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0xaeeeff, size: 0.09, transparent: true, opacity: 0.75
}));
scene.add(stars);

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

// Hover craft
const craft = new THREE.Group();
const skinPalette = {
  ice: { body: 0x315563, trim: 0x82ecff, glow: 0x19cfff, emissive: 0x0a2531 },
  solar: { body: 0x57412a, trim: 0xffd277, glow: 0xff8a30, emissive: 0x38220b },
  nova: { body: 0x443453, trim: 0xffa1ef, glow: 0xe84aff, emissive: 0x2d0c3b }
};
let activeSkin = 'ice';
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
const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.38, 4), hullMaterial);
hull.position.y = 0.8;
hull.castShadow = true;
craft.add(hull);

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.82, 2, 6), hullMaterial);
nose.rotation.x = -Math.PI / 2;
nose.position.set(0, 0.8, -2.35);
nose.castShadow = true;
craft.add(nose);

const canopy = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.62, 1.4, 5, 10),
  new THREE.MeshPhysicalMaterial({
    color: 0x64eaff,
    emissive: 0x16879a,
    emissiveIntensity: 1.15,
    metalness: 0.42,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  })
);
canopy.scale.set(0.9, 0.55, 1);
canopy.rotation.x = Math.PI / 2;
canopy.position.set(0, 1.22, -0.3);
craft.add(canopy);

for (const side of [-1, 1]) {
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.12, 1.7),
    new THREE.MeshStandardMaterial({
      color: 0x24414d,
      emissive: 0x061a23,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.28
    })
  );
  wing.position.set(side * 1.7, 0.72, 0.25);
  wing.rotation.z = side * -0.08;
  wing.castShadow = true;
  craft.add(wing);

  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.035, 0.07), trimMaterial);
  wingStripe.position.set(side * 1.75, 0.81, -0.05);
  wingStripe.rotation.z = side * -0.08;
  craft.add(wingStripe);

  const engine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.48, 1.3, 12),
    new THREE.MeshStandardMaterial({ color: 0x09151b, metalness: 0.9, roughness: 0.18 })
  );
  engine.rotation.x = Math.PI / 2;
  engine.position.set(side * 1.7, 0.78, 1.15);
  engine.castShadow = true;
  craft.add(engine);

  const engineNozzle = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.08, 10, 20), trimMaterial);
  engineNozzle.position.set(side * 1.7, 0.78, 1.82);
  craft.add(engineNozzle);

  const engineGlow = new THREE.PointLight(skinPalette.ice.glow, 6, 9);
  engineGlow.castShadow = false;
  engineGlow.position.set(side * 1.7, 0.78, 2.3);
  craft.add(engineGlow);
}

craft.position.set(0, 0.05, 5);
scene.add(craft);

const skinButtons = document.querySelectorAll('.skin-option');
function setSkin(skinName) {
  const palette = skinPalette[skinName];
  if (!palette) return;
  activeSkin = skinName;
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
}
skinButtons.forEach((button) => {
  button.addEventListener('click', () => setSkin(button.dataset.skin));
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
    size: 0.15,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  })
);
scene.add(engineTrail);
const engineParticleLives = Array.from({ length: engineParticleCount }, () => Math.random());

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
  running = true;
  distance = 0;
  coreCount = 0;
  speed = 19;
  targetX = 0;
  targetY = 0;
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

  stars.rotation.z = elapsed * 0.002;
  grid.position.z += running ? speed * delta * 0.2 : delta * 1.2;
  if (grid.position.z > -108) grid.position.z = -115;
  floor.position.z += running ? speed * delta * 0.2 : delta * 1.2;
  if (floor.position.z > -108) floor.position.z = -115;
  for (const ring of tunnelRings) {
    ring.position.z += running ? speed * delta * 0.2 : delta * 1.2;
    if (ring.position.z > 14) ring.position.z -= 240;
  }

  for (let i = 0; i < engineParticleCount; i++) {
    const offset = i * 3;
    engineParticleLives[i] += delta * (running ? 1.35 : 0.55);
    if (engineParticleLives[i] >= 1) {
      engineParticleLives[i] = Math.random() * 0.35;
    }
    const life = engineParticleLives[i];
    const engineSide = i % 2 === 0 ? -1 : 1;
    enginePositions[offset] = craft.position.x + engineSide * 1.7 + Math.sin(i * 3.1 + elapsed * 8) * 0.12;
    enginePositions[offset + 1] = craft.position.y + 0.78 + Math.cos(i * 2.7 + elapsed * 6) * 0.1;
    enginePositions[offset + 2] = craft.position.z + 1.9 + life * (running ? 5.5 : 2);
  }
  engineGeometry.attributes.position.needsUpdate = true;
  engineTrail.material.opacity = running ? 0.82 : 0.44;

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

  if (running) {
    const horizontalRate = isTouchDevice ? 6.5 : 15;
    const verticalRate = isTouchDevice ? 4 : 9;
    if (keys.a || keys.arrowleft) targetX -= horizontalRate * delta;
    if (keys.d || keys.arrowright) targetX += horizontalRate * delta;
    if (keys.w || keys.arrowup) targetY += verticalRate * delta;
    if (keys.s || keys.arrowdown) targetY -= verticalRate * delta;
    targetX = THREE.MathUtils.clamp(targetX, -10.5, 10.5);
    targetY = THREE.MathUtils.clamp(targetY, -0.2, 4.2);

    craft.position.x = THREE.MathUtils.damp(craft.position.x, targetX, 7, delta);
    craft.position.y = THREE.MathUtils.damp(craft.position.y, targetY, 7, delta);
    craft.rotation.z = THREE.MathUtils.damp(craft.rotation.z, -(craft.position.x - targetX) * 0.035 - (targetX - craft.position.x) * 0.025, 8, delta);
    craft.rotation.x = THREE.MathUtils.damp(craft.rotation.x, (targetY - craft.position.y) * 0.035, 8, delta);

    speed = Math.min(36, 19 + distance * 0.012);
    distance += speed * delta * 0.9;
    document.querySelector('#distance').textContent = String(Math.floor(distance)).padStart(4, '0');
    document.querySelector('#speed').textContent = Math.round(speed * 10);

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
        document.querySelector('#cores').textContent = coreCount;
        createCoreBurst(core.position);
        scene.remove(core);
        cores.splice(i, 1);
      }
    }

  } else {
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
