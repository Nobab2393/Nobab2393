"""The film must obey STYLE.md on every frame, not just in the README.

Before this test existed, `cel.py` had all the right helpers and no film called
any of them: every frame was one flat tone with a rim light. These checks are the
ones that would have caught that.
"""

import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "ticket"))

import cel  # noqa: E402
import tkt_char as ch  # noqa: E402


def _frame(module, t):
    return module.render_frame(t)


@pytest.fixture(scope="module")
def films():
    import film
    import film2
    import film3
    return [film, film2, film3]


def test_palette_stays_within_budget(films):
    """STYLE.md §2: 8-14 colours per frame."""
    probes = [(0, 3.0), (0, 60.0), (1, 5.0), (1, 82.0), (2, 22.0), (2, 122.0)]
    for idx, t in probes:
        a = cel.audit(_frame(films[idx], t))
        assert a["colours"] <= 14, (
            f"film{idx + 1} @ {t}s uses {a['colours']} colours (budget 14)")


def test_warm_is_rationed(films):
    """STYLE.md §3: warm fills roughly 10 % at most, and only as the accent."""
    probes = [(0, 3.0), (1, 5.0), (2, 122.0)]
    for idx, t in probes:
        a = cel.audit(_frame(films[idx], t))
        assert a["warm_share"] < 0.10, (
            f"film{idx + 1} @ {t}s is {a['warm_share']:.1%} warm")


def test_figure_has_two_tones():
    """A silhouette with one tone is a cut-out, not a cel drawing."""
    m = ch.echo_mask(540, 1500, 1.0)
    term = ch._terminator(m)
    band = term.histogram()[255]          # pixels that are in the shadow band
    # the band must be a real shape, not a hairline of anti-aliasing
    assert band > 0.01 * m.width * m.height, f"terminator band is only {band} px"
    # and the figure must still be mostly base tone, or the shadow has eaten it
    solid = m.histogram()[255]
    assert band < 0.75 * solid


def test_shadow_tone_is_darker_than_body():
    """The two tones must be a value step, not a hue change."""
    body = (6, 18, 26)
    dark = ch._sink(body)
    assert sum(dark) < sum(body), f"shadow {dark} is not darker than body {body}"
    # a cel shadow is a step, not a black hole: still clearly the same surface
    assert sum(dark) > 0.25 * sum(body)
