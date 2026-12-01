from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

app = FastAPI(title="Tetris", docs_url=None, redoc_url=None)
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")
_high_score = 0


class ScoreSubmission(BaseModel):
    score: int = Field(ge=0, le=2_147_483_647)


@app.get("/", response_class=HTMLResponse)
def home() -> str:
    return (Path(__file__).parent / "static" / "index.html").read_text(encoding="utf-8")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/high-score")
def save_high_score(submission: ScoreSubmission) -> dict[str, int]:
    global _high_score
    _high_score = max(_high_score, submission.score)
    return {"score": _high_score}


@app.get("/api/high-score")
def get_high_score() -> dict[str, int]:
    return {"score": _high_score}


def main() -> None:
    import uvicorn

    uvicorn.run("tetris_app:app", host="127.0.0.1", port=8000, reload=False)
