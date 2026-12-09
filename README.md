# STACK — Tetris

A responsive, single-page Tetris game served by a small Python 3.12 standard-library HTTP server. The board, controls, score, and overlays run entirely in the browser; gameplay never reloads the page.

## Run locally

From `~/prj/tetris`:

```sh
uv sync
uv run tetris
```

Open http://127.0.0.1:8000. Stop the server with Ctrl+C. The project pins CPython 3.12 through `.python-version` and `requires-python`; `uv sync` creates `.venv`.

For development, run the automated checks with:

```sh
uv run pytest
node --test tests/engine.test.mjs
```

## Controls

- Move: Left/Right or A/D
- Rotate: Up, W, or X
- Soft drop: Down or S
- Hard drop: Space
- Pause/resume: P or Escape
- On touch screens, use the on-screen buttons

## Structure

- `src/tetris/server.py` — local static-file server and SPA route fallback.
- `src/tetris/static/index.html` — single-page game layout and accessible controls.
- `src/tetris/static/styles.css` — responsive arcade-style layout and touch controls.
- `src/tetris/static/engine.mjs` — gameplay rules: board, pieces, collision, rotation, line clears, score, gravity, and state transitions.
- `src/tetris/static/app.mjs` — canvas rendering, keyboard/touch input, UI updates, and `requestAnimationFrame` loop.
- `tests/engine.test.mjs` — game-rule and collision tests using Node's built-in test runner.
- `tests/test_server.py` — HTTP smoke test for the SPA fallback and static assets.
