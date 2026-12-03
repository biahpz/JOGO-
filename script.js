
"use strict";

// =====================================
// IT - THE HAUNTED HOUSE
// MOTOR PRINCIPAL DO JOGO
// =====================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const menu = $("menu");
const gameScreen = $("gameScreen");

const WORLD = {
    width: 1600,
    height: 1100
};

const characters = {
    Bill: {
        skin: "#d7a17d", hair: "#56372a",
        shirt: "#a83b32", pants: "#343e4b"
    },
    Beverly: {
        skin: "#e6b18e", hair: "#a34c2e",
        shirt: "#913e38", pants: "#403d42"
    },
    Ben: {
        skin: "#e1b28e", hair: "#a58a66",
        shirt: "#899b9b", pants: "#343e4b"
    },
    Richie: {
        skin: "#e6b58f", hair: "#493024",
        shirt: "#344b64", pants: "#353535"
    },
    Eddie: {
        skin: "#e4b18c", hair: "#b58a4e",
        shirt: "#b7a48a", pants: "#3c414a"
    },
    Mike: {
        skin: "#8c563d", hair: "#211913",
        shirt: "#88734d", pants: "#30353a"
    },
    Stanley: {
        skin: "#e7b996", hair: "#493329",
        shirt: "#a5a5a0", pants: "#39434a"
    }
};

let selectedCharacter = "Bill";
let state = "menu";
let animationId = null;
let lastTime = 0;
let messageTimer = null;
let flashlight = true;
let collectedKeys = 0;
let noise = false;
let hidden = false;

const pressed = {};
const mobile = {};

const camera = { x: 0, y: 0 };

const player = {
    x: 100,
    y: 110,
    radius: 12,
    speed: 145,
    angle: 0,
    moving: false
};

const clown = {
    x: 1350,
    y: 800,
    radius: 17,
    speed: 65,
    alert: false,
    patrolIndex: 0
};

// =====================================
// MAPA
// =====================================

const walls = [
    {x:0,y:0,w:1600,h:25},
    {x:0,y:1075,w:1600,h:25},
    {x:0,y:0,w:25,h:1100},
    {x:1575,y:0,w:25,h:1100},

    {x:500,y:25,w:20,h:280},
    {x:500,y:365,w:20,h:180},

    {x:1050,y:25,w:20,h:260},
    {x:1050,y:345,w:20,h:200},

    {x:25,y:545,w:400,h:20},
    {x:490,y:545,w:270,h:20},
    {x:830,y:545,w:745,h:20},

    {x:760,y:545,w:20,h:180},
    {x:760,y:810,w:20,h:265},

    {x:350,y:565,w:20,h:250},
    {x:350,y:875,w:20,h:200},

    {x:1150,y:565,w:20,h:200},
    {x:1150,y:825,w:20,h:250},

    {x:25,y:850,w:325,h:20},
    {x:370,y:850,w:390,h:20},
    {x:780,y:850,w:370,h:20},
    {x:1170,y:850,w:405,h:20}
];

let keys = [];
let hidingSpots = [];
let challenges = [];

const exitDoor = {
    x: 1500,
    y: 1015
};

const patrolPoints = [
    {x:1350,y:800},
    {x:1400,y:700},
    {x:1300,y:620},
    {x:900,y:600},
    {x:900,y:800},
    {x:1200,y:980}
];

// =====================================
// ELEMENTOS DO MUNDO
// =====================================

function prepareWorld() {
    keys = [
        {x:400,y:200,collected:false},
        {x:900,y:700,collected:false},
        {x:1350,y:980,collected:false}
    ];

    hidingSpots = [
        {x:260,y:300,w:75,h:55},
        {x:830,y:200,w:75,h:55},
        {x:1250,y:680,w:75,h:55}
    ];

    challenges = [
        {
            x:250,y:720,done:false,
            text:"Você encontrou uma pista antiga!"
        },
        {
            x:1000,y:970,done:false,
            text:"Você encontrou um mecanismo secreto!"
        }
    ];
}

// =====================================
// SELEÇÃO DOS PERSONAGENS
// =====================================

function setupCharacterButtons() {
    document.querySelectorAll(".character").forEach(button => {
        button.addEventListener("click", () => {
            if (state !== "menu") return;

            selectedCharacter = button.dataset.character;

            document.querySelectorAll(".character").forEach(item => {
                item.classList.remove("selected");
            });

            button.classList.add("selected");
        });
    });
}

