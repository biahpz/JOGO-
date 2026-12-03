
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const menu = $("menu");
const gameScreen = $("gameScreen");
const message = $("message");

let selectedCharacter = "Bill";
let running = false;
let paused = false;
let finished = false;
let flashlight = true;
let hidden = false;
let collected = 0;
let lastTime = 0;
let messageTimer = null;

const pressed = {};
const mobile = {};

const world = { width: 1600, height: 1100 };

let camera = { x: 0, y: 0 };

const characters = {
    Bill:     { skin: "#d7a17d", hair: "#56372a", shirt: "#a83b32", pants: "#343e4b", style: 0 },
    Beverly:  { skin: "#e6b18e", hair: "#9a4c2d", shirt: "#8a3d37", pants: "#403d42", style: 1 },
    Ben:      { skin: "#e1b28e", hair: "#9a7956", shirt: "#8b9c9b", pants: "#343e4b", style: 2 },
    Richie:   { skin: "#e6b58f", hair: "#493024", shirt: "#344b64", pants: "#353535", style: 3 },
    Eddie:    { skin: "#e4b18c", hair: "#b58a4e", shirt: "#b7a48a", pants: "#3c414a", style: 4 },
    Mike:     { skin: "#8c563d", hair: "#211913", shirt: "#88734d", pants: "#30353a", style: 5 },
    Stanley:  { skin: "#e7b996", hair: "#493329", shirt: "#a5a5a0", pants: "#39434a", style: 6 }
};

const player = {
    x: 110,
    y: 110,
    radius: 12,
    speed: 145,
    angle: 0,
    moving: false
};

const clown = {
    x: 1320,
    y: 800,
    radius: 17,
    speed: 65,
    alert: false,
    targetX: 1320,
    targetY: 800,
    patrolIndex: 0
};

// MAPA E PAREDES
// As aberturas nas paredes são portas e corredores.

const walls = [
    {x: 0, y: 0, w: 1600, h: 25},
    {x: 0, y: 1075, w: 1600, h: 25},
    {x: 0, y: 0, w: 25, h: 1100},
    {x: 1575, y: 0, w: 25, h: 1100},

    // Divisões superiores
    {x: 500, y: 25, w: 20, h: 280},
    {x: 500, y: 365, w: 20, h: 180},

    {x: 1050, y: 25, w: 20, h: 260},
    {x: 1050, y: 345, w: 20, h: 250},

    // Corredores horizontais
    {x: 25, y: 545, w: 400, h: 20},
    {x: 490, y: 545, w: 270, h: 20},
    {x: 830, y: 545, w: 745, h: 20},

    // Divisão central
    {x: 760, y: 545, w: 20, h: 180},
    {x: 760, y: 810, w: 20, h: 265},

    // Quartos inferiores
    {x: 350, y: 565, w: 20, h: 250},
    {x: 350, y: 875, w: 20, h: 200},

    {x: 1150, y: 565, w: 20, h: 200},
    {x: 1150, y: 825, w: 20, h: 250},

    // Paredes laterais do corredor
    {x: 25, y: 850, w: 325, h: 20},
    {x: 370, y: 850, w: 390, h: 20},
    {x: 780, y: 850, w: 370, h: 20},
    {x: 1170, y: 850, w: 405, h: 20}
];

// Objetos
let keys = [];
let hidingSpots = [];
let challenges = [];

const exit = { x: 1500, y: 1015 };

// Preparar o jogo
function prepareWorld() {
    keys = [
        { x: 400, y: 200, collected: false },
        { x: 900, y: 700, collected: false },
        { x: 1350, y: 980, collected: false }
    ];

    hidingSpots = [
        { x: 260, y: 300, w: 75, h: 55 },
        { x: 830, y: 200, w: 75, h: 55 },
        { x: 1250, y: 680, w: 75, h: 55 }
    ];

    challenges = [
        { x: 250, y: 720, done: false, name: "Pista encontrada! Um bilhete indica o caminho para a saída." },
        { x: 1000, y: 970, done: false, name: "Você ativou o mecanismo da porta!" }
    ];
}

