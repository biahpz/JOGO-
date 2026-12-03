
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ==========================================
// INTERFACE
// ==========================================

const $ = selector => document.querySelector(selector);

const menu = $("#menu");
const gameScreen = $("#gameScreen");
const pauseScreen = $("#pauseScreen");
const endScreen = $("#endScreen");
const introText = $("#introText");
const hint = $("#hint");

let selectedCharacter = "Bill";
let gameState = "menu";
let player = null;
let enemy = null;
let keys = [];
let keysFound = 0;
let introTimer = 0;
let elapsed = 0;

const held = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  run: false
};

const characterColors = {
  Bill: 0x344b79,
  Beverly: 0x9c3f32,
  Ben: 0x927044,
  Richie: 0x47715a,
  Eddie: 0xb5a36d,
  Mike: 0x553d32,
  Stanley: 0x8c8c9b
};

// ==========================================
// CENA E CÂMERA
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b13);
scene.fog = new THREE.FogExp2(0x080b13, 0.018);

const camera = new THREE.PerspectiveCamera(
  68,
  window.innerWidth / window.innerHeight,
  0.1,
  180
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;

gameScreen.prepend(renderer.domElement);

// ==========================================
// ILUMINAÇÃO
// ==========================================

scene.add(
  new THREE.HemisphereLight(0x65718a, 0x17100c, 0.45)
);

const moon = new THREE.DirectionalLight(0x8298c9, 0.75);
moon.position.set(-8, 15, 7);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
scene.add(moon);

const roomLight = new THREE.PointLight(0xffc58a, 1.6, 12);
roomLight.position.set(-3, 3, 2);
scene.add(roomLight);

const hallLight = new THREE.PointLight(0x9ba6cf, 0.75, 15);
hallLight.position.set(0, 3, -17);
scene.add(hallLight);

const farLight = new THREE.PointLight(0x9b1c29, 0.5, 12);
farLight.position.set(0, 2.5, -31);
scene.add(farLight);

// ==========================================
// MATERIAIS
// ==========================================

function material(color, roughness = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    ...extra
  });
}

const wood = material(0x49352b);
const darkWood = material(0x241a18);
const wall = material(0x55504b);
const floorMat = material(0x3b302b);
const carpetMat = material(0x3d2025);
const fabric = material(0x6d7582);
const blanketMat = material(0x313e53);
const pillowMat = material(0xc3b9a7);
const skinMat = material(0xc18e70);
const hairMat = material(0x2c211d);
const blackMat = material(0x09090c);
const glassMat = material(0x182a46, 0.2, {
  emissive: 0x101c38,
  emissiveIntensity: 0.5
});
const goldMat = material(0xd7a844, 0.35, {
  metalness: 0.65,
  emissive: 0x593700,
  emissiveIntensity: 0.4
});

// ==========================================
// FERRAMENTAS 3D
// ==========================================

