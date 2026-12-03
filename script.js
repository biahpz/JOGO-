
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const gameScreen = document.getElementById("gameScreen");
const message = document.getElementById("message");

let selectedCharacter = "Bill";
let running = false;
let keysPressed = {};
let collectedKeys = 0;
let flashlight = true;
let hidden = false;
let gameOver = false;
let lastTime = 0;
let noise = false;
let camera = { x: 0, y: 0 };

const world = {
    width: 1800,
    height: 1200
};

const player = {
    x: 160,
    y: 180,
    radius: 13,
    speed: 175,
    color: "#4288bd"
};

const clown = {
    x: 1450,
    y: 850,
    radius: 19,
    speed: 85,
    direction: 1,
    alert: false,
    targetX: 1450,
    targetY: 850
};

// PAREDES DA CASA
const walls = [
    {x: 0, y: 0, w: 1800, h: 35},
    {x: 0, y: 1165, w: 1800, h: 35},
    {x: 0, y: 0, w: 35, h: 1200},
    {x: 1765, y: 0, w: 35, h: 1200},

    {x: 570, y: 35, w: 25, h: 400},
    {x: 570, y: 520, w: 25, h: 250},

    {x: 1120, y: 35, w: 25, h: 380},
    {x: 1120, y: 500, w: 25, h: 350},

    {x: 35, y: 430, w: 535, h: 25},
    {x: 595, y: 430, w: 250, h: 25},
    {x: 920, y: 430, w: 200, h: 25},

    {x: 845, y: 430, w: 25, h: 300},
    {x: 845, y: 780, w: 25, h: 385},

    {x: 1145, y: 850, w: 620, h: 25},

    {x: 300, y: 700, w: 25, h: 300},
    {x: 300, y: 1050, w: 25, h: 115},

    {x: 1145, y: 850, w: 25, h: 315}
];

// CHAVES
const keys = [
    {x: 420, y: 250, collected: false},
    {x: 990, y: 620, collected: false},
    {x: 1450, y: 1040, collected: false}
];

// ESCONDERIJOS
const hidingSpots = [
    {x: 240, y: 340, w: 65, h: 45},
    {x: 760, y: 250, w: 65, h: 45},
    {x: 1350, y: 570, w: 65, h: 45}
];

// OBJETOS DE DESAFIO
const challenges = [
    {
        x: 430,
        y: 610,
        completed: false,
        text: "Você encontrou uma pista antiga. A senha está escondida no quarto!"
    },
    {
        x: 990,
        y: 980,
        completed: false,
        text: "Você encontrou um mecanismo enferrujado. Pressione E para ativá-lo!"
    }
];

// SAÍDA
const exit = {
    x: 1690,
    y: 1080,
    radius: 35
};

// SELEÇÃO DOS PERSONAGENS
document.querySelectorAll(".character").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".character").forEach(b => {
            b.classList.remove("selected");
        });

        button.classList.add("selected");
        selectedCharacter = button.dataset.character;
    });
});

// INICIAR
document.getElementById("startButton").addEventListener("click", () => {
    startGame();
});

function startGame() {
    menu.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    document.getElementById("playerName").textContent =
        "Personagem: " + selectedCharacter;

    resetGame();
    resizeCanvas();

    running = true;
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);

    showMessage("Encontre as três chaves. Não deixe IT te encontrar!");
}

function resetGame() {
    player.x = 160;
    player.y = 180;

    clown.x = 1450;
    clown.y = 850;
    clown.alert = false;
    clown.targetX = 1450;
    clown.targetY = 850;

    collectedKeys = 0;
    flashlight = true;
    hidden = false;
    noise = false;
    gameOver = false;

    keys.forEach(key => key.collected = false);

    challenges.forEach(challenge => {
        challenge.completed = false;
    });

    document.getElementById("keyCounter").textContent =
        "🔑 Chaves: 0/3";

    document.getElementById("noiseStatus").textContent =
        "🔊 Silêncio";

    document.getElementById("scare").classList.add("hidden");
    document.getElementById("victory").classList.add("hidden");
}

// TAMANHO DA TELA
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

// TECLADO
window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["w", "a", "s", "d", "arrowup",
         "arrowdown", "arrowleft", "arrowright",
         "shift", " "].includes(key)) {
        event.preventDefault();
    }

    keysPressed[key] = true;

    if (key === "f" && running && !gameOver) {
        flashlight = !flashlight;
    }

    if (key === "e" && running && !gameOver) {
        interact();
    }
});