// SELEÇÃO DE PERSONAGEM
document.querySelectorAll(".character").forEach(button => {
    button.addEventListener("click", () => {
        selectedCharacter = button.dataset.character;

        document.querySelectorAll(".character").forEach(item => {
            item.classList.remove("selected");
        });

        button.classList.add("selected");
    });
});

// INICIAR JOGO
$("startButton").addEventListener("click", startGame);

function startGame() {
    menu.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    $("playerLabel").textContent =
        "Personagem: " + selectedCharacter;

    resetGame();
    resizeCanvas();

    paused = false;
    finished = false;
    running = true;
    lastTime = performance.now();

    showMessage("Você está dentro da casa. Encontre as três chaves!");

    requestAnimationFrame(loop);
}

// REINICIAR
function resetGame() {
    player.x = 110;
    player.y = 110;
    player.angle = 0;

    clown.x = 1320;
    clown.y = 800;
    clown.alert = false;
    clown.patrolIndex = 0;

    collected = 0;
    flashlight = true;
    hidden = false;

    Object.keys(pressed).forEach(k => pressed[k] = false);
    Object.keys(mobile).forEach(k => mobile[k] = false);

    prepareWorld();

    $("keyCounter").textContent = "CHAVES: 0/3";
    $("noiseStatus").textContent = "SILÊNCIO";

    $("endScreen").classList.add("hidden");
    $("pauseScreen").classList.add("hidden");
}

// TAMANHO DA TELA
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

// TECLADO
window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["w", "a", "s", "d", "arrowup", "arrowdown",
        "arrowleft", "arrowright", "shift", " "].includes(key)) {
        event.preventDefault();
    }

    if (key === "escape" && running && !finished) {
        togglePause();
        return;
    }

    if (event.repeat) return;

    pressed[key] = true;

    if (!running || paused || finished) return;

    if (key === "e") interact();
    if (key === "f") toggleFlashlight();
});

window.addEventListener("keyup", event => {
    pressed[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(pressed).forEach(key => pressed[key] = false);
    Object.keys(mobile).forEach(key => mobile[key] = false);
});

// CONTROLES MOBILE
document.querySelectorAll("[data-move]").forEach(button => {
    const direction = button.dataset.move;

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        mobile[direction] = true;
        button.setPointerCapture(event.pointerId);
    });

    const release = () => mobile[direction] = false;

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
});

$("mobileRun").addEventListener("pointerdown", () => {
    mobile.run = true;
});
$("mobileRun").addEventListener("pointerup", () => {
    mobile.run = false;
});
$("mobileRun").addEventListener("pointercancel", () => {
    mobile.run = false;
});

$("mobileInteract").addEventListener("click", interact);
$("mobileLight").addEventListener("click", toggleFlashlight);

// COLISÃO
function collision(x, y, radius) {
    return walls.some(w => {
        const cx = Math.max(w.x, Math.min(x, w.x + w.w));
        const cy = Math.max(w.y, Math.min(y, w.y + w.h));

        return Math.hypot(x - cx, y - cy) < radius;
    });
}

// MOVIMENTAÇÃO
function moveEntity(entity, dx, dy) {
    if (!collision(entity.x + dx, entity.y, entity.radius)) {
        entity.x += dx;
    }

    if (!collision(entity.x, entity.y + dy, entity.radius)) {
        entity.y += dy;
    }
}

function updatePlayer(dt) {
    if (hidden) {
        player.moving = false;
        return;
    }

    let dx = 0;
    let dy = 0;

    if (pressed.w || pressed.arrowup || mobile.up) dy--;
    if (pressed.s || pressed.arrowdown || mobile.down) dy++;
    if (pressed.a || pressed.arrowleft || mobile.left) dx--;
    if (pressed.d || pressed.arrowright || mobile.right) dx++;

    const moving = dx !== 0 || dy !== 0;
    const sprint = pressed.shift || mobile.run;

    player.moving = moving;

    if (!moving) {
        $("noiseStatus").textContent = "SILÊNCIO";
        return;
    }

    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;

    player.angle = Math.atan2(dy, dx);

    const speed = sprint ? 235 : player.speed;

    moveEntity(player, dx * speed * dt, dy * speed * dt);

    $("noiseStatus").textContent =
        sprint ? "FAZENDO BARULHO!" : "PASSOS";
}

