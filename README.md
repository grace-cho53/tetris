# BLOCK//FALL — Tetris

A single-page, Canvas-rendered Tetris game with keyboard/touch controls and a small FastAPI server.

## Run

```sh
cd /home/kilroy/prj/tetris
uv run tetris
```

Open http://127.0.0.1:8000. To run in development mode with reload:

```sh
uv run uvicorn tetris_app:app --reload
```

## Controls

- ← / →: move; ↑ or X: rotate clockwise; Z: rotate counter-clockwise
- ↓: soft drop; Space: hard drop
- C / Shift: hold; P / Esc: pause; R: restart

The high score is stored in browser localStorage and can be synchronized to the server API. The server-side score is in memory and resets when the server restarts.
