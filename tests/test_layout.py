from pathlib import Path


STATIC = Path(__file__).parents[1] / "src" / "tetris_app" / "static"


def test_hold_panel_explains_that_piece_can_be_stored_and_reused():
    html = (STATIC / "index.html").read_text(encoding="utf-8")
    assert "블록 보관" in html
    assert 'id="hold-help-button"' in html
    assert "hold-hint" not in html
    assert "C</kbd> / <kbd>SHIFT</kbd>" in html


def test_next_preview_canvas_is_constrained_to_its_box():
    css = (STATIC / "style.css").read_text(encoding="utf-8")
    assert ".next-box{height:160px}" in css
    assert ".next-box canvas{width:auto;height:auto;max-width:100%;max-height:100%}" in css
