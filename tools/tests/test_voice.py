from array import array
from math import pi, sin

import pytest

from tools import build, make_voice

RATE = make_voice.RATE


def beep(seconds, level=8000):
    return array("h", (int(level * sin(2 * pi * 220 * i / RATE)) for i in range(int(seconds * RATE))))


def silence(seconds):
    return array("h", bytes(2 * int(seconds * RATE)))


def times(rows):
    """Write the answer of the service from rows of (start, end)."""
    return {
        "character_start_times_seconds": [a for a, _ in rows],
        "character_end_times_seconds": [b for _, b in rows],
    }


def test_split_cuts_a_list_at_the_pauses():
    sound = beep(0.4) + silence(0.3) + beep(0.6) + silence(0.2)
    parts = make_voice.split(sound, times([(0, 0.4), (0.4, 0.7), (0.7, 1.3), (1.3, 1.5)]), ["水", "茶"])
    assert len(parts["水"]) / RATE == pytest.approx(0.5, abs=0.03)
    assert len(parts["茶"]) / RATE == pytest.approx(0.75, abs=0.03)


def test_split_leaves_out_words_without_a_pause():
    sound = beep(1.0) + silence(0.3) + beep(0.5) + silence(0.2)
    rows = [(0, 0.4), (0.4, 0.5), (0.5, 1.0), (1.0, 1.3), (1.3, 1.8), (1.8, 2.0)]
    assert list(make_voice.split(sound, times(rows), ["水", "茶", "人"])) == ["人"]


def test_trim_gives_all_recordings_the_same_level():
    quiet, loud = (make_voice.trim(silence(0.2) + beep(0.5, level)) for level in (900, 20000))
    assert max(quiet) == pytest.approx(max(loud), rel=0.05)
    assert max(loud) <= make_voice.PEAK


def test_each_voice_recording_is_complete_and_in_use():
    size = (build.VOICE / "voice.bin").stat().st_size
    index = build.load(build.VOICE / "index.json")
    end = 0
    for start, length in index.values():
        assert start == end and length > 1000
        end += length
    assert end == size
    assert index.keys() <= build.all_words() | build.sentences()
