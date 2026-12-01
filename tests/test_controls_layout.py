from pathlib import Path


STATIC = Path(__file__).parents[1] / "src" / "tetris_app" / "static"


def test_hold_panel_has_controls_button_instead_of_explanatory_copy():
    html = (STATIC / "index.html").read_text(encoding="utf-8")
    assert "hold-hint" not in html
    assert 'id="hold-help-button"' in html
    assert "조작법" in html


def test_left_panel_has_pause_button_below_restart():
    html = (STATIC / "index.html").read_text(encoding="utf-8")
    restart = html.index('id="restart-button"')
    pause = html.index('id="pause-button"')
    assert pause > restart
    js = (STATIC / "game.js").read_text(encoding="utf-8")
    assert "$('#pause-button').addEventListener('click', () => action('pause'))" in js
