export const WIDTH = 10;
export const HEIGHT = 20;

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [0, 0, 0, 0],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 0],
  ],
  T: [
    [0, 0, 0, 0],
    [1, 1, 1, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 0],
  ],
  S: [
    [0, 0, 0, 0],
    [0, 1, 1, 0],
    [1, 1, 0, 0],
    [0, 0, 0, 0],
  ],
  Z: [
    [0, 0, 0, 0],
    [1, 1, 0, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [0, 0, 0, 0],
    [1, 0, 0, 0],
    [1, 1, 1, 0],
    [0, 0, 0, 0],
  ],
  L: [
    [0, 0, 0, 0],
    [0, 0, 1, 0],
    [1, 1, 1, 0],
    [0, 0, 0, 0],
  ],
};

const KINDS = Object.keys(SHAPES);
const LINE_SCORES = [0, 100, 300, 500, 800];

export function createBoard() {
  return Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null));
}

export function createGame() {
  return {
    state: 'start',
    board: createBoard(),
    current: null,
    next: null,
    score: 0,
    lines: 0,
    level: 1,
  };
}

export function createPiece(kind, x = 3, y = 0) {
  if (!SHAPES[kind]) throw new RangeError(`Unknown tetromino: ${kind}`);
  return {
    kind,
    matrix: SHAPES[kind].map((row) => [...row]),
    x,
    y,
  };
}

function randomKind(random) {
  return KINDS[Math.floor(random() * KINDS.length)];
}

function spawn(game, kind) {
  game.current = createPiece(kind);
  if (collides(game.board, game.current)) {
    game.current = null;
    game.state = 'gameover';
  }
}

export function startGame(game, random = Math.random) {
  game.board = createBoard();
  game.score = 0;
  game.lines = 0;
  game.level = 1;
  game.next = randomKind(random);
  game.state = 'playing';
  spawn(game, randomKind(random));
  return game;
}

export function collides(board, piece) {
  for (let row = 0; row < piece.matrix.length; row += 1) {
    for (let column = 0; column < piece.matrix[row].length; column += 1) {
      if (!piece.matrix[row][column]) continue;
      const x = piece.x + column;
      const y = piece.y + row;
      if (x < 0 || x >= WIDTH || y >= HEIGHT) return true;
      if (y >= 0 && board[y][x] !== null) return true;
    }
  }
  return false;
}

export function move(game, dx, dy) {
  if (game.state !== 'playing' || !game.current) return false;
  const candidate = { ...game.current, x: game.current.x + dx, y: game.current.y + dy };
  if (collides(game.board, candidate)) return false;
  game.current = candidate;
  return true;
}

export function rotate(piece, board = createBoard()) {
  const matrix = piece.matrix.map((_, row) =>
    piece.matrix.map((line) => line[row]).reverse(),
  );
  for (const offset of [0, -1, 1, -2, 2]) {
    const candidate = { ...piece, matrix, x: piece.x + offset };
    if (!collides(board, candidate)) return candidate;
  }
  return piece;
}

export function rotateCurrent(game) {
  if (game.state !== 'playing' || !game.current) return false;
  const rotated = rotate(game.current, game.board);
  const changed = rotated !== game.current;
  game.current = rotated;
  return changed;
}

export function clearLines(board, level = 1) {
  const remaining = board.filter((row) => !row.every(Boolean));
  const cleared = HEIGHT - remaining.length;
  const emptyRows = Array.from({ length: cleared }, () => Array(WIDTH).fill(null));
  return {
    board: [...emptyRows, ...remaining],
    cleared,
    score: (LINE_SCORES[cleared] ?? 0) * level,
  };
}

function lockPiece(game, random) {
  for (let row = 0; row < game.current.matrix.length; row += 1) {
    for (let column = 0; column < game.current.matrix[row].length; column += 1) {
      if (!game.current.matrix[row][column]) continue;
      const x = game.current.x + column;
      const y = game.current.y + row;
      if (y < 0) {
        game.state = 'gameover';
        game.current = null;
        return;
      }
      game.board[y][x] = game.current.kind;
    }
  }

  const result = clearLines(game.board, game.level);
  game.board = result.board;
  game.score += result.score;
  game.lines += result.cleared;
  game.level = Math.floor(game.lines / 10) + 1;

  const nextKind = game.next;
  game.next = randomKind(random);
  spawn(game, nextKind);
}

export function tick(game, random = Math.random) {
  if (game.state !== 'playing' || !game.current) return;
  if (!move(game, 0, 1)) lockPiece(game, random);
}

export function softDrop(game, random = Math.random) {
  if (move(game, 0, 1)) {
    game.score += 1;
    return true;
  }
  if (game.state === 'playing') lockPiece(game, random);
  return false;
}

export function hardDrop(game, random = Math.random) {
  if (game.state !== 'playing' || !game.current) return 0;
  let distance = 0;
  while (move(game, 0, 1)) distance += 1;
  game.score += distance * 2;
  lockPiece(game, random);
  return distance;
}

export function togglePause(game) {
  if (game.state === 'playing') game.state = 'paused';
  else if (game.state === 'paused') game.state = 'playing';
  return game.state;
}

export function gravityInterval(level) {
  return Math.max(1000 - (level - 1) * 80, 100);
}

export function kinds() {
  return [...KINDS];
}
