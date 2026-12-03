
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// =====================================
// ELEMENTOS E ESTADO DO JOGO
// =====================================

const menu = document.querySelector("#menu");
const gameScreen = document.querySelector("#gameScreen");
const pauseScreen = document.querySelector("#pauseScreen");
const endScreen = document.querySelector("#endScreen");

const selectedName = document.querySelector("#selectedName");
const keyCounter = document.querySelector("#keyCounter");
const gameMessage = document.querySelector("#gameMessage");
const endTitle = document.querySelector("#endTitle");
const endText = document.querySelector("#endText");

let selectedCharacter = "Bill";
let gameState = "menu";
let keysFound = 0;

let player = null;
let enemy = null;
let keys = [];

const clock = new THREE.Clock();

const characterColors = {
  Bill: 0x344b79,
  Beverly: 0x9c3f32,
  Ben: 0x927044,
  Richie: 0x47715a,
  Eddie: 0xb5a36d,
  Mike: 0x553d32,
  Stanley: 0x8c8c9b
};

// =====================================
// CENA 3D
// =====================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d17);
scene.fog = new THREE.FogExp2(0x090d17, 0.009);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

gameScreen.prepend(renderer.domElement);

// =====================================
// ILUMINAÇÃO
// =====================================

scene.add(
  new THREE.HemisphereLight(0x9baacb, 0x252018, 1.5)
);

const moonLight = new THREE.DirectionalLight(0xc1d1ff, 2);

moonLight.position.set(-15, 30, 10);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);

scene.add(moonLight);

// =====================================
// MATERIAIS
// =====================================

const materials = {
  grass: new THREE.MeshStandardMaterial({ color: 0x17271d }),
  road: new THREE.MeshStandardMaterial({ color: 0x24252a }),
  wood: new THREE.MeshStandardMaterial({ color: 0x38271f }),
  wall: new THREE.MeshStandardMaterial({ color: 0x49413b }),
  roof: new THREE.MeshStandardMaterial({ color: 0x211b20 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xd4a27e }),
  black: new THREE.MeshStandardMaterial({ color: 0x090909 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe8e1d5 }),
  red: new THREE.MeshStandardMaterial({ color: 0xa51e28 }),
  yellow: new THREE.MeshStandardMaterial({
    color: 0xffc928,
    emissive: 0x775000
  })
};

// =====================================
// OBJETOS 3D
// =====================================

function box(width, height, depth, material, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  scene.add(mesh);
  return mesh;
}

function sphere(radius, material, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;

  scene.add(mesh);
  return mesh;
}

// =====================================
// CHÃO E ESTRADA
// =====================================

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  materials.grass
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

box(9, 0.08, 100, materials.road, 0, 0.03, 0);

// =====================================
// CASA
// =====================================

function createHouse() {
  box(18, 9, 13, materials.wall, 0, 4.5, -31);

  box(20, 1, 15, materials.roof, 0, 9.2, -31);

  // Porta
  box(3, 4.8, 0.4, materials.wood, 0, 2.4, -24.3);

  // Maçaneta
  sphere(0.13, materials.yellow, 1, 2.3, -24.05);

  // Janelas
  for (const x of [-6, 6]) {
    box(2.4, 2.4, 0.2, materials.black, x, 5.5, -24.35);
    box(0.12, 2.4, 0.1, materials.white, x, 5.5, -24.2);
    box(2.4, 0.12, 0.1, materials.white, x, 5.5, -24.2);
  }
}

createHouse();

// =====================================
// ÁRVORES
// =====================================

function createTree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.35 * scale,
      0.55 * scale,
      4 * scale,
      8
    ),
    materials.wood
  );

  trunk.position.set(x, 2 * scale, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(2.5 * scale, 6 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x10251a })
  );

  leaves.position.set(x, 6 * scale, z);
  leaves.castShadow = true;
  scene.add(leaves);
}

for (let i = 0; i < 38; i++) {
  const x = (Math.random() - 0.5) * 85;
  const z = (Math.random() - 0.5) * 85;

  if (Math.abs(x) > 7) {
    createTree(x, z, 0.8 + Math.random() * 0.7);
  }
}

// =====================================
// POSTES DE LUZ
// =====================================

function createLamp(x, z) {
  box(0.18, 6, 0.18, materials.black, x, 3, z);

  sphere(0.35, materials.yellow, x, 6.1, z);

  const light = new THREE.PointLight(0xffc76a, 2, 13);
  light.position.set(x, 6, z);

  scene.add(light);
}