function addBox(w, h, d, mat, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mat
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSphere(radius, mat, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16),
    mat
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// ==========================================
// CHÃO E QUARTO
// ==========================================

addBox(20, 0.35, 19, floorMat, 0, -0.2, 0);

// Tapete
addBox(8, 0.06, 6, carpetMat, -2, 0.02, 1);

// Paredes laterais
addBox(0.35, 7, 19, wall, -10, 3.5, 0);
addBox(0.35, 7, 19, wall, 10, 3.5, 0);

// Parede do fundo
addBox(20, 7, 0.35, wall, 0, 3.5, 9.5);

// Parede da frente com abertura para o corredor
addBox(8.5, 7, 0.35, wall, -5.75, 3.5, -9.5);
addBox(8.5, 7, 0.35, wall, 5.75, 3.5, -9.5);
addBox(3, 1.2, 0.35, wall, 0, 6.4, -9.5);

// Teto
addBox(20, 0.3, 19, darkWood, 0, 7, 0);

// ==========================================
// JANELA
// ==========================================

addBox(4.2, 3.2, 0.18, darkWood, -5.2, 4.1, 9.25);
addBox(3.7, 2.7, 0.1, glassMat, -5.2, 4.1, 9.12);

addBox(0.12, 2.8, 0.12, darkWood, -5.2, 4.1, 9.02);
addBox(3.8, 0.12, 0.12, darkWood, -5.2, 4.1, 9.02);

const moonWindowLight = new THREE.PointLight(0x7e9acb, 1.4, 9);
moonWindowLight.position.set(-5.2, 4, 7.5);
scene.add(moonWindowLight);

// Cortinas
const curtainMat = material(0x29242c);
addBox(0.45, 4.2, 0.25, curtainMat, -7.45, 3.8, 9);
addBox(0.45, 4.2, 0.25, curtainMat, -2.95, 3.8, 9);

// ==========================================
// CAMA
// ==========================================

const bedX = -3;
const bedZ = 2.4;

addBox(5.2, 0.45, 7.2, darkWood, bedX, 0.55, bedZ);
addBox(5.4, 1.7, 0.35, wood, bedX, 1.1, bedZ + 3.5);

// Pés da cama
for (const x of [-5, -1]) {
  for (const z of [-0.7, 5.5]) {
    addBox(0.3, 0.7, 0.3, darkWood, x, 0.25, z);
  }
}

// Colchão
addBox(4.8, 0.65, 6.7, fabric, bedX, 1.05, bedZ);

// Travesseiro
addBox(2.2, 0.32, 1.2, pillowMat, bedX, 1.55, bedZ + 2.3);

// Cobertor
addBox(4.7, 0.38, 4.1, blanketMat, bedX, 1.5, bedZ - 0.5);

// Dobra do cobertor
addBox(4.7, 0.15, 0.35, fabric, bedX, 1.7, bedZ + 1.4);

// ==========================================
// CRIADO-MUDO E LUMINÁRIA
// ==========================================

addBox(1.7, 1.5, 1.5, wood, -6.7, 0.8, 2.4);
addBox(1.8, 0.12, 1.6, darkWood, -6.7, 1.6, 2.4);

// Gavetas
addBox(1.3, 0.35, 0.08, darkWood, -6.7, 1.15, 1.63);
addBox(1.3, 0.35, 0.08, darkWood, -6.7, 0.65, 1.63);

// Abajur
addBox(0.18, 1, 0.18, darkWood, -6.7, 2.1, 2.4);
addSphere(0.55, material(0x9d754a, 0.7, {
  emissive: 0x6d3510,
  emissiveIntensity: 0.6
}), -6.7, 2.8, 2.4);

// ==========================================
// PORTA DO QUARTO E CORREDOR
// ==========================================

addBox(3.2, 4.8, 0.18, darkWood, 0, 2.4, -9.35);
addBox(0.18, 0.18, 0.12, goldMat, 1.15, 2.2, -9.2);

// Corredor
addBox(0.35, 6, 27, wall, -10, 3, -23);
addBox(0.35, 6, 27, wall, 10, 3, -23);
addBox(20, 0.3, 27, darkWood, 0, 6.8, -23);
addBox(20, 0.3, 27, floorMat, 0, -0.15, -23);

// Tapetes no corredor
addBox(5, 0.05, 5, carpetMat, 0, 0.02, -16);
addBox(5, 0.05, 5, carpetMat, 0, 0.02, -25);

// Portas laterais
addBox(0.18, 4.4, 2.5, darkWood, -9.7, 2.2, -18);
addBox(0.18, 4.4, 2.5, darkWood, 9.7, 2.2, -27);

// Luzes do corredor
for (const z of [-13, -21, -29]) {
  const light = new THREE.PointLight(0x9299b9, 0.55, 9);
  light.position.set(0, 5.3, z);
  scene.add(light);
}

// ==========================================
// OBJETOS PARA DAR VIDA AO QUARTO
// ==========================================

// Quadro na parede
addBox(2.1, 1.5, 0.12, darkWood, 3.5, 4.5, 9.25);
addBox(1.8, 1.2, 0.05, material(0x292b36), 3.5, 4.5, 9.15);

// Guarda-roupa
addBox(3.2, 5.5, 1.5, darkWood, 7.5, 2.75, 6.5);
addBox(0.12, 5, 0.12, wood, 7.5, 2.75, 5.72);
addSphere(0.08, goldMat, 6.9, 2.7, 5.65);
addSphere(0.08, goldMat, 8.1, 2.7, 5.65);

// Cadeira
addBox(1.3, 0.2, 1.3, wood, 5.7, 1, 1);
addBox(1.3, 1.8, 0.2, wood, 5.7, 1.8, 1.6);
for (const x of [5.2, 6.2]) {
  for (const z of [0.5, 1.5]) {
    addBox(0.15, 1, 0.15, darkWood, x, 0.5, z);
  }
}

// ==========================================
// PERSONAGEM
// ==========================================

function createPlayer(color) {
  const group = new THREE.Group();

  const shirt = material(color);
  const pants = material(0x25242b);
  const shoes = material(0x111114);

  // Corpo
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 0.7, 5, 12),
    shirt
  );
  torso.position.y = 1.35;
  torso.castShadow = true;
  group.add(torso);

  // Cabeça
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 20),
    skinMat
  );
  head.position.y = 2.15;
  head.castShadow = true;
  group.add(head);

  // Cabelo
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hair.position.y = 2.25;
  group.add(hair);

  // Olhos
  const eyeMat = material(0x201716);

  for (const x of [-0.12, 0.12]) {
    addSphere(0.035, eyeMat, x, 2.16, -0.29, group);
  }

  // Braços
  const arms = [];

  for (const x of [-0.55, 0.55]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.65, 0);

    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.55, 4, 8),
      shirt
    );
    arm.position.y = -0.38;
    arm.castShadow = true;
    pivot.add(arm);

    group.add(pivot);
    arms.push(pivot);
  }

  // Pernas
  const legs = [];

  for (const x of [-0.2, 0.2]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.85, 0);

    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 0.48, 4, 8),
      pants
    );
    leg.position.y = -0.35;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.14, 0.4),
      shoes
    );
    shoe.position.set(0, -0.68, -0.08);
    pivot.add(shoe);

    group.add(pivot);
    legs.push(pivot);
  }

  group.userData.arms = arms;
  group.userData.legs = legs;

  scene.add(group);
  return group;
}

