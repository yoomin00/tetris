import {
  HEIGHT,
  WIDTH,
  collides,
  createGame,
  createPiece,
  gravityInterval,
  hardDrop,
  move,
  rotateCurrent,
  softDrop,
  startGame,
  tick,
  togglePause,
} from './engine.mjs';

const boardCanvas = document.querySelector('#board');
const boardContext = boardCanvas.getContext('2d');
const nextCanvas = document.querySelector('#next');
const nextContext = nextCanvas.getContext('2d');
const overlay = document.querySelector('#overlay');
const overlayEyebrow = document.querySelector('#overlay-eyebrow');
const overlayTitle = document.querySelector('#overlay-title');
const overlayCopy = document.querySelector('#overlay-copy');
const startButton = document.querySelector('#start-button');
const pauseButton = document.querySelector('#pause-button');
const game = createGame();
const colors = {
  I: '#59d9dc', O: '#f3c969', T: '#bd8aff', S: '#7adbb1',
  Z: '#ff7e83', J: '#76a9ff', L: '#ffac70',
};

let lastFrame = 0;
let dropElapsed = 0;
let cellSize = boardCanvas.width / WIDTH;

function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const rectangle = boardCanvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rectangle.width * ratio));
  const height = Math.max(1, Math.round(rectangle.height * ratio));
  if (boardCanvas.width !== width || boardCanvas.height !== height) {
    boardCanvas.width = width;
    boardCanvas.height = height;
  }
  boardContext.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
  cellSize = 1;
}

function paintCell(context, x, y, kind, size = 1, ghost = false) {
  const color = colors[kind];
  context.save();
  if (ghost) {
    context.globalAlpha = 0.27;
    context.strokeStyle = color;
    context.lineWidth = 0.055;
    context.strokeRect(x + 0.1, y + 0.1, size - 0.2, size - 0.2);
  } else {
    context.fillStyle = color;
    context.globalAlpha = 0.92;
    context.beginPath();
    context.roundRect(x + 0.055, y + 0.055, size - 0.11, size - 0.11, size * 0.12);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,.25)';
    context.fillRect(x + 0.15, y + 0.13, Math.max(0.08, size - 0.3), 0.045);
  }
  context.restore();
}

function drawBoard() {
  const context = boardContext;
  fitCanvas();
  context.clearRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = '#11151e';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = 'rgba(173,190,216,.055)';
  context.lineWidth = 0.018;
  for (let x = 0; x <= WIDTH; x += 1) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, HEIGHT);
    context.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 1) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(WIDTH, y);
    context.stroke();
  }

  game.board.forEach((row, y) => row.forEach((kind, x) => {
    if (kind) paintCell(context, x, y, kind);
  }));

  if (game.current) {
    let ghostY = game.current.y;
    while (!collides(game.board, { ...game.current, y: ghostY + 1 })) ghostY += 1;
    game.current.matrix.forEach((row, y) => row.forEach((filled, x) => {
      if (!filled) return;
      const boardY = ghostY + y;
      if (boardY >= 0) paintCell(context, game.current.x + x, boardY, game.current.kind, 1, true);
    }));
    game.current.matrix.forEach((row, y) => row.forEach((filled, x) => {
      if (filled && game.current.y + y >= 0) {
        paintCell(context, game.current.x + x, game.current.y + y, game.current.kind);
      }
    }));
  }
  cellSize = boardCanvas.clientWidth / WIDTH;
}

function drawNext() {
  const context = nextContext;
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(nextCanvas.clientWidth * ratio);
  const height = Math.round(nextCanvas.clientHeight * ratio);
  if (nextCanvas.width !== width || nextCanvas.height !== height) {
    nextCanvas.width = width;
    nextCanvas.height = height;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, nextCanvas.clientWidth, nextCanvas.clientHeight);
  if (!game.next) return;
  const matrix = createPiece(game.next).matrix;
  let minX = 4; let maxX = -1; let minY = 4; let maxY = -1;
  matrix.forEach((row, y) => row.forEach((filled, x) => {
    if (filled) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }));
  const unit = 21;
  const pieceWidth = (maxX - minX + 1) * unit;
  const pieceHeight = (maxY - minY + 1) * unit;
  const offsetX = (nextCanvas.clientWidth - pieceWidth) / 2 - minX * unit;
  const offsetY = (nextCanvas.clientHeight - pieceHeight) / 2 - minY * unit;
  matrix.forEach((row, y) => row.forEach((filled, x) => {
    if (filled) paintCell(context, offsetX + x * unit, offsetY + y * unit, game.nextKind, unit);
  }));
}