window.addEventListener("keyup", event => {
    keysPressed[event.key.toLowerCase()] = false;
});

// COLISÃO
function collides(x, y, radius) {
    return walls.some(wall => {
        const closestX = Math.max(
            wall.x,
            Math.min(x, wall.x + wall.w)
        );

        const closestY = Math.max(
            wall.y,
            Math.min(y, wall.y + wall.h)
        );

        const dx = x - closestX;
        const dy = y - closestY;

        return dx * dx + dy * dy < radius * radius;
    });
}

function movePlayer(dx, dy) {
    if (!collides(player.x + dx, player.y, player.radius)) {
        player.x += dx;
    }

    if (!collides(player.x, player.y + dy, player.radius)) {
        player.y += dy;
    }
}

// MOVIMENTAÇÃO
function updatePlayer(delta) {
    if (hidden) return;

    let dx = 0;
    let dy = 0;

    if (keysPressed["w"] || keysPressed["arrowup"]) dy--;
    if (keysPressed["s"] || keysPressed["arrowdown"]) dy++;
    if (keysPressed["a"] || keysPressed["arrowleft"]) dx--;
    if (keysPressed["d"] || keysPressed["arrowright"]) dx++;

    const moving = dx !== 0 || dy !== 0;
    const sprinting = keysPressed["shift"];

    const speed = sprinting ? 275 : player.speed;

    if (moving) {
        const length = Math.hypot(dx, dy);

        dx = dx / length * speed * delta;
        dy = dy / length * speed * delta;

        movePlayer(dx, dy);
    }

    noise = moving && sprinting;

    document.getElementById("noiseStatus").textContent =
        noise ? "🔊 Muito barulho!" : "🔊 Silêncio";

    collectKeys();
}

// PEGAR CHAVES
function collectKeys() {
    keys.forEach(key => {
        if (key.collected) return;

        const distance = Math.hypot(
            player.x - key.x,
            player.y - key.y
        );

        if (distance < 35) {
            key.collected = true;
            collectedKeys++;

            document.getElementById("keyCounter").textContent =
                `🔑 Chaves: ${collectedKeys}/3`;

            showMessage("Você encontrou uma chave!");

            if (collectedKeys === 3) {
                showMessage("As três chaves foram encontradas! Vá até a saída!");
            }
        }
    });
}

// INTERAÇÃO
function interact() {
    if (hidden) {
        hidden = false;
        showMessage("Você saiu do esconderijo!");
        return;
    }

    for (const spot of hidingSpots) {
        const distance = Math.hypot(
            player.x - (spot.x + spot.w / 2),
            player.y - (spot.y + spot.h / 2)
        );

        if (distance < 65) {
            hidden = true;
            showMessage("Você está escondido. Aguarde o perigo passar!");
            return;
        }
    }

    for (const challenge of challenges) {
        if (challenge.completed) continue;

        const distance = Math.hypot(
            player.x - challenge.x,
            player.y - challenge.y
        );

        if (distance < 60) {
            challenge.completed = true;
            showMessage(challenge.text);
            return;
        }
    }

    showMessage("Não há nada para interagir aqui.");
}

// IA DO PALHAÇO
function updateClown(delta) {
    if (hidden || gameOver) return;

    const distance = Math.hypot(
        player.x - clown.x,
        player.y - clown.y
    );

    const detectionDistance = noise ? 480 : 220;

    if (distance < detectionDistance) {
        clown.alert = true;
        clown.targetX = player.x;
        clown.targetY = player.y;
    } else {
        clown.alert = false;

        // Patrulha pela casa
        const patrolPoints = [
            {x: 1450, y: 850},
            {x: 1450, y: 1050},
            {x: 1250, y: 1000},
            {x: 1300, y: 600},
            {x: 1500, y: 600}
        ];

        const point = patrolPoints[clown.direction];

        clown.targetX = point.x;
        clown.targetY = point.y;

        if (Math.hypot(
            clown.x - point.x,
            clown.y - point.y
        ) < 20) {
            clown.direction =
                (clown.direction + 1) % patrolPoints.length;
        }
    }

    const dx = clown.targetX - clown.x;
    const dy = clown.targetY - clown.y;

    const length = Math.hypot(dx, dy);

    if (length > 1) {
        const speed = clown.alert ? 145 : clown.speed;

        const moveX = dx / length * speed * delta;
        const moveY = dy / length * speed * delta;

        if (!collides(clown.x + moveX, clown.y, clown.radius)) {
            clown.x += moveX;
        }

        if (!collides(clown.x, clown.y + moveY, clown.radius)) {
            clown.y += moveY;
        }
    }

    if (distance < 30 && !hidden) {
        loseGame();
    }
}