// ==========================================
// PALHAÇO
// ==========================================

function createClown() {
  const clown = new THREE.Group();

  const white = material(0xe3d9ce);
  const red = material(0x981b27);
  const dark = material(0x170e12);

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.52, 1, 5, 12),
    white
  );
  body.position.y = 1.25;
  clown.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.43, 24, 20),
    white
  );
  head.position.y = 2.35;
  clown.add(head);

  for (const side of [-1, 1]) {
    addSphere(0.23, red, side * 0.4, 2.42, 0, clown);
  }

  for (const x of [-0.15, 0.15]) {
    addSphere(0.065, dark, x, 2.42, -0.38, clown);
  }

  addSphere(0.13, red, 0, 2.24, -0.42, clown);

  const smile = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.055, 0.04),
    red
  );
  smile.position.set(0, 2.03, -0.39);
  clown.add(smile);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.12, 8, 20),
    red
  );
  collar.position.y = 1.95;
  clown.add(collar);

  for (const x of [-0.55, 0.55]) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.65, 4, 8),
      white
    );
    arm.position.set(x, 1.3, 0);
    clown.add(arm);
  }

  clown.position.set(0, 0, -30);
  scene.add(clown);

  return clown;
}

// ==========================================
// CHAVES
// ==========================================

function createKey(x, z) {
  const group = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.07, 10, 20),
    goldMat
  );
  ring.position.y = 1.15;
  group.add(ring);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.7, 10),
    goldMat
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0.4, 1.15, 0);
  group.add(shaft);

  const tooth = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.2, 0.1),
    goldMat
  );
  tooth.position.set(0.62, 1.05, 0);
  group.add(tooth);

  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

// ==========================================
// COLISÕES BÁSICAS
// ==========================================

function blocked(x, z) {
  if (x < -9 || x > 9 || z > 8.7 || z < -39) {
    return true;
  }

  // Parede entre quarto e corredor: abertura no meio
  if (z > -10 && z < -8.8 && Math.abs(x) > 4.2) {
    return true;
  }

  return false;
}

// ==========================================
// CONTROLES DE TECLADO E CELULAR
// ==========================================

window.addEventListener("keydown", event => {
  if (event.code === "KeyW" || event.code === "ArrowUp") held.forward = true;
  if (event.code === "KeyS" || event.code === "ArrowDown") held.backward = true;
  if (event.code === "KeyA" || event.code === "ArrowLeft") held.left = true;
  if (event.code === "KeyD" || event.code === "ArrowRight") held.right = true;
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") held.run = true;
});

window.addEventListener("keyup", event => {
  if (event.code === "KeyW" || event.code === "ArrowUp") held.forward = false;
  if (event.code === "KeyS" || event.code === "ArrowDown") held.backward = false;
  if (event.code === "KeyA" || event.code === "ArrowLeft") held.left = false;
  if (event.code === "KeyD" || event.code === "ArrowRight") held.right = false;
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") held.run = false;
});

function clearControls() {
  Object.keys(held).forEach(key => held[key] = false);
}