// PEGAR CHAVES
function updateKeys() {
    keys.forEach(key => {
        if (key.collected) return;

        if (Math.hypot(player.x - key.x, player.y - key.y) < 30) {
            key.collected = true;
            collected++;

            $("keyCounter").textContent =
                `CHAVES: ${collected}/3`;

            showMessage("Você encontrou uma chave!");

            if (collected === 3) {
                showMessage("Todas as chaves encontradas! Vá até a porta de saída!");
            }
        }
    });
}

// INTERAÇÃO
function interact() {
    if (!running || paused || finished) return;

    if (hidden) {
        hidden = false;
        showMessage("Você saiu do esconderijo.");
        return;
    }

    for (const spot of hidingSpots) {
        const x = spot.x + spot.w / 2;
        const y = spot.y + spot.h / 2;

        if (Math.hypot(player.x - x, player.y - y) < 75) {
            hidden = true;
            showMessage("Você está escondido! Não faça barulho.");
            return;
        }
    }

    for (const challenge of challenges) {
        if (challenge.done) continue;

        if (Math.hypot(
            player.x - challenge.x,
            player.y - challenge.y
        ) < 65) {
            challenge.done = true;
            showMessage(challenge.name);
            return;
        }
    }

    showMessage("Não existe nada para interagir aqui.");
}

// LANTERNA
function toggleFlashlight() {
    if (!running || paused || finished) return;

    flashlight = !flashlight;
    showMessage(flashlight ? "Lanterna ligada." : "Lanterna desligada.");
}

// IA DO PENNYWISE
const patrol = [
    { x: 1320, y: 800 },
    { x: 1400, y: 700 },
    { x: 1300, y: 620 },
    { x: 900, y: 600 },
    { x: 900, y: 800 },
    { x: 1200, y: 980 }
];

function hasLineOfSight(x1, y1, x2, y2) {
    const distance = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(distance / 12);

    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;

        if (collision(x, y, 3)) return false;
    }

    return true;
}

function updateClown(dt) {
    if (hidden) return;

    const distance = Math.hypot(
        player.x - clown.x,
        player.y - clown.y
    );

    const visible = hasLineOfSight(
        clown.x, clown.y, player.x, player.y
    );

    const sprinting = pressed.shift || mobile.run;

    const detected = visible && distance < (
        sprinting ? 390 : 230
    );

    if (detected) {
        clown.alert = true;
        clown.targetX = player.x;
        clown.targetY = player.y;
    } else {
        clown.alert = false;

        const point = patrol[clown.patrolIndex];

        clown.targetX = point.x;
        clown.targetY = point.y;

        if (Math.hypot(
            clown.x - point.x,
            clown.y - point.y
        ) < 25) {
            clown.patrolIndex =
                (clown.patrolIndex + 1) % patrol.length;
        }
    }

    const dx = clown.targetX - clown.x;
    const dy = clown.targetY - clown.y;
    const length = Math.hypot(dx, dy);

    if (length > 1) {
        const speed = clown.alert ? 125 : 65;

        const mx = dx / length * speed * dt;
        const my = dy / length * speed * dt;

        moveEntity(clown, mx, my);
    }

    if (distance < 27 && !hidden) {
        loseGame();
    }
}

// CÂMERA
function updateCamera() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    camera.x = Math.max(
        0,
        Math.min(world.width - width, player.x - width / 2)
    );

    camera.y = Math.max(
        0,
        Math.min(world.height - height, player.y - height / 2)
    );
}

// TEXTURAS DO CENÁRIO
function drawFloor() {
    ctx.fillStyle = "#35291f";
    ctx.fillRect(0, 0, world.width, world.height);

    for (let y = 25; y < world.height; y += 70) {
        for (let x = 25; x < world.width; x += 110) {
            const variation = (Math.floor(x / 110) + Math.floor(y / 70)) % 2;

            ctx.fillStyle = variation ? "#49372a" : "#3e3026";
            ctx.fillRect(x, y, 108, 68);

            ctx.strokeStyle = "rgba(0,0,0,.3)";
            ctx.strokeRect(x, y, 108, 68);
        }
    }

    // Manchas e desgaste
    for (let i = 0; i < 100; i++) {
        const x = (i * 173) % world.width;
        const y = (i * 251) % world.height;

        ctx.fillStyle = "rgba(15,8,5,.12)";
        ctx.beginPath();
        ctx.ellipse(x, y, 15 + i % 25, 6 + i % 12, i, 0, Math.PI * 2);
        ctx.fill();
    }
}