createLamp(-5, 10);
createLamp(5, -8);
createLamp(-5, -22);

// =====================================
// PERSONAGENS
// =====================================

function createCharacter(color) {
  const group = new THREE.Group();

  const shirt = new THREE.MeshStandardMaterial({ color });
  const pants = new THREE.MeshStandardMaterial({ color: 0x24242b });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.48, 0.9, 5, 10),
    shirt
  );

  body.position.y = 1.25;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 20, 16),
    materials.skin
  );

  head.position.y = 2.2;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.39, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2
    ),
    new THREE.MeshStandardMaterial({ color: 0x30231d })
  );

  hair.position.y = 2.35;
  group.add(hair);

  for (const x of [-0.22, 0.22]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.7, 0.3),
      pants
    );

    leg.position.set(x, 0.35, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  group.position.set(0, 0, 20);
  scene.add(group);

  return group;
}

// =====================================
// PENNYWISE
// =====================================

function createClown() {
  const group = new THREE.Group();

  const white = new THREE.MeshStandardMaterial({ color: 0xe9e1d7 });
  const red = new THREE.MeshStandardMaterial({ color: 0x9e101d });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1012 });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.65, 1.1, 5, 12),
    white
  );

  body.position.y = 1.25;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 24, 20),
    white
  );

  head.position.y = 2.45;
  group.add(head);

  // Cabelo vermelho
  for (const side of [-1, 1]) {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      red
    );

    hair.position.set(side * 0.48, 2.5, 0);
    group.add(hair);
  }

  // Olhos
  for (const x of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 10),
      dark
    );

    eye.position.set(x, 2.5, 0.42);
    group.add(eye);
  }

  // Nariz
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    red
  );

  nose.position.set(0, 2.35, 0.48);
  group.add(nose);

  // Gola
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.13, 8, 20),
    red
  );

  collar.position.y = 2;
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  group.position.set(15, 0, -5);
  scene.add(group);

  return group;
}

// =====================================
// CHAVES
// =====================================

function createKey(x, z) {
  const group = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.09, 10, 20),
    materials.yellow
  );

  ring.position.y = 1.2;
  group.add(ring);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.8, 10),
    materials.yellow
  );

  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0.45, 1.2, 0);
  group.add(shaft);

  const tooth = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.22, 0.12),
    materials.yellow
  );

  tooth.position.set(0.65, 1.05, 0);
  group.add(tooth);

  group.position.set(x, 0, z);
  scene.add(group);

  return group;
}

// =====================================
// COLISÕES
// =====================================

function blocked(x, z) {
  if (x < -46 || x > 46 || z < -46 || z > 46) {
    return true;
  }

  const insideHouse =
    Math.abs(x) < 9.7 &&
    z < -24.5 &&
    z > -37.5;

  // Deixa a entrada da porta livre
  const atDoor =
    Math.abs(x) < 1.7 &&
    z < -24.5 &&
    z > -26.5;

  if (insideHouse && !atDoor) {
    return true;
  }

  return false;
}

// =====================================
// CONTROLES DO JOGADOR
// =====================================

const held = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  run: false
};

function clearControls() {
  Object.keys(held).forEach(key => {
    held[key] = false;
  });
}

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

// Botões de movimento para celular
document.querySelectorAll("[data-move]").forEach(button => {
  const direction = button.dataset.move;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    held[direction] = true;
    button.setPointerCapture(event.pointerId);
  });

  const release = () => {
    held[direction] = false;
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

// Correr no celular
const runButton = document.querySelector("#runButton");

runButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  held.run = true;
});

runButton.addEventListener("pointerup", () => held.run = false);
runButton.addEventListener("pointercancel", () => held.run = false);
runButton.addEventListener("lostpointercapture", () => held.run = false);

window.addEventListener("blur", clearControls);

// =====================================
// BOTÕES DO MENU E DO JOGO
// =====================================

// O index.html envia os cliques por este evento.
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

// =====================================
// INICIAR JOGO
// =====================================

function startGame() {
  if (player) scene.remove(player);
  if (enemy) scene.remove(enemy);

  keys.forEach(key => {
    if (key) scene.remove(key);
  });

  keys = [];

  player = createCharacter(characterColors[selectedCharacter]);
  enemy = createClown();

  enemy.position.set(15, 0, -5);

  keys.push(createKey(-13, 8));
  keys.push(createKey(13, -3));
  keys.push(createKey(7, -19));

  keysFound = 0;

  keyCounter.textContent = "Chaves: 0/3";
  gameMessage.textContent = "Encontre as 3 chaves e escape!";

  gameState = "playing";

  menu.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");

  gameScreen.classList.remove("hidden");

  clearControls();
  clock.getDelta();
}