document.querySelectorAll("[data-move]").forEach(button => {
  const direction = button.dataset.move;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    held[direction] = true;
    button.setPointerCapture(event.pointerId);
  });

  const release = () => held[direction] = false;
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

const runButton = $("#runButton");

runButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  held.run = true;
});

runButton.addEventListener("pointerup", () => held.run = false);
runButton.addEventListener("pointercancel", () => held.run = false);
runButton.addEventListener("lostpointercapture", () => held.run = false);

window.addEventListener("blur", clearControls);

// ==========================================
// BOTÕES DO JOGO
// ==========================================

window.addEventListener("game-action", event => {
  const action = event.detail;

  if (action === "start" || action === "restart") {
    selectedCharacter = window.selectedCharacter || selectedCharacter;
    startGame();
  }

  if (action === "pause") pauseGame();
  if (action === "resume") resumeGame();
  if (action === "menu") goToMenu();
});

// ==========================================
// INICIAR E ANIMAR O DESPERTAR
// ==========================================

function startGame() {
  if (player) scene.remove(player);
  if (enemy) scene.remove(enemy);

  keys.forEach(key => {
    if (key) scene.remove(key);
  });

  keys = [];
  keysFound = 0;
  elapsed = 0;
  introTimer = 0;

  player = createPlayer(characterColors[selectedCharacter]);
  enemy = createClown();

  // Começa deitado na cama
  player.position.set(-3, 0.75, 2.4);
  player.rotation.x = Math.PI / 2;
  player.rotation.y = Math.PI / 2;

  // Inimigo começa longe, no corredor
  enemy.position.set(0, 0, -31);

  keys.push(createKey(-7, -16));
  keys.push(createKey(7, -23));
  keys.push(createKey(0, -34));

  $("#keyCounter").textContent = "CHAVES: 0/3";
  $("#gameMessage").textContent = "Você está acordando...";

  menu.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");

  introText.classList.remove("hidden");
  hint.classList.add("hidden");

  gameState = "intro";
  clearControls();

  camera.position.set(-3, 2.2, 5.2);
  camera.lookAt(-3, 1.2, 2.4);

  roomLight.intensity = 1.6;
  clock.getDelta();
}

// ==========================================
// PAUSAR, CONTINUAR E MENU
// ==========================================

function pauseGame() {
  if (gameState !== "playing" && gameState !== "intro") return;

  gameState = "paused";
  pauseScreen.classList.remove("hidden");
  clearControls();
}

function resumeGame() {
  if (gameState !== "paused") return;

  gameState = introTimer < 5 ? "intro" : "playing";
  pauseScreen.classList.add("hidden");
  clock.getDelta();
}

function goToMenu() {
  gameState = "menu";
  clearControls();

  gameScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  menu.classList.remove("hidden");
}

// ==========================================
// FIM DE JOGO
// ==========================================

function finishGame(won) {
  if (gameState === "won" || gameState === "lost") return;

  gameState = won ? "won" : "lost";
  clearControls();

  $("#endTitle").textContent = won
    ? "VOCÊ ESCAPOU"
    : "ELE ENCONTROU VOCÊ";

  $("#endText").textContent = won
    ? "Você encontrou as três chaves e conseguiu escapar."
    : "O palhaço encontrou você no escuro. Tente novamente.";

  endScreen.classList.remove("hidden");
}

// ==========================================
// ANIMAÇÃO DO PERSONAGEM
// ==========================================

function animateCharacter(moving, running, time) {
  if (!player) return;

  const amount = moving ? (running ? 0.9 : 0.5) : 0;

  player.userData.legs.forEach((leg, index) => {
    leg.rotation.x = Math.sin(time * 9 + index * Math.PI) * amount;
  });

  player.userData.arms.forEach((arm, index) => {
    arm.rotation.x = Math.sin(time * 9 + index * Math.PI + Math.PI) * amount;
  });
}

// ==========================================
// MOVIMENTO
// ==========================================

function updatePlayer(delta) {
  let dx = 0;
  let dz = 0;

  if (held.forward) dz -= 1;
  if (held.backward) dz += 1;
  if (held.left) dx -= 1;
  if (held.right) dx += 1;

  const length = Math.hypot(dx, dz);
  const moving = length > 0;

  if (moving) {
    dx /= length;
    dz /= length;

    const speed = held.run ? 6.5 : 3.5;

    const nextX = player.position.x + dx * speed * delta;
    const nextZ = player.position.z + dz * speed * delta;

    if (!blocked(nextX, player.position.z)) {
      player.position.x = nextX;
    }

    if (!blocked(player.position.x, nextZ)) {
      player.position.z = nextZ;
    }

    player.rotation.y = Math.atan2(dx, -dz);
  }

  animateCharacter(moving, held.run, elapsed);
}