// PAREDES
function drawWalls() {
    walls.forEach(w => {
        ctx.fillStyle = "#211814";
        ctx.fillRect(w.x, w.y, w.w, w.h);

        ctx.fillStyle = "#503b2e";

        if (w.w > w.h) {
            ctx.fillRect(w.x, w.y, w.w, 5);
        } else {
            ctx.fillRect(w.x, w.y, 5, w.h);
        }

        ctx.strokeStyle = "#130e0c";
        ctx.lineWidth = 3;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
    });
}

// MÓVEIS
function furniture(x, y, w, h, color = "#34231a") {
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.fillRect(x + 7, y + 8, w, h);

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = "#77543a";
    ctx.fillRect(x + 5, y + 5, w - 10, 6);

    ctx.strokeStyle = "#17100c";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = "rgba(220,180,120,.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
}

function drawFurniture() {
    // Sala
    furniture(90, 90, 150, 70, "#493023");
    furniture(300, 80, 100, 100, "#33241d");
    furniture(170, 300, 160, 65, "#59402c");

    // Quarto
    furniture(650, 90, 210, 120, "#4a3030");
    furniture(870, 110, 100, 50, "#403027");

    // Cozinha
    furniture(1190, 90, 240, 60, "#413027");
    furniture(1250, 270, 120, 70, "#463124");

    // Porão
    furniture(100, 650, 100, 70, "#38231c");
    furniture(440, 680, 120, 65, "#392920");
    furniture(850, 930, 160, 60, "#403027");

    // Quadros
    drawPicture(420, 70);
    drawPicture(900, 400);
    drawPicture(1250, 600);
}

