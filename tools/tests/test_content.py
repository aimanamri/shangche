import pytest

from tools import build
from tools.pinyin import problems, split_tone

KNOWN = {"ka", "fei", "nv", "er", "na"}


@pytest.mark.parametrize(
    ("syllable", "expected"),
    [
        ("mā", ("ma", 1)),
        ("nǚ", ("nv", 3)),
        ("lǜ", ("lv", 4)),
        ("ma", ("ma", 5)),
        ("Mǎ", ("ma", 3)),
        ("ér", ("er", 2)),
    ],
)
def test_split_tone(syllable, expected):
    assert split_tone(syllable) == expected


def test_correct_entry_has_no_problem():
    assert problems("咖啡", "kā fēi", KNOWN) == []
    assert problems("哪儿？", "nǎ r", KNOWN) == []


def test_missing_syllable_is_found():
    assert len(problems("咖啡", "kāfēi", set())) == 1


def test_wrong_spelling_is_found():
    assert problems("咖啡", "kā fie", KNOWN) == ["咖啡: “fie” is not a Pinyin syllable"]


def test_two_readings_are_found():
    rows = [{"zh": "银行", "py": "yín háng"}, {"zh": "银行", "py": "yín xíng"}]
    assert len(build.check_readings(rows)) == 1


def test_slang_needs_two_sites():
    row = {k: "x" for k in ("en", "ms", "ja")} | {
        "zh": "咖啡",
        "py": "kā fēi",
        "tone": "casual",
        "group": "net",
    }
    row["example"] = {k: v for k, v in row.items() if k not in ("tone", "group")}
    same = ["https://a.org/1", "https://a.org/2"]
    assert len(build.check_slang([row | {"sources": same}], KNOWN)) == 1
    assert build.check_slang([row | {"sources": ["https://a.org/1", "https://b.org/1"]}], KNOWN) == []


def test_video_id_cannot_hold_code():
    row = {"id": '"><script>x', "length": "1:23", "section": "start"}
    assert len(build.check_videos([row], {"tones"})) == 1


def test_file_key_is_ascii():
    assert build.file_key("咖啡") == "5496-5561"


def test_each_topic_has_15_to_30_entries():
    # The tone station teaches sounds, so it is shorter.
    sizes = {t["id"]: len(t["words"]) for t in build.topics() if t["id"] != "tones"}
    assert len(sizes) == 17
    assert all(15 <= n <= 30 for n in sizes.values()), sizes


def test_hsk_levels_do_not_overlap():
    seen = [w["zh"] for level in (1, 2, 3) for w in build.hsk(level)]
    assert len(seen) == len(set(seen)) == 978