// =====================================
// PAUSAR E CONTINUAR
// =====================================

function pauseGame() {
  if (gameState !== "playing") return;

  gameState = "paused";
  pauseScreen.classList.remove("hidden");

  clearControls();
}

function resumeGame() {
  if (gameState !== "paused") return;

  gameState = "playing";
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

// =====================================
// VITÓRIA E DERROTA
// =====================================

function finishGame(won) {
  gameState = won ? "won" : "lost";

  clearControls();

  endTitle.textContent = won
    ? "VOCÊ ESCAPOU!"
    : "O PALHAÇO TE PEGOU!";

  endText.textContent = won
    ? "Você encontrou as três chaves e conseguiu escapar!"
    : "Pennywise encontrou você. Tente novamente!";

  endScreen.classList.remove("hidden");
}

// =====================================
// MOVIMENTAR JOGADOR
// =====================================

function updatePlayer(delta) {
  let dx = 0;
  let dz = 0;

  if (held.forward) dz -= 1;
  if (held.backward) dz += 1;
  if (held.left) dx -= 1;
  if (held.right) dx += 1;

  const length = Math.hypot(dx, dz);

  if (length > 0) {
    dx /= length;
    dz /= length;

    const speed = held.run ? 10 : 5.5;

    const nextX = player.position.x + dx * speed * delta;
    const nextZ = player.position.z + dz * speed * delta;

    if (!blocked(nextX, player.position.z)) {
      player.position.x = nextX;
    }

    if (!blocked(player.position.x, nextZ)) {
      player.position.z = nextZ;
    }

    player.rotation.y = Math.atan2(dx, dz);
  }
}

// =====================================
// CÂMERA SEGUE O JOGADOR
// =====================================

function updateCamera(delta) {
  if (!player) return;

  const targetPosition = new THREE.Vector3(
    player.position.x,
    6,
    player.position.z + 9
  );

  camera.position.lerp(
    targetPosition,
    Math.min(1, delta * 4)
  );

  camera.lookAt(
    player.position.x,
    1.5,
    player.position.z - 2
  );
}

// =====================================
// PEGAR AS CHAVES
// =====================================

function updateKeys(delta) {
  keys.forEach((key, index) => {
    if (!key) return;

    key.rotation.y += delta * 2;

    key.position.y =
      Math.sin(performance.now() * 0.002 + index) * 0.15;

    const distance = player.position.distanceTo(key.position);

    if (distance < 1.8) {
      scene.remove(key);
      keys[index] = null;

      keysFound++;

      keyCounter.textContent = `Chaves: ${keysFound}/3`;

      gameMessage.textContent = keysFound === 3
        ? "Vá até a porta da casa!"
        : "Você encontrou uma chave!";
    }
  });

  const nearDoor =
    Math.abs(player.position.x) < 2.5 &&
    player.position.z < -22 &&
    player.position.z > -27;

  if (nearDoor && keysFound === 3) {
    finishGame(true);
  } else if (nearDoor) {
    gameMessage.textContent = "Você precisa das 3 chaves!";
  }
}

// =====================================
// PALHAÇO PERSEGUE O JOGADOR
// =====================================

function updateEnemy(delta) {
  if (!enemy || !player) return;

  const direction = new THREE.Vector3(
    player.position.x - enemy.position.x,
    0,
    player.position.z - enemy.position.z
  );

  const distance = direction.length();

  if (distance > 0.01) {
    direction.normalize();

    const speed = distance < 12 ? 3.8 : 1.5;

    enemy.position.addScaledVector(
      direction,
      speed * delta
    );

    enemy.rotation.y = Math.atan2(
      direction.x,
      direction.z
    );
  }

  if (distance < 1.7) {
    finishGame(false);
  }
}

// =====================================
// LOOP PRINCIPAL
// =====================================

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (gameState === "playing") {
    updatePlayer(delta);
    updateKeys(delta);
    updateEnemy(delta);
  }

  if (player) {
    updateCamera(delta);
  }

  renderer.render(scene, camera);
}

animate();

// =====================================
// AJUSTAR TAMANHO DA TELA
// =====================================

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});