// ==========================================
// CÂMERA EM TERCEIRA PESSOA
// ==========================================

function updateCamera(delta) {
  if (!player) return;

  const behind = new THREE.Vector3(
    Math.sin(player.rotation.y) * 5,
    3.1,
    Math.cos(player.rotation.y) * 5
  );

  const target = new THREE.Vector3(
    player.position.x + behind.x,
    player.position.y + behind.y,
    player.position.z + behind.z
  );

  camera.position.lerp(target, Math.min(1, delta * 4));

  camera.lookAt(
    player.position.x,
    player.position.y + 1.3,
    player.position.z
  );
}

// ==========================================
// CHAVES E OBJETIVO
// ==========================================

function updateKeys(delta) {
  keys.forEach((key, index) => {
    if (!key) return;

    key.rotation.y += delta * 1.8;
    key.position.y = 0.12 + Math.sin(elapsed * 2 + index) * 0.12;

    if (player.position.distanceTo(key.position) < 1.6) {
      scene.remove(key);
      keys[index] = null;
      keysFound++;

      $("#keyCounter").textContent = `CHAVES: ${keysFound}/3`;

      $("#gameMessage").textContent = keysFound === 3
        ? "Volte para a saída!"
        : "Você encontrou uma chave!";
    }
  });

  // A saída fica no final do corredor
  if (player.position.z < -37 && keysFound === 3) {
    finishGame(true);
  } else if (player.position.z < -37) {
    $("#gameMessage").textContent = "Você ainda precisa das três chaves!";
    player.position.z = -36.8;
  }
}

// ==========================================
// PERSEGUIÇÃO
// ==========================================

function updateEnemy(delta) {
  if (!enemy || !player) return;

  // O palhaço só começa a perseguir quando a criança sai do quarto
  if (player.position.z > -10) return;

  const direction = new THREE.Vector3(
    player.position.x - enemy.position.x,
    0,
    player.position.z - enemy.position.z
  );

  const distance = direction.length();

  if (distance > 0.01) {
    direction.normalize();

    const speed = held.run ? 2.6 : 2.0;

    enemy.position.addScaledVector(direction, speed * delta);
    enemy.rotation.y = Math.atan2(direction.x, -direction.z);
  }

  if (distance < 1.5) {
    finishGame(false);
  }
}

// ==========================================
// INTRODUÇÃO: LEVANTAR DA CAMA
// ==========================================

function updateIntro(delta) {
  introTimer += delta;

  const progress = Math.min(introTimer / 5, 1);
  const smooth = progress * progress * (3 - 2 * progress);

  // O corpo sai da posição deitado e fica em pé
  player.rotation.x = (Math.PI / 2) * (1 - smooth);
  player.position.y = 0.75 * (1 - smooth);

  // Câmera se afasta até a visão de jogo
  const startCamera = new THREE.Vector3(-3, 2.2, 5.2);
  const endCamera = new THREE.Vector3(-3, 3.2, 7.5);

  camera.position.lerpVectors(startCamera, endCamera, smooth);

  camera.lookAt(
    player.position.x,
    1.2,
    player.position.z
  );

  if (introTimer > 1.2) {
    $("#gameMessage").textContent = "Algo fez barulho no corredor...";
  }

  if (introTimer > 3) {
    roomLight.intensity = 1.1 + Math.sin(elapsed * 9) * 0.25;
  }

  if (introTimer >= 5) {
    gameState = "playing";
    introText.classList.add("hidden");
    hint.classList.remove("hidden");
    $("#gameMessage").textContent = "Explore a casa e encontre as chaves.";
  }
}

// ==========================================
// ANIMAÇÃO PRINCIPAL
// ==========================================

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;

  // Pequena oscilação da luz para criar tensão
  roomLight.intensity = Math.max(
    0.65,
    1.2 + Math.sin(elapsed * 5) * 0.08
  );

  if (gameState === "intro") {
    updateIntro(delta);
  }

  if (gameState === "playing") {
    updatePlayer(delta);
    updateCamera(delta);
    updateKeys(delta);
    updateEnemy(delta);
  }

  renderer.render(scene, camera);
}

animate();

// ==========================================
// AJUSTAR TELA
// ==========================================

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});
