import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEIGHT,
  WIDTH,
  clearLines,
  collides,
  createBoard,
  createGame,
  createPiece,
  hardDrop,
  move,
  rotate,
  startGame,
} from '../src/tetris/static/engine.mjs';

test('board is 10 columns by 20 rows', () => {
  const board = createBoard();
  assert.equal(board.length, HEIGHT);
  assert.ok(board.every((row) => row.length === WIDTH));
});

test('all seven tetrominoes spawn and have four cells', () => {
  for (const kind of ['I', 'O', 'T', 'S', 'Z', 'J', 'L']) {
    const piece = createPiece(kind);
    assert.equal(piece.matrix.flat().filter(Boolean).length, 4, kind);
  }
});

test('collision detects walls, floor, and locked cells', () => {
  const board = createBoard();
  const piece = createPiece('O');
  assert.equal(collides(board, { ...piece, x: -2 }), true);
  assert.equal(collides(board, { ...piece, y: HEIGHT - 1 }), true);
  board[1][piece.x + 1] = 'T';
  assert.equal(collides(board, piece), true);
});

test('rotation preserves four cells and finds a collision-free wall kick', () => {
  const board = createBoard();
  const piece = createPiece('T', -1);
  const rotated = rotate(piece, board);
  assert.equal(rotated.matrix.flat().filter(Boolean).length, 4);
  assert.equal(collides(board, rotated), false);
});

test('a completed line clears, shifts rows, and scores by simultaneous lines', () => {
  const board = createBoard();
  board[HEIGHT - 1] = Array(WIDTH).fill('I');
  board[HEIGHT - 2] = Array(WIDTH).fill('T');
  const result = clearLines(board, 2);
  assert.equal(result.cleared, 2);
  assert.equal(result.score, 600);
  assert.ok(result.board[0].every((cell) => cell === null));
  assert.ok(result.board.slice(-2).every((row) => row.every((cell) => cell === null)));
});

test('start and hard drop progress game state and lock the active piece', () => {
  const game = createGame();
  assert.equal(game.state, 'start');
  startGame(game, () => 0);
  assert.equal(game.state, 'playing');
  const kind = game.current.kind;
  hardDrop(game);
  assert.ok(game.board.some((row) => row.includes(kind)));
  assert.ok(game.score > 0);
});

test('move refuses a colliding position without changing the piece', () => {
  const game = createGame();
  startGame(game, () => 0);
  game.current.x = 0;
  const before = game.current.x;
  move(game, -1, 0);
  assert.equal(game.current.x, before);
});
