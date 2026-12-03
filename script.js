
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>IT - A Casa do Terror</title>
  <link rel="stylesheet" href="./style.css">
  <script src="./game.js" defer></script>
</head>
<body>

  <section id="menu" class="screen">
    <div class="panel">
      <p class="subtitle">WELCOME TO DERRY</p>
      <h1>IT</h1>
      <h2>A CASA DO TERROR</h2>
      <p>Escolha seu personagem e escape da casa sem ser encontrado.</p>

      <h3>ESCOLHA SEU PERSONAGEM</h3>

      <div class="character-grid" id="characterGrid">
        <button type="button" class="character selected" data-character="Bill" aria-pressed="true">
          <span class="portrait bill"></span><span>Bill</span>
        </button>
        <button type="button" class="character" data-character="Beverly" aria-pressed="false">
          <span class="portrait beverly"></span><span>Beverly</span>
        </button>
        <button type="button" class="character" data-character="Ben" aria-pressed="false">
          <span class="portrait ben"></span><span>Ben</span>
        </button>
        <button type="button" class="character" data-character="Richie" aria-pressed="false">
          <span class="portrait richie"></span><span>Richie</span>
        </button>
        <button type="button" class="character" data-character="Eddie" aria-pressed="false">
          <span class="portrait eddie"></span><span>Eddie</span>
        </button>
        <button type="button" class="character" data-character="Mike" aria-pressed="false">
          <span class="portrait mike"></span><span>Mike</span>
        </button>
        <button type="button" class="character" data-character="Stanley" aria-pressed="false">
          <span class="portrait stanley"></span><span>Stanley</span>
        </button>
      </div>

      <p id="selectedLabel">Personagem escolhido: Bill</p>
      <button type="button" class="main-button" data-action="start">COMEÇAR JOGO</button>
      <p class="warning">ELE ESTÁ ESPERANDO POR VOCÊ.</p>
    </div>
  </section>

  <section id="gameScreen" class="screen hidden">
    <header class="hud">
      <div>
        <strong>IT: A CASA DO TERROR</strong>
        <small id="playerLabel">Personagem: Bill</small>
      </div>
      <div class="stats">
        <span id="keyCounter">CHAVES: 0/3</span>
        <span id="status">SILÊNCIO</span>
      </div>
    </header>

    <main class="game-area">
      <canvas id="gameCanvas"></canvas>
      <div id="message" class="message">Encontre as três chaves!</div>

      <div id="pauseScreen" class="overlay hidden">
        <div class="overlay-panel">
          <h2>JOGO PAUSADO</h2>
          <button type="button" class="main-button" data-action="resume">CONTINUAR</button>
          <button type="button" class="secondary-button" data-action="restart">REINICIAR</button>
          <button type="button" class="secondary-button" data-action="menu">MENU PRINCIPAL</button>
        </div>
      </div>

      <div id="endScreen" class="overlay hidden">
        <div class="overlay-panel">
          <h2 id="endTitle">FIM DE JOGO</h2>
          <p id="endDescription"></p>
          <button type="button" class="main-button" data-action="restart">JOGAR NOVAMENTE</button>
          <button type="button" class="secondary-button" data-action="menu">MENU PRINCIPAL</button>
        </div>
      </div>

      <div class="mobile-controls">
        <div class="dpad">
          <button type="button" data-move="up">▲</button>
          <div>
            <button type="button" data-move="left">◀</button>
            <button type="button" data-move="down">▼</button>
            <button type="button" data-move="right">▶</button>
          </div>
        </div>
        <div class="action-pad">
          <button type="button" data-action="run">CORRER</button>
          <button type="button" data-action="interact">INTERAGIR</button>
          <button type="button" data-action="light">LANTERNA</button>
        </div>
      </div>
    </main>

    <footer class="game-footer">
      <span>WASD / SETAS: ANDAR</span>
      <span>SHIFT: CORRER</span>
      <span>E: INTERAGIR</span>
      <span>F: LANTERNA</span>
      <button type="button" data-action="pause">PAUSAR</button>
    </footer>
  </section>

</body>
</html>