function drawPicture(x, y) {
    ctx.fillStyle = "#170f0c";
    ctx.fillRect(x, y, 65, 48);

    ctx.fillStyle = "#66503a";
    ctx.fillRect(x + 5, y + 5, 55, 38);

    ctx.fillStyle = "#201817";
    ctx.beginPath();
    ctx.arc(x + 32, y + 19, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#39251e";
    ctx.fillRect(x + 15, y + 28, 34, 12);
}

// PERSONAGEM DETALHADO
function drawHuman(x, y, character, angle = 0, scale = 1) {
    const c = characters[character];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Sombra no chão
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.ellipse(0, 5, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas
    ctx.fillStyle = c.pants;
    ctx.fillRect(-9, -2, 7, 14);
    ctx.fillRect(2, -2, 7, 14);

    // Sapatos
    ctx.fillStyle = "#191514";
    ctx.fillRect(-10, 9, 9, 5);
    ctx.fillRect(2, 9, 9, 5);

    // Corpo
    ctx.fillStyle = c.shirt;
    ctx.beginPath();
    ctx.ellipse(0, -5, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Braços
    ctx.strokeStyle = c.skin;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-9, -12);
    ctx.lineTo(-13, -1);
    ctx.moveTo(9, -12);
    ctx.lineTo(13, -1);
    ctx.stroke();

    // Pescoço
    ctx.fillStyle = c.skin;
    ctx.fillRect(-4, -23, 8, 8);

    // Cabeça
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.ellipse(0, -29, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabelo
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(0, -34, 10, Math.PI, Math.PI * 2);
    ctx.fill();

    if (character === "Beverly") {
        ctx.fillStyle = c.hair;
        ctx.beginPath();
        ctx.ellipse(-10, -27, 5, 17, .2, 0, Math.PI * 2);
        ctx.ellipse(10, -27, 5, 17, -.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // Olhos
    ctx.fillStyle = "#211714";
    ctx.beginPath();
    ctx.arc(-3, -30, 1.3, 0, Math.PI * 2);
    ctx.arc(3, -30, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Nariz e boca
    ctx.fillStyle = "#754a39";
    ctx.fillRect(-1, -27, 2, 3);

    ctx.strokeStyle = "#743b37";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2, -24);
    ctx.lineTo(2, -24);
    ctx.stroke();

    ctx.restore();
}

// PENNYWISE
function drawClown() {
    ctx.save();
    ctx.translate(clown.x, clown.y);

    // Sombra
    ctx.fillStyle = "rgba(0,0,0,.6)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas
    ctx.fillStyle = "#d1c7b6";
    ctx.fillRect(-11, -2, 9, 18);
    ctx.fillRect(3, -2, 9, 18);

    // Sapatos
    ctx.fillStyle = "#221714";
    ctx.fillRect(-15, 13, 13, 6);
    ctx.fillRect(3, 13, 13, 6);

    // Roupa
    ctx.fillStyle = "#d6cdbd";
    ctx.beginPath();
    ctx.moveTo(-13, -10);
    ctx.lineTo(-19, 4);
    ctx.lineTo(-13, 12);
    ctx.lineTo(13, 12);
    ctx.lineTo(19, 4);
    ctx.lineTo(13, -10);
    ctx.closePath();
    ctx.fill();

    // Babados
    ctx.strokeStyle = "#a99b88";
    ctx.lineWidth = 2;

    for (let i = -10; i <= 10; i += 5) {
        ctx.beginPath();
        ctx.moveTo(i, -7);
        ctx.lineTo(i - 3, 1);
        ctx.stroke();
    }

    // Pescoço
    ctx.fillStyle = "#eee1ce";
    ctx.fillRect(-5, -21, 10, 10);

    // Cabeça
    ctx.fillStyle = "#eadfcf";
    ctx.beginPath();
    ctx.ellipse(0, -27, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabelo vermelho
    ctx.fillStyle = "#b52a22";
    ctx.beginPath();
    ctx.arc(-13, -34, 8, 0, Math.PI * 2);
    ctx.arc(13, -34, 8, 0, Math.PI * 2);
    ctx.fill();

    // Testa e maquiagem
    ctx.fillStyle = "#c83328";
    ctx.beginPath();
    ctx.moveTo(-3, -41);
    ctx.lineTo(-5, -29);
    ctx.lineTo(-2, -25);
    ctx.lineTo(2, -25);
    ctx.lineTo(5, -29);
    ctx.lineTo(3, -41);
    ctx.fill();

    // Olhos
    ctx.fillStyle = "#17100d";
    ctx.beginPath();
    ctx.arc(-4, -29, 2, 0, Math.PI * 2);
    ctx.arc(4, -29, 2, 0, Math.PI * 2);
    ctx.fill();

    // Nariz vermelho
    ctx.fillStyle = "#bc2520";
    ctx.beginPath();
    ctx.arc(0, -25, 3, 0, Math.PI * 2);
    ctx.fill();

    // Boca
    ctx.strokeStyle = "#a5211d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -22, 7, .1, Math.PI - .1);
    ctx.stroke();

    ctx.restore();
}

// CHAVES
function drawKeys() {
    keys.forEach(key => {
        if (key.collected) return;

        ctx.save();
        ctx.translate(key.x, key.y);

        ctx.shadowColor = "#ffcb52";
        ctx.shadowBlur = 15;

        ctx.strokeStyle = "#e9b94d";
        ctx.lineWidth = 5;

        ctx.beginPath();
        ctx.arc(-5, 0, 7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(20, 0);
        ctx.lineTo(20, 7);
        ctx.moveTo(13, 0);
        ctx.lineTo(13, 5);
        ctx.stroke();

        ctx.restore();
    });
}

// ESCONDERIJOS
function drawHidingSpots() {
    hidingSpots.forEach(spot => {
        furniture(spot.x, spot.y, spot.w, spot.h, "#322017");

        ctx.fillStyle = "#a78b65";
        ctx.fillRect(spot.x + 7, spot.y + 8, 5, 5);
    });
}

// DESAFIOS
function drawChallenges() {
    challenges.forEach(challenge => {
        if (challenge.done) return;

        ctx.fillStyle = "#ad8c54";
        ctx.fillRect(challenge.x - 12, challenge.y - 12, 24, 24);

        ctx.fillStyle = "#2b1b10";
        ctx.font = "bold 17px Arial";
        ctx.fillText("!", challenge.x - 3, challenge.y + 6);
    });
}

// PORTA DE SAÍDA
function drawExit() {
    ctx.fillStyle = "#26130f";
    ctx.fillRect(exit.x - 25, exit.y - 35, 50, 70);

    ctx.strokeStyle = "#a27a42";
    ctx.lineWidth = 4;
    ctx.strokeRect(exit.x - 25, exit.y - 35, 50, 70);

    ctx.fillStyle = "#d3ac62";
    ctx.beginPath();
    ctx.arc(exit.x + 14, exit.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#eee";
    ctx.font = "12px Arial";
    ctx.fillText("SAÍDA", exit.x - 17, exit.y + 52);
}

// LUZ
function drawLighting() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.fillStyle = "rgba(0,0,0,.78)";
    ctx.fillRect(camera.x, camera.y, width, height);

    if (flashlight && !hidden) {
        ctx.globalCompositeOperation = "destination-out";

        const light = ctx.createRadialGradient(
            player.x, player.y, 12,
            player.x, player.y, 240
        );

        light.addColorStop(0, "rgba(0,0,0,1)");
        light.addColorStop(.5, "rgba(0,0,0,.8)");
        light.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 240, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalCompositeOperation = "source-over";
    }

    if (hidden) {
        ctx.fillStyle = "rgba(0,0,0,.25)";
        ctx.fillRect(camera.x, camera.y, width, height);
    }
}

// DESENHAR MUNDO
function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    drawFloor();
    drawFurniture();
    drawWalls();
    drawExit();
    drawHidingSpots();
    drawChallenges();
    drawKeys();

    drawHuman(
        player.x,
        player.y,
        selectedCharacter,
        player.angle
    );

    drawClown();

    drawLighting();

    ctx.restore();
}

// MENSAGEM
function showMessage(text) {
    message.textContent = text;
    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        if (running && !paused && !finished) {
            message.textContent = "Continue explorando a casa...";
        }
    }, 3500);
}

// VERIFICAR SAÍDA
function checkExit() {
    const distance = Math.hypot(
        player.x - exit.x,
        player.y - exit.y
    );

    if (distance < 45) {
        if (collected >= 3) {
            winGame();
        } else {
            showMessage("A porta está trancada! Você precisa das três chaves.");
        }
    }
}

// DERROTA
function loseGame() {
    if (finished) return;

    finished = true;
    running = false;

    $("endTitle").textContent = "ELE TE ENCONTROU!";
    $("endDescription").textContent =
        "Pennywise encontrou você. A casa não deixou você escapar.";

    $("endScreen").classList.remove("hidden");
}

// VITÓRIA
function winGame() {
    if (finished) return;

    finished = true;
    running = false;

    $("endTitle").textContent = "VOCÊ ESCAPOU!";
    $("endDescription").textContent =
        "Você conseguiu sair da casa... mas ainda consegue ouvir aquela risada.";

    $("endScreen").classList.remove("hidden");
}

// PAUSA
function togglePause() {
    if (!running || finished) return;

    paused = !paused;

    $("pauseScreen").classList.toggle("hidden", !paused);

    if (!paused) {
        lastTime = performance.now();
        requestAnimationFrame(loop);
    }
}

$("pauseButton").addEventListener("click", togglePause);
$("resumeButton").addEventListener("click", togglePause);

$("pauseRestartButton").addEventListener("click", startGame);

$("pauseExitButton").addEventListener("click", returnToMenu);

// REINICIAR
$("restartButton").addEventListener("click", startGame);

$("menuButton").addEventListener("click", returnToMenu);

function returnToMenu() {
    running = false;
    paused = false;
    finished = false;

    gameScreen.classList.add("hidden");
    menu.classList.remove("hidden");

    $("pauseScreen").classList.add("hidden");
    $("endScreen").classList.add("hidden");
}

// LOOP PRINCIPAL
function loop(timestamp) {
    if (!running || paused || finished) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.04);
    lastTime = timestamp;

    updatePlayer(dt);
    updateKeys();
    updateClown(dt);
    updateCamera();

    checkExit();
    draw();

    if (running && !paused && !finished) {
        requestAnimationFrame(loop);
    }
}