// =====================================
// INICIAR E REINICIAR
// =====================================

function startGame() {
    stopLoop();

    resetGame();

    menu.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    $("playerLabel").textContent =
        "Personagem: " + selectedCharacter;

    $("pauseScreen").classList.add("hidden");
    $("endScreen").classList.add("hidden");

    state = "playing";

    resizeCanvas();

    lastTime = performance.now();

    showMessage("Encontre as três chaves e escape da casa!");

    startLoop();
}

function resetGame() {
    player.x = 100;
    player.y = 110;
    player.angle = 0;

    clown.x = 1350;
    clown.y = 800;
    clown.alert = false;
    clown.patrolIndex = 0;

    flashlight = true;
    collectedKeys = 0;
    noise = false;
    hidden = false;

    Object.keys(pressed).forEach(k => delete pressed[k]);
    Object.keys(mobile).forEach(k => delete mobile[k]);

    prepareWorld();

    $("keyCounter").textContent = "CHAVES: 0/3";
    $("noiseStatus").textContent = "SILÊNCIO";
}

function stopLoop() {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

function startLoop() {
    stopLoop();
    lastTime = performance.now();
    animationId = requestAnimationFrame(loop);
}

// =====================================
// CANVAS
// =====================================

function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener("resize", () => {
    if (state === "playing" || state === "paused") {
        resizeCanvas();
        draw();
    }
});

// =====================================
// TECLADO
// =====================================

window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([
        "w","a","s","d",
        "arrowup","arrowdown",
        "arrowleft","arrowright",
        "shift"," "
    ].includes(key)) {
        event.preventDefault();
    }

    if (key === "escape") {
        togglePause();
        return;
    }

    if (event.repeat) return;

    pressed[key] = true;

    if (state !== "playing") return;

    if (key === "e") interact();
    if (key === "f") toggleFlashlight();
});

window.addEventListener("keyup", event => {
    pressed[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(pressed).forEach(k => pressed[k] = false);
    Object.keys(mobile).forEach(k => mobile[k] = false);
});

// =====================================
// CONTROLES DO CELULAR
// =====================================

function setupMobileControls() {
    document.querySelectorAll("[data-move]").forEach(button => {
        const direction = button.dataset.move;

        button.addEventListener("pointerdown", event => {
            event.preventDefault();
            mobile[direction] = true;

            try {
                button.setPointerCapture(event.pointerId);
            } catch (error) {}
        });

        const release = () => {
            mobile[direction] = false;
        };

        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
    });

    const runButton = $("mobileRun");

    runButton.addEventListener("pointerdown", event => {
        event.preventDefault();
        mobile.run = true;
    });

    ["pointerup","pointercancel","lostpointercapture"].forEach(type => {
        runButton.addEventListener(type, () => {
            mobile.run = false;
        });
    });

    $("mobileInteract").addEventListener("click", interact);
    $("mobileLight").addEventListener("click", toggleFlashlight);
}

// =====================================
// COLISÕES
// =====================================

function collides(x, y, radius) {
    return walls.some(w => {
        const closestX = Math.max(w.x, Math.min(x, w.x + w.w));
        const closestY = Math.max(w.y, Math.min(y, w.y + w.h));

        return Math.hypot(x - closestX, y - closestY) < radius;
    });
}

function moveEntity(entity, dx, dy) {
    if (!collides(entity.x + dx, entity.y, entity.radius)) {
        entity.x += dx;
    }

    if (!collides(entity.x, entity.y + dy, entity.radius)) {
        entity.y += dy;
    }
}

// =====================================
// PERSONAGEM
// =====================================

function updatePlayer(dt) {
    if (hidden) {
        noise = false;
        $("noiseStatus").textContent = "ESCONDIDO";
        return;
    }

    let dx = 0;
    let dy = 0;

    if (pressed.w || pressed.arrowup || mobile.up) dy--;
    if (pressed.s || pressed.arrowdown || mobile.down) dy++;
    if (pressed.a || pressed.arrowleft || mobile.left) dx--;
    if (pressed.d || pressed.arrowright || mobile.right) dx++;

    const moving = dx !== 0 || dy !== 0;
    const sprinting = !!(pressed.shift || mobile.run);

    player.moving = moving;
    noise = moving && sprinting;

    if (!moving) {
        $("noiseStatus").textContent = "SILÊNCIO";
        return;
    }

    const length = Math.hypot(dx, dy);

    dx /= length;
    dy /= length;

    player.angle = Math.atan2(dy, dx);

    const speed = sprinting ? 230 : player.speed;

    moveEntity(player, dx * speed * dt, dy * speed * dt);

    $("noiseStatus").textContent =
        sprinting ? "FAZENDO BARULHO!" : "PASSOS";
}

// =====================================
// CHAVES
// =====================================

function updateKeys() {
    keys.forEach(key => {
        if (key.collected) return;

        const distance = Math.hypot(
            player.x - key.x,
            player.y - key.y
        );

        if (distance < 28) {
            key.collected = true;
            collectedKeys++;

            $("keyCounter").textContent =
                `CHAVES: ${collectedKeys}/3`;

            if (collectedKeys === 3) {
                showMessage("Você tem todas as chaves! Corra para a saída!");
            } else {
                showMessage("Você encontrou uma chave!");
            }
        }
    });
}

// =====================================
// INTERAÇÕES
// =====================================

function interact() {
    if (state !== "playing") return;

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
            noise = false;
            showMessage("Você está escondido. Espere o perigo passar.");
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
            showMessage(challenge.text);
            return;
        }
    }

    showMessage("Não existe nada para interagir aqui.");
}