// CÂMERA
function updateCamera() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    camera.x = Math.max(
        0,
        Math.min(
            world.width - width,
            player.x - width / 2
        )
    );

    camera.y = Math.max(
        0,
        Math.min(
            world.height - height,
            player.y - height / 2
        )
    );
}

// DESENHAR A CASA
function drawHouse() {
    ctx.fillStyle = "#24201c";
    ctx.fillRect(0, 0, world.width, world.height);

    // Pisos
    ctx.fillStyle = "#46372c";

    for (let x = 35; x < world.width; x += 100) {
        for (let y = 35; y < world.height; y += 100) {
            ctx.fillStyle =
                (Math.floor(x / 100) + Math.floor(y / 100)) % 2
                ? "#45352b"
                : "#382b23";

            ctx.fillRect(x, y, 98, 98);
        }
    }

    // Tapetes
    ctx.fillStyle = "#351b20";
    ctx.fillRect(90, 80, 350, 260);
    ctx.fillRect(920, 520, 160, 230);

    // Paredes
    walls.forEach(wall => {
        ctx.fillStyle = "#171311";
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

        ctx.strokeStyle = "#655044";
        ctx.lineWidth = 3;
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    });

    // Móveis
    drawFurniture(100, 110, 110, 55);
    drawFurniture(360, 120, 130, 65);
    drawFurniture(680, 90, 120, 55);
    drawFurniture(1300, 150, 170, 65);
    drawFurniture(950, 900, 110, 65);

    // Escadaria
    ctx.fillStyle = "#795b43";

    for (let i = 0; i < 8; i++) {
        ctx.fillRect(650, 850 + i * 28, 130, 22);
    }

    // Saída
    ctx.fillStyle = "#40251a";
    ctx.fillRect(exit.x - 35, exit.y - 40, 70, 80);

    ctx.strokeStyle = "#d6a13c";
    ctx.lineWidth = 4;
    ctx.strokeRect(exit.x - 35, exit.y - 40, 70, 80);

    ctx.fillStyle = "white";
    ctx.font = "16px Arial";
    ctx.fillText("SAÍDA", exit.x - 23, exit.y + 58);
}

function drawFurniture(x, y, w, h) {
    ctx.fillStyle = "#21130f";
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = "#64432d";
    ctx.fillRect(x + 5, y + 5, w - 10, h - 10);

    ctx.strokeStyle = "#96714e";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
}

// DESENHAR ESCONDERIJOS
function drawHidingSpots() {
    hidingSpots.forEach(spot => {
        ctx.fillStyle = "#28170e";
        ctx.fillRect(spot.x, spot.y, spot.w, spot.h);

        ctx.strokeStyle = "#bd8050";
        ctx.lineWidth = 3;
        ctx.strokeRect(spot.x, spot.y, spot.w, spot.h);
    });
}

