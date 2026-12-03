
"use strict";

document.addEventListener("DOMContentLoaded", () => {

  // ELEMENTOS
  const $ = id => document.getElementById(id);

  const menu = $("menu");
  const gameScreen = $("gameScreen");
  const canvas = $("gameCanvas");
  const ctx = canvas.getContext("2d");

  let selectedCharacter = "Bill";
  let gameState = "menu";
  let animation = null;
  let lastTime = 0;
  let keysFound = 0;
  let flashlight = true;
  let hidden = false;
  let running = false;

  const keyboard = {};
  const mobile = {};

  const characters = {
    Bill:     { skin:"#d6a17f", hair:"#57372b", shirt:"#a43b32", pants:"#343d49" },
    Beverly:  { skin:"#e5b18e", hair:"#a34b2e", shirt:"#913e38", pants:"#403d42" },
    Ben:      { skin:"#e1b28e", hair:"#94744e", shirt:"#899b9b", pants:"#343e4b" },
    Richie:   { skin:"#e6b58f", hair:"#39271f", shirt:"#344b64", pants:"#353535" },
    Eddie:    { skin:"#e4b18c", hair:"#b58a51", shirt:"#b7a48a", pants:"#3c414a" },
    Mike:     { skin:"#8c563d", hair:"#211913", shirt:"#88734d", pants:"#30353a" },
    Stanley:  { skin:"#e7b996", hair:"#493329", shirt:"#a5a5a0", pants:"#39434a" }
  };

  const world = { width:1600, height:1100 };
  const camera = { x:0, y:0 };

  const player = {
    x:100, y:110, radius:12, speed:145, angle:0
  };

  const clown = {
    x:1350, y:800, radius:17, speed:65,
    alert:false, patrol:0
  };

  const exit = { x:1500, y:1015 };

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

  const patrolPoints = [
    {x:1350,y:800},
    {x:1400,y:700},
    {x:1300,y:620},
    {x:900,y:600},
    {x:900,y:800},
    {x:1200,y:980}
  ];

  let keys = [];
  let hidingSpots = [];
  let challenges = [];

  function createWorld() {
    keys = [
      {x:400,y:200,found:false},
      {x:900,y:700,found:false},
      {x:1350,y:980,found:false}
    ];

    hidingSpots = [
      {x:260,y:300,w:75,h:55},
      {x:830,y:200,w:75,h:55},
      {x:1250,y:680,w:75,h:55}
    ];

    challenges = [
      {x:250,y:720,done:false},
      {x:1000,y:970,done:false}
    ];
  }

  // ==================================
  // SELEÇÃO DOS PERSONAGENS
  // ==================================

  function chooseCharacter(name) {
    if (!characters[name]) return;

    selectedCharacter = name;

    document.querySelectorAll(".character").forEach(button => {
      const selected = button.dataset.character === name;

      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    $("selectedLabel").textContent =
      "Personagem escolhido: " + name;

    $("playerLabel").textContent =
      "Personagem: " + name;

    console.log("Personagem escolhido:", name);
  }

  // ==================================
  // TODOS OS BOTÕES
  // ==================================

  document.addEventListener("click", event => {

    const characterButton = event.target.closest("[data-character]");

    if (characterButton) {
      event.preventDefault();
      chooseCharacter(characterButton.dataset.character);
      return;
    }

    const actionButton = event.target.closest("[data-action]");

    if (!actionButton) return;

    event.preventDefault();

    switch (actionButton.dataset.action) {

      case "start":
        startGame();
        break;

      case "pause":
        pauseGame();
        break;

      case "resume":
        resumeGame();
        break;

      case "restart":
        startGame();
        break;

      case "menu":
        returnToMenu();
        break;

      case "interact":
        interact();
        break;

      case "light":
        toggleFlashlight();
        break;
    }
  });

  // ==================================
  // CONTROLES DE MOVIMENTO MOBILE
  // ==================================

  document.querySelectorAll("[data-move]").forEach(button => {

    const direction = button.dataset.move;

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      mobile[direction] = true;

      try {
        button.setPointerCapture(event.pointerId);
      } catch (error) {}
    });

    const release = () => mobile[direction] = false;

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  const runButton = document.querySelector('[data-action="run"]');

  runButton.addEventListener("pointerdown", event => {
    event.preventDefault();
    mobile.run = true;
  });

  ["pointerup","pointercancel","lostpointercapture"].forEach(type => {
    runButton.addEventListener(type, () => {
      mobile.run = false;
    });
  });

  // ==================================
  // INICIAR E REINICIAR
  // ==================================

  function startGame() {
    stopLoop();
    createWorld();

    player.x = 100;
    player.y = 110;
    player.angle = 0;

    clown.x = 1350;
    clown.y = 800;
    clown.alert = false;
    clown.patrol = 0;

    keysFound = 0;
    flashlight = true;
    hidden = false;
    running = false;

    Object.keys(keyboard).forEach(k => delete keyboard[k]);
    Object.keys(mobile).forEach(k => delete mobile[k]);

    $("keyCounter").textContent = "CHAVES: 0/3";
    $("status").textContent = "SILÊNCIO";

    $("playerLabel").textContent =
      "Personagem: " + selectedCharacter;

    menu.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    $("pauseScreen").classList.add("hidden");
    $("endScreen").classList.add("hidden");

    gameState = "playing";

    resizeCanvas();
    showMessage("Encontre as três chaves e escape!");

    lastTime = performance.now();
    startLoop();
  }

  function returnToMenu() {
    stopLoop();

    gameState = "menu";

    gameScreen.classList.add("hidden");
    menu.classList.remove("hidden");

    $("pauseScreen").classList.add("hidden");
    $("endScreen").classList.add("hidden");
  }

  // ==================================
  // PAUSA
  // ==================================

  function pauseGame() {
    if (gameState !== "playing") return;

    gameState = "paused";
    stopLoop();

    $("pauseScreen").classList.remove("hidden");
  }

  function resumeGame() {
    if (gameState !== "paused") return;

    $("pauseScreen").classList.add("hidden");

    gameState = "playing";
    startLoop();
  }

  // ==================================
  // TECLADO
  // ==================================

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([
      "w","a","s","d",
      "arrowup","arrowdown",
      "arrowleft","arrowright",
      "shift"
    ].includes(key)) {
      event.preventDefault();
    }

    if (key === "escape") {
      if (gameState === "playing") pauseGame();
      else if (gameState === "paused") resumeGame();
      return;
    }

    if (event.repeat) return;

    keyboard[key] = true;

    if (gameState !== "playing") return;

    if (key === "e") interact();
    if (key === "f") toggleFlashlight();
  });

  window.addEventListener("keyup", event => {
    keyboard[event.key.toLowerCase()] = false;
  });

  window.addEventListener("blur", () => {
    Object.keys(keyboard).forEach(k => keyboard[k] = false);
    Object.keys(mobile).forEach(k => mobile[k] = false);
  });

  // ==================================
  // CANVAS
  // ==================================

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  window.addEventListener("resize", () => {
    if (gameState === "playing" || gameState === "paused") {
      resizeCanvas();
      draw();
    }
  });

  // ==================================
  // COLISÕES
  // ==================================

  function collides(x, y, radius) {
    return walls.some(wall => {
      const closestX = Math.max(wall.x, Math.min(x, wall.x + wall.w));
      const closestY = Math.max(wall.y, Math.min(y, wall.y + wall.h));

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

  // ==================================
  // JOGADOR
  // ==================================

  function updatePlayer(dt) {
    if (hidden) {
      $("status").textContent = "ESCONDIDO";
      running = false;
      return;
    }

    let dx = 0;
    let dy = 0;

    if (keyboard.w || keyboard.arrowup || mobile.up) dy--;
    if (keyboard.s || keyboard.arrowdown || mobile.down) dy++;
    if (keyboard.a || keyboard.arrowleft || mobile.left) dx--;
    if (keyboard.d || keyboard.arrowright || mobile.right) dx++;

    if (!dx && !dy) {
      running = false;
      $("status").textContent = "SILÊNCIO";
      return;
    }

    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;

    player.angle = Math.atan2(dy, dx);

    running = Boolean(keyboard.shift || mobile.run);

    const speed = running ? 230 : player.speed;

    moveEntity(player, dx * speed * dt, dy * speed * dt);

    $("status").textContent = running ? "FAZENDO BARULHO!" : "PASSOS";
  }

  // ==================================
  // CHAVES
  // ==================================

  function updateKeys() {
    keys.forEach(key => {
      if (key.found) return;

      if (Math.hypot(player.x - key.x, player.y - key.y) < 28) {
        key.found = true;
        keysFound++;

        $("keyCounter").textContent = `CHAVES: ${keysFound}/3`;

        showMessage(
          keysFound === 3
            ? "Você encontrou todas as chaves! Vá até a saída!"
            : "Você encontrou uma chave!"
        );
      }
    });
  }

  // ==================================
  // INTERAÇÃO
  // ==================================

  function interact() {
    if (gameState !== "playing") return;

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
        showMessage("Você está escondido. Espere o perigo passar.");
        return;
      }
    }

    for (const challenge of challenges) {
      if (challenge.done) continue;

      if (Math.hypot(player.x - challenge.x, player.y - challenge.y) < 65) {
        challenge.done = true;
        showMessage("Você resolveu um desafio e encontrou uma pista!");
        return;
      }
    }

    showMessage("Não há nada para interagir aqui.");
  }

  function toggleFlashlight() {
    if (gameState !== "playing") return;

    flashlight = !flashlight;
    showMessage(flashlight ? "Lanterna ligada." : "Lanterna desligada.");
  }

  // ==================================
  // PENNYWISE
  // ==================================

  function hasLineOfSight(x1, y1, x2, y2) {
    const distance = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(distance / 12);

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (collides(
        x1 + (x2 - x1) * t,
        y1 + (y2 - y1) * t,
        3
      )) return false;
    }

    return true;
  }

  function updateClown(dt) {
    if (hidden) return;

    const distance = Math.hypot(player.x - clown.x, player.y - clown.y);

    const visible = hasLineOfSight(
      clown.x, clown.y, player.x, player.y
    );

    clown.alert = visible && distance < (running ? 390 : 230);

    let target;

    if (clown.alert) {
      target = player;
    } else {
      target = patrolPoints[clown.patrol];

      if (Math.hypot(clown.x - target.x, clown.y - target.y) < 25) {
        clown.patrol = (clown.patrol + 1) % patrolPoints.length;
      }
    }

    const dx = target.x - clown.x;
    const dy = target.y - clown.y;
    const length = Math.hypot(dx, dy);

    if (length > 1) {
      const speed = clown.alert ? 125 : clown.speed;
      moveEntity(clown, dx / length * speed * dt, dy / length * speed * dt);
    }

    if (distance < 27) finishGame(false);
  }

  // ==================================
  // CÂMERA
  // ==================================

  function updateCamera() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    camera.x = Math.max(0, Math.min(world.width - width, player.x - width / 2));
    camera.y = Math.max(0, Math.min(world.height - height, player.y - height / 2));
  }

  // ==================================
  // DESENHO
  // ==================================

  function drawFloor() {
    ctx.fillStyle = "#382a21";
    ctx.fillRect(0, 0, world.width, world.height);

    for (let y = 25; y < world.height; y += 70) {
      for (let x = 25; x < world.width; x += 110) {
        ctx.fillStyle = ((x / 110 + y / 70) % 2 === 0) ? "#49372a" : "#3e3026";
        ctx.fillRect(x, y, 108, 68);
        ctx.strokeStyle = "#241913";
        ctx.strokeRect(x, y, 108, 68);
      }
    }
  }

  function drawWalls() {
    walls.forEach(wall => {
      ctx.fillStyle = "#211814";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "#100c0a";
      ctx.lineWidth = 3;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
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
    ctx.strokeRect(x, y, w, h);
  }

  function drawFurniture() {
    furniture(90, 90, 150, 70);
    furniture(300, 80, 100, 100);
    furniture(170, 300, 160, 65);
    furniture(650, 90, 210, 120);
    furniture(870, 110, 100, 50);
    furniture(1190, 90, 240, 60);
    furniture(1250, 270, 120, 70);
    furniture(100, 650, 100, 70);
    furniture(440, 680, 120, 65);
    furniture(850, 930, 160, 60);
  }

  function drawHuman(x, y, name, angle = 0) {
    const c = characters[name];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = "rgba(0,0,0,.4)";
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

    ctx.fillStyle = c.skin;
    ctx.fillRect(-4, -23, 8, 7);

    ctx.beginPath();
    ctx.ellipse(0, -29, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(0, -34, 10, Math.PI, Math.PI * 2);
    ctx.fill();

    if (name === "Beverly") {
      ctx.beginPath();
      ctx.ellipse(-10, -27, 5, 17, .2, 0, Math.PI * 2);
      ctx.ellipse(10, -27, 5, 17, -.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#211714";
    ctx.fillRect(-4, -30, 2, 2);
    ctx.fillRect(3, -30, 2, 2);

    ctx.restore();
  }

  function drawClown() {
    ctx.save();
    ctx.translate(clown.x, clown.y);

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

    ctx.fillStyle = "#17100d";
    ctx.fillRect(-5, -30, 3, 3);
    ctx.fillRect(3, -30, 3, 3);

    ctx.fillStyle = "#c32720";
    ctx.beginPath();
    ctx.arc(0, -25, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawObjects() {
    keys.forEach(key => {
      if (key.found) return;

      ctx.save();
      ctx.translate(key.x, key.y);
      ctx.strokeStyle = "#e9b94d";
      ctx.lineWidth = 5;
      ctx.shadowColor = "#ffcb52";
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.arc(-5, 0, 7, 0, Math.PI * 2);
      ctx.moveTo(2, 0);
      ctx.lineTo(20, 0);
      ctx.lineTo(20, 7);
      ctx.stroke();

      ctx.restore();
    });

    hidingSpots.forEach(s => furniture(s.x, s.y, s.w, s.h, "#322017"));

    challenges.forEach(c => {
      if (c.done) return;
      ctx.fillStyle = "#c6a45e";
      ctx.fillRect(c.x - 12, c.y - 12, 24, 24);
      ctx.fillStyle = "#24180f";
      ctx.font = "bold 17px Arial";
      ctx.fillText("!", c.x - 3, c.y + 6);
    });

    ctx.fillStyle = "#26130f";
    ctx.fillRect(exit.x - 25, exit.y - 35, 50, 70);
    ctx.strokeStyle = "#a27a42";
    ctx.lineWidth = 4;
    ctx.strokeRect(exit.x - 25, exit.y - 35, 50, 70);
    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.fillText("SAÍDA", exit.x - 17, exit.y + 52);
  }

  function drawLighting() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.fillStyle = "rgba(0,0,0,.76)";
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

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    drawFloor();
    drawFurniture();
    drawWalls();
    drawObjects();
    drawHuman(player.x, player.y, selectedCharacter, player.angle);
    drawClown();
    drawLighting();

    ctx.restore();
  }

  // ==================================
  // MENSAGENS E FINAL DO JOGO
  // ==================================

  let messageTimer = null;

  function showMessage(text) {
    $("message").textContent = text;
    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
      if (gameState === "playing") {
        $("message").textContent = "Continue explorando a casa...";
      }
    }, 3000);
  }

  function finishGame(won) {
    if (gameState !== "playing") return;

    gameState = "finished";
    stopLoop();

    $("endTitle").textContent = won ? "VOCÊ ESCAPOU!" : "ELE TE ENCONTROU!";
    $("endDescription").textContent = won
      ? "Você conseguiu escapar da casa!"
      : "Pennywise encontrou você. Tente novamente.";

    $("endScreen").classList.remove("hidden");
  }

  // ==================================
  // SAÍDA
  // ==================================

  function checkExit() {
    if (Math.hypot(player.x - exit.x, player.y - exit.y) < 45) {
      if (keysFound === 3) {
        finishGame(true);
      } else {
        showMessage("Você precisa encontrar as três chaves!");
      }
    }
  }

  // ==================================
  // ATUALIZAÇÃO E LOOP
  // ==================================

  function update(dt) {
    updatePlayer(dt);
    updateKeys();
    updateClown(dt);
    updateCamera();
    checkExit();
  }

  function loop(timestamp) {
    animation = null;

    if (gameState !== "playing") return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.04);
    lastTime = timestamp;

    update(dt);

    if (gameState === "playing") {
      draw();
      animation = requestAnimationFrame(loop);
    }
  }

  function startLoop() {
    stopLoop();
    lastTime = performance.now();
    animation = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (animation !== null) {
      cancelAnimationFrame(animation);
      animation = null;
    }
  }

  // ==================================
  // PREPARAR MENU
  // ==================================

  createWorld();
  chooseCharacter("Bill");

  console.log("Jogo carregado. Sistema de botões ativo.");

});