function toggleFlashlight() {
    if (state !== "playing") return;

    flashlight = !flashlight;

    showMessage(
        flashlight ? "Lanterna ligada." : "Lanterna desligada."
    );
}

// =====================================
// INTELIGÊNCIA DO PENNYWISE
// =====================================

function hasLineOfSight(x1, y1, x2, y2) {
    const distance = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(distance / 12);

    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;

        if (collides(x, y, 3)) return false;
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
        clown.x, clown.y,
        player.x, player.y
    );

    const runningFast = !!(pressed.shift || mobile.run);

    const detection = runningFast ? 390 : 230;

    if (visible && distance < detection) {
        clown.alert = true;
    } else {
        clown.alert = false;
    }

    let targetX;
    let targetY;

    if (clown.alert) {
        targetX = player.x;
        targetY = player.y;
    } else {
        const target = patrolPoints[clown.patrolIndex];

        targetX = target.x;
        targetY = target.y;

        if (Math.hypot(
            clown.x - targetX,
            clown.y - targetY
        ) < 25) {
            clown.patrolIndex =
                (clown.patrolIndex + 1) % patrolPoints.length;
        }
    }

    const dx = targetX - clown.x;
    const dy = targetY - clown.y;
    const length = Math.hypot(dx, dy);

    if (length > 1) {
        const speed = clown.alert ? 125 : clown.speed;

        moveEntity(
            clown,
            dx / length * speed * dt,
            dy / length * speed * dt
        );
    }

    if (distance < 27) {
        loseGame();
    }
}

// =====================================
// CÂMERA
// =====================================

function updateCamera() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    camera.x = Math.max(
        0,
        Math.min(WORLD.width - width, player.x - width / 2)
    );

    camera.y = Math.max(
        0,
        Math.min(WORLD.height - height, player.y - height / 2)
    );
}

// =====================================
// DESENHO DO CENÁRIO
// =====================================

function drawFloor() {
    ctx.fillStyle = "#382a21";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    for (let y = 25; y < WORLD.height; y += 70) {
        for (let x = 25; x < WORLD.width; x += 110) {
            ctx.fillStyle =
                ((x / 110 + y / 70) % 2 === 0)
                ? "#49372a" : "#3e3026";

            ctx.fillRect(x, y, 108, 68);

            ctx.strokeStyle = "rgba(0,0,0,.3)";
            ctx.strokeRect(x, y, 108, 68);
        }
    }
}

function drawWalls() {
    walls.forEach(w => {
        ctx.fillStyle = "#211814";
        ctx.fillRect(w.x, w.y, w.w, w.h);

        ctx.fillStyle = "#594033";

        if (w.w > w.h) {
            ctx.fillRect(w.x, w.y, w.w, 5);
        } else {
            ctx.fillRect(w.x, w.y, 5, w.h);
        }

        ctx.strokeStyle = "#100c0a";
        ctx.lineWidth = 3;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
    });
}

