import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06101a);
scene.fog = new THREE.FogExp2(0x06101a, 0.013);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 300);
camera.position.set(0, 6.5, 13);
camera.lookAt(0, -1.5, -20);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.45;

scene.add(new THREE.HemisphereLight(0xaddfff, 0x101a24, 2.4));
const keyLight = new THREE.DirectionalLight(0xc6efff, 4);
keyLight.position.set(-5, 12, 8);
scene.add(keyLight);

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
  new THREE.PlaneGeometry(70, 300, 35, 150),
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
world.add(floor);

// Grid overlay
const grid = new THREE.GridHelper(300, 60, 0x1ebbd4, 0x12394a);
grid.position.z = -115;
grid.position.y = 0.025;
grid.material.transparent = true;
grid.material.opacity = 0.52;
world.add(grid);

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
const hull = new THREE.Mesh(
  new THREE.BoxGeometry(2.2, 0.38, 4),
  new THREE.MeshStandardMaterial({
    color: 0x294552,
    emissive: 0x0a202b,
    emissiveIntensity: 0.7,
    metalness: 0.72,
    roughness: 0.25
  })
);
hull.position.y = 0.8;
craft.add(hull);

const canopy = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.62, 1.4, 5, 10),
  new THREE.MeshStandardMaterial({ color: 0x1b8b9e, emissive: 0x16879a, emissiveIntensity: 1.1, metalness: 0.55, roughness: 0.12 })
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
  craft.add(wing);

  const engine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.48, 1.3, 12),
    new THREE.MeshStandardMaterial({ color: 0x09151b, metalness: 0.9, roughness: 0.18 })
  );
  engine.rotation.x = Math.PI / 2;
  engine.position.set(side * 1.7, 0.78, 1.15);
  craft.add(engine);

  const engineGlow = new THREE.PointLight(0x51dcff, 2.5, 7);
  engineGlow.position.set(side * 1.7, 0.78, 2.3);
  craft.add(engineGlow);
}

craft.position.set(0, 0.05, 5);
scene.add(craft);

const obstacles = [];
const cores = [];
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
    body.position.y = 1.15;
    group.add(body);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.08, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xff3a70 })
    );
    stripe.position.y = 1.15;
    group.add(stripe);
  } else {
    group.userData.height = 5.5;
    group.userData.kind = 'pillars';
    for (let i = -1; i <= 1; i += 2) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 5.5, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x281018, emissive: 0x8b1438, emissiveIntensity: 0.65, metalness: 0.7 })
      );
      pillar.position.set(i * 3.5, 2.75, 0);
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
    new THREE.MeshBasicMaterial({ color: 0x69eaff })
  );
  ring.rotation.x = Math.PI / 2;
  core.add(ring);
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
  obstacles.length = 0;
  cores.length = 0;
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

  if (running) {
    const horizontalRate = isTouchDevice ? 7.5 : 15;
    const verticalRate = isTouchDevice ? 4.5 : 9;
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
        scene.remove(core);
        cores.splice(i, 1);
      }
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, craft.position.x * 0.12, 4, delta);
    camera.lookAt(craft.position.x * 0.12, -1.5, -20);
  } else {
    craft.position.y = 0.15 + Math.sin(elapsed * 1.5) * 0.12;
    craft.rotation.z = Math.sin(elapsed * 0.8) * 0.025;
  }

  renderer.render(scene, camera);
}

animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