// DESENHAR CHAVES
function drawKeys() {
    keys.forEach(key => {
        if (key.collected) return;

        ctx.save();
        ctx.translate(key.x, key.y);

        ctx.shadowColor = "#ffce42";
        ctx.shadowBlur = 15;

        ctx.strokeStyle = "#ffd34f";
        ctx.lineWidth = 5;

        ctx.beginPath();
        ctx.arc(-5, -3, 7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(2, -3);
        ctx.lineTo(19, -3);
        ctx.lineTo(19, 5);
        ctx.moveTo(12, -3);
        ctx.lineTo(12, 3);
        ctx.stroke();

        ctx.restore();
    });
}

// DESENHAR DESAFIOS
function drawChallenges() {
    challenges.forEach(challenge => {
        if (challenge.completed) return;

        ctx.fillStyle = "#a98a53";
        ctx.fillRect(challenge.x - 12, challenge.y - 12, 24, 24);

        ctx.fillStyle = "white";
        ctx.font = "bold 16px Arial";
        ctx.fillText("!", challenge.x - 3, challenge.y + 5);
    });
}

// DESENHAR PERSONAGEM
function drawPlayer() {
    ctx.save();

    ctx.translate(player.x, player.y);

    if (hidden) {
        ctx.globalAlpha = 0.35;
    }

    ctx.fillStyle = "#101010";
    ctx.beginPath();
    ctx.ellipse(0, 8, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d5a27d";
    ctx.beginPath();
    ctx.arc(0, -5, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#263c58";
    ctx.fillRect(-9, 5, 18, 18);

    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(-4, -6, 2, 0, Math.PI * 2);
    ctx.arc(4, -6, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// DESENHAR IT
function drawClown() {
    ctx.save();
    ctx.translate(clown.x, clown.y);

    // Sombra
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.ellipse(0, 19, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Corpo
    ctx.fillStyle = "#bdb4a9";
    ctx.fillRect(-13, 0, 26, 24);

    // Cabeça
    ctx.fillStyle = "#e7d9c8";
    ctx.beginPath();
    ctx.arc(0, -8, 15, 0, Math.PI * 2);
    ctx.fill();

    // Cabelo
    ctx.fillStyle = "#bd2626";
    ctx.beginPath();
    ctx.arc(-13, -18, 7, 0, Math.PI * 2);
    ctx.arc(13, -18, 7, 0, Math.PI * 2);
    ctx.fill();

    // Olhos
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(-5, -10, 2, 0, Math.PI * 2);
    ctx.arc(5, -10, 2, 0, Math.PI * 2);
    ctx.fill();

    // Nariz
    ctx.fillStyle = "#d52b2b";
    ctx.beginPath();
    ctx.arc(0, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    // Sorriso
    ctx.strokeStyle = "#9c1414";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();

    if (clown.alert) {
        ctx.fillStyle = "red";
        ctx.font = "bold 15px Arial";
        ctx.fillText("!", 17, -20);
    }

    ctx.restore();
}

// ILUMINAÇÃO E LANTERNA
function drawLighting() {
    if (!flashlight) {
        ctx.fillStyle = "rgba(0,0,0,.85)";
        ctx.fillRect(
            camera.x,
            camera.y,
            canvas.clientWidth,
            canvas.clientHeight
        );
        return;
    }

    const gradient = ctx.createRadialGradient(
        player.x, player.y, 40,
        player.x, player.y, 310
    );

    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.5, "rgba(0,0,0,.22)");
    gradient.addColorStop(1, "rgba(0,0,0,.88)");

    ctx.fillStyle = gradient;
    ctx.fillRect(
        camera.x,
        camera.y,
        canvas.clientWidth,
        canvas.clientHeight
    );

    const light = ctx.createRadialGradient(
        player.x, player.y, 5,
        player.x, player.y, 180
    );

    light.addColorStop(0, "rgba(255,230,170,.15)");
    light.addColorStop(1, "rgba(255,230,170,0)");

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 180, 0, Math.PI * 2);
    ctx.fill();
}

// DESENHAR TUDO
function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    ctx.save();

    ctx.translate(-camera.x, -camera.y);

    drawHouse();
    drawHidingSpots();
    drawKeys();
    drawChallenges();
    drawClown();
    drawPlayer();

    drawLighting();

    ctx.restore();
}

// MENSAGENS
let messageTimeout;

function showMessage(text) {
    message.textContent = text;
    clearTimeout(messageTimeout);

    messageTimeout = setTimeout(() => {
        if (!gameOver) {
            message.textContent = "Continue explorando a casa...";
        }
    }, 3500);
}

// DERROTA
function loseGame() {
    gameOver = true;
    running = false;

    document.getElementById("scare").classList.remove("hidden");
}

// VITÓRIA
function winGame() {
    gameOver = true;
    running = false;

    document.getElementById("victory").classList.remove("hidden");
}

// REINICIAR
function restartGame() {
    resetGame();

    running = true;
    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
    showMessage("Desta vez, tente não fazer barulho!");
}

// LOOP PRINCIPAL
function gameLoop(timestamp) {
    if (!running) return;

    const delta = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    updatePlayer(delta);
    updateClown(delta);
    updateCamera();

    // Verificar saída
    const distanceToExit = Math.hypot(
        player.x - exit.x,
        player.y - exit.y
    );

    if (distanceToExit < 55) {
        if (collectedKeys >= 3) {
            winGame();
        } else {
            showMessage("A porta está trancada! Você precisa das três chaves.");
        }
    }

    draw();

    requestAnimationFrame(gameLoop);
}

// SAIR
document.getElementById("exitButton").addEventListener("click", () => {
    running = false;
    menu.classList.remove("hidden");
    gameScreen.classList.add("hidden");
    resetGame();
});