function furniture(x, y, w, h, color = "#38261d") {
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.fillRect(x + 7, y + 8, w, h);

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = "#76543a";
    ctx.fillRect(x + 5, y + 5, w - 10, 6);

    ctx.strokeStyle = "#17100c";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
}

function drawFurniture() {
    furniture(90, 90, 150, 70, "#493023");
    furniture(300, 80, 100, 100, "#33241d");
    furniture(170, 300, 160, 65, "#59402c");

    furniture(650, 90, 210, 120, "#4a3030");
    furniture(870, 110, 100, 50);

    furniture(1190, 90, 240, 60);
    furniture(1250, 270, 120, 70);

    furniture(100, 650, 100, 70);
    furniture(440, 680, 120, 65);
    furniture(850, 930, 160, 60);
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
}

function drawPictures() {
    drawPicture(420, 70);
    drawPicture(900, 400);
    drawPicture(1250, 600);
}

// =====================================
// PERSONAGENS
// =====================================

function drawHuman(x, y, character, angle = 0) {
    const c = characters[character];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath();
    ctx.ellipse(0, 5, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.pants;
    ctx.fillRect(-9, -2, 7, 14);
    ctx.fillRect(2, -2, 7, 14);

    ctx.fillStyle = "#171310";
    ctx.fillRect(-10, 9, 9, 5);
    ctx.fillRect(2, 9, 9, 5);

    ctx.fillStyle = c.shirt;
    ctx.beginPath();
    ctx.ellipse(0, -5, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = c.skin;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-9, -12);
    ctx.lineTo(-13, -1);
    ctx.moveTo(9, -12);
    ctx.lineTo(13, -1);
    ctx.stroke();

    ctx.fillStyle = c.skin;
    ctx.fillRect(-4, -23, 8, 7);

    ctx.beginPath();
    ctx.ellipse(0, -29, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(0, -34, 10, Math.PI, Math.PI * 2);
    ctx.fill();

    if (character === "Beverly") {
        ctx.beginPath();
        ctx.ellipse(-10, -27, 5, 17, .2, 0, Math.PI * 2);
        ctx.ellipse(10, -27, 5, 17, -.2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = "#211714";
    ctx.beginPath();
    ctx.arc(-3, -30, 1.3, 0, Math.PI * 2);
    ctx.arc(3, -30, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawClown() {
    ctx.save();
    ctx.translate(clown.x, clown.y);

    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d4cbbb";
    ctx.fillRect(-11, -2, 9, 18);
    ctx.fillRect(3, -2, 9, 18);

    ctx.fillStyle = "#211714";
    ctx.fillRect(-15, 13, 13, 6);
    ctx.fillRect(3, 13, 13, 6);

    ctx.fillStyle = "#d5caba";
    ctx.beginPath();
    ctx.moveTo(-13, -10);
    ctx.lineTo(-19, 4);
    ctx.lineTo(-13, 12);
    ctx.lineTo(13, 12);
    ctx.lineTo(19, 4);
    ctx.lineTo(13, -10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e8dfd1";
    ctx.beginPath();
    ctx.ellipse(0, -27, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b52a22";
    ctx.beginPath();
    ctx.arc(-13, -34, 8, 0, Math.PI * 2);
    ctx.arc(13, -34, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3, -41);
    ctx.lineTo(-5, -29);
    ctx.lineTo(-2, -25);
    ctx.lineTo(2, -25);
    ctx.lineTo(5, -29);
    ctx.lineTo(3, -41);
    ctx.fill();

    ctx.fillStyle = "#17100d";
    ctx.beginPath();
    ctx.arc(-4, -29, 2, 0, Math.PI * 2);
    ctx.arc(4, -29, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#c32720";
    ctx.beginPath();
    ctx.arc(0, -25, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#9e211b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -22, 7, .1, Math.PI - .1);
    ctx.stroke();

    ctx.restore();
}

// =====================================
// OBJETOS
// =====================================

function drawKeys() {
    keys.forEach(key => {
        if (key.collected) return;

        ctx.save();
        ctx.translate(key.x, key.y);

        ctx.shadowColor = "#ffcb52";
        ctx.shadowBlur = 14;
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

function drawHidingSpots() {
    hidingSpots.forEach(spot => {
        furniture(spot.x, spot.y, spot.w, spot.h, "#322017");
    });
}

function drawChallenges() {
    challenges.forEach(item => {
        if (item.done) return;

        ctx.fillStyle = "#b79755";
        ctx.fillRect(item.x - 12, item.y - 12, 24, 24);

        ctx.fillStyle = "#2b1b10";
        ctx.font = "bold 17px Arial";
        ctx.fillText("!", item.x - 3, item.y + 6);
    });
}

function drawExit() {
    ctx.fillStyle = "#26130f";
    ctx.fillRect(exitDoor.x - 25, exitDoor.y - 35, 50, 70);

    ctx.strokeStyle = "#a27a42";
    ctx.lineWidth = 4;
    ctx.strokeRect(exitDoor.x - 25, exitDoor.y - 35, 50, 70);

    ctx.fillStyle = "#d3ac62";
    ctx.beginPath();
    ctx.arc(exitDoor.x + 14, exitDoor.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.fillText("SAÍDA", exitDoor.x - 17, exitDoor.y + 52);
}

// =====================================
// ILUMINAÇÃO
// =====================================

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
}

// =====================================
// DESENHAR
// =====================================

function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    drawFloor();
    drawFurniture();
    drawPictures();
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

// =====================================
// CÂMERA
// =====================================

function updateCamera() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    camera.x = Math.max(
        0,
        Math.min(WORLD.width - width, player.x - width / 2)
    );

    camera.y = Math.max(
        0,
        Math.min(WORLD.height - height, player.y - height / 2)
    );
}

// =====================================
// MENSAGENS
// =====================================

function showMessage(text) {
    $("message").textContent = text;

    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        if (state === "playing") {
            $("message").textContent = "Continue explorando a casa...";
        }
    }, 3500);
}

// =====================================
// SAÍDA
// =====================================

function checkExit() {
    const distance = Math.hypot(
        player.x - exitDoor.x,
        player.y - exitDoor.y
    );

    if (distance < 45) {
        if (collectedKeys >= 3) {
            winGame();
        } else {
            showMessage("Você precisa encontrar as três chaves!");
        }
    }
}

// =====================================
// VITÓRIA E DERROTA
// =====================================

function endGame(won) {
    if (state !== "playing") return;

    state = "finished";
    stopLoop();

    $("endTitle").textContent =
        won ? "VOCÊ ESCAPOU!" : "ELE TE ENCONTROU!";

    $("endDescription").textContent =
        won
        ? "Você conseguiu escapar da casa. Mas ainda pode ouvir aquela risada..."
        : "Pennywise encontrou você. Tente escapar novamente.";

    $("endScreen").classList.remove("hidden");
}

function winGame() {
    endGame(true);
}

function loseGame() {
    endGame(false);
}

// =====================================
// PAUSA
// =====================================

function togglePause() {
    if (state === "playing") {
        state = "paused";
        stopLoop();
        $("pauseScreen").classList.remove("hidden");
        return;
    }

    if (state === "paused") {
        $("pauseScreen").classList.add("hidden");
        state = "playing";
        startLoop();
    }
}

function returnToMenu() {
    stopLoop();

    state = "menu";

    gameScreen.classList.add("hidden");
    menu.classList.remove("hidden");

    $("pauseScreen").classList.add("hidden");
    $("endScreen").classList.add("hidden");
}

// =====================================
// LOOP PRINCIPAL
// =====================================

function loop(timestamp) {
    animationId = null;

    if (state !== "playing") return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.04);
    lastTime = timestamp;

    updatePlayer(dt);
    updateKeys();
    updateClown(dt);
    updateCamera();

    checkExit();

    if (state === "playing") {
        draw();
        animationId = requestAnimationFrame(loop);
    }
}

// =====================================
// LIGAR TODOS OS BOTÕES
// =====================================

function setupButtons() {
    $("startButton").addEventListener("click", startGame);

    $("pauseButton").addEventListener("click", togglePause);
    $("resumeButton").addEventListener("click", togglePause);

    $("pauseRestartButton").addEventListener("click", startGame);
    $("restartButton").addEventListener("click", startGame);

    $("pauseExitButton").addEventListener("click", returnToMenu);
    $("menuButton").addEventListener("click", returnToMenu);
}

// =====================================
// INICIALIZAÇÃO
// =====================================

function initializeGame() {
    setupCharacterButtons();
    setupMobileControls();
    setupButtons();

    prepareWorld();
    resizeCanvas();

    console.log("IT: The Haunted House carregado!");
    console.log("Botões inicializados com sucesso.");
}

initializeGame();