function showOverlay() {
  const content = {
    start: ['READY WHEN YOU ARE', 'Take your<br><span>first turn.</span>', 'Clear lines, chase a high score, and stay in the flow.', 'START GAME'],
    paused: ['TAKE A BREATHER', 'Pause the<br><span>fall.</span>', 'Your board is right where you left it.', 'RESUME GAME'],
    gameover: ['RUN COMPLETE', 'That was a<br><span>good run.</span>', `Final score: ${game.score.toLocaleString()}. Ready for another?`, 'PLAY AGAIN'],
  }[game.state];
  if (!content) {
    overlay.classList.add('is-hidden');
    return;
  }
  [overlayEyebrow.textContent, overlayTitle.innerHTML, overlayCopy.textContent, startButton.firstChild.textContent] = content;
  overlay.classList.remove('is-hidden');
}

function updateStats() {
  document.querySelector('#score').textContent = String(game.score).padStart(6, '0');
  document.querySelector('#level').textContent = String(game.level).padStart(2, '0');
  document.querySelector('#lines').textContent = String(game.lines).padStart(2, '0');
  pauseButton.disabled = !['playing', 'paused'].includes(game.state);
  pauseButton.innerHTML = game.state === 'paused'
    ? '<span>▶</span> RESUME GAME <kbd>P</kbd>'
    : '<span>Ⅱ</span> PAUSE GAME <kbd>P</kbd>';
}

function render() {
  drawBoard();
  drawNext();
  showOverlay();
  updateStats();
}

function startOrResume() {
  if (game.state === 'start' || game.state === 'gameover') {
    startGame(game);
    dropElapsed = 0;
  } else if (game.state === 'paused') {
    togglePause(game);
  }
  render();
}

function pause() {
  if (game.state === 'playing' || game.state === 'paused') togglePause(game);
  render();
}

function handleAction(action) {
  if (game.state !== 'playing') return;
  if (action === 'left') move(game, -1, 0);
  else if (action === 'right') move(game, 1, 0);
  else if (action === 'down') softDrop(game);
  else if (action === 'rotate') rotateCurrent(game);
  else if (action === 'drop') hardDrop(game);
  render();
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  const keys = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'escape'];
  if (keys.includes(key) || ['a', 'd', 's', 'w', 'x', 'p'].includes(key)) event.preventDefault();
  if (key === 'p' || key === 'escape') {
    if (game.state === 'start' || game.state === 'gameover') return;
    pause();
    return;
  }
  if (game.state === 'start' || game.state === 'gameover') {
    if (key === 'enter' || key === ' ') startOrResume();
    return;
  }
  if (game.state === 'paused') {
    if (key === 'enter' || key === ' ') startOrResume();
    return;
  }
  if (key === 'arrowleft' || key === 'a') handleAction('left');
  else if (key === 'arrowright' || key === 'd') handleAction('right');
  else if (key === 'arrowup' || key === 'w' || key === 'x') handleAction('rotate');
  else if (key === 'arrowdown' || key === 's') handleAction('down');
  else if (key === ' ') handleAction('drop');
}

function frame(timestamp) {
  if (game.state === 'playing') {
    if (!lastFrame) lastFrame = timestamp;
    dropElapsed += timestamp - lastFrame;
    if (dropElapsed >= gravityInterval(game.level)) {
      dropElapsed %= gravityInterval(game.level);
      tick(game);
      render();
    }
  } else {
    dropElapsed = 0;
  }
  lastFrame = timestamp;
  requestAnimationFrame(frame);
}

startButton.addEventListener('click', startOrResume);
pauseButton.addEventListener('click', pause);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('resize', render);
document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => handleAction(button.dataset.action));
});

render();
requestAnimationFrame(frame);
