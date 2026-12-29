"""Check the content files and write the data that the app loads.

Run it with `uv run python -m tools.build`. It stops at the end with a list of all problems.
"""

import hashlib
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urlparse

from tools.pinyin import is_spoken, problems

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
OUT = ROOT / "public" / "data"
AUDIO = CONTENT / "audio"
VOICE = CONTENT / "voice"
STROKES = ROOT / "node_modules" / "hanzi-writer-data"
LANGS = ("en", "ms", "ja")
SECTIONS = ("start", "hsk1", "hsk2", "hsk3", "local", "net", "film")
NO_STROKES = {"粿"}
"""Characters that hanzi-writer-data does not have. The app shows a text for them."""
TONE_SYLLABLES = (
    "ma ba da ta tang ban shu li yu mi hao guo fei xi qi shi zhi jie yi wu lan wen kan xian".split()
)
"""Syllables of the tone quiz. They are in the first download, so the quiz works offline."""
TONES = ("neutral", "casual", "polite", "teasing", "careful")

type Entry = dict[str, object]


def load(path: Path) -> list | dict:
    """Read one JSON file as UTF-8."""
    return json.loads(path.read_text(encoding="utf-8"))


def file_key(zh: str) -> str:
    """Make an ASCII file name from Hanzi, because some tools change other names."""
    return "-".join(f"{ord(c):x}" for c in zh)


def topics() -> list[dict]:
    """Read all topics in the order of the line."""
    return sorted((load(p) for p in (CONTENT / "topics").glob("*.json")), key=lambda t: t["order"])


def hsk(level: int) -> list[Entry]:
    """Read the words that are new at one HSK level."""
    return load(CONTENT / "hsk" / f"{level}.json")


def all_words() -> set[str]:
    """Collect each word. The function `sentences` collects the phrases."""
    words = {w["zh"] for t in topics() for w in t["words"] if not w.get("phrase")}
    words |= {t["zh"] for t in topics()}
    words |= {w["zh"] for level in (1, 2, 3) for w in hsk(level)}
    return words | {s["zh"] for s in load(CONTENT / "slang.json")}


def sentences() -> set[str]:
    """Collect each phrase, each line of a conversation and each slang example."""
    found = {w["zh"] for t in topics() for w in t["words"] if w.get("phrase")}
    found |= {row["zh"] for t in topics() for row in t["talk"]}
    return found | {s["example"]["zh"] for s in load(CONTENT / "slang.json")}


def check_entry(entry: Entry, langs: tuple[str, ...], known: set[str]) -> list[str]:
    """Check the text fields and the Pinyin of one word, phrase or line."""
    zh = str(entry.get("zh", ""))
    found = [f"{zh or entry}: “{k}” is empty" for k in ("zh", "py", *langs) if not entry.get(k)]
    return found + (problems(zh, str(entry["py"]), known) if not found else [])


def check_readings(entries: list[Entry]) -> list[str]:
    """Find a word that has two readings, because a card has one reading only."""
    first: dict[str, str] = {}
    found = []
    for entry in entries:
        zh, py = str(entry["zh"]), str(entry["py"]).lower()
        if first.setdefault(zh, py) != py:
            found.append(f"{zh}: the readings “{first[zh]}” and “{py}” are different")
    return found


def check_slang(rows: list[dict], known: set[str]) -> list[str]:
    """Check the slang words. Each word needs two sources from different sites."""
    found = []
    for row in rows:
        found += check_entry(row, LANGS, known) + check_entry(row["example"], LANGS, known)
        hosts = {urlparse(s).hostname for s in row["sources"] if s.startswith("https://")}
        if len(hosts) < 2:
            found.append(f"{row['zh']}: needs two sources from different sites")
        if row["tone"] not in TONES or row["group"] not in ("local", "net"):
            found.append(f"{row['zh']}: the tone or the group is not valid")
    return found


def check_videos(rows: list[dict], topic_ids: set[str]) -> list[str]:
    """Check the video list, so a wrong value cannot reach the YouTube address."""
    found = []
    for row in rows:
        if not re.fullmatch(r"[\w-]{11}", row["id"], re.ASCII):
            found.append(f"video {row['id']}: the id is not valid")
        if not re.fullmatch(r"(\d+:)?\d{1,2}:\d{2}", row["length"]):
            found.append(f"video {row['id']}: the length is not valid")
        if row["section"] not in SECTIONS or row.get("topic", "tones") not in topic_ids:
            found.append(f"video {row['id']}: the section or the topic does not exist")
    if len({row["id"] for row in rows}) != len(rows):
        found.append("a video is in the list two times")
    return found


def recordings() -> dict[str, bytes]:
    """Read the recording of each word and sentence. Mr. Chen is first, a human recording is second."""
    data, index = (VOICE / "voice.bin").read_bytes(), load(VOICE / "index.json")
    found = {zh: data[start : start + size] for zh, (start, size) in index.items()}
    for zh in all_words() - found.keys():
        path = AUDIO / "w" / f"{file_key(zh)}.mp3"
        if path.exists():
            found[zh] = path.read_bytes()
    return found


def write_audio(core: set[str], hsk2: set[str], hsk3: set[str]) -> None:
    """Join the recordings into four packs, and write an index.

    One pack is one download. Many small downloads often fail on a train.
    The index gives the pack, the first byte and the length of each recording.
    """
    index: dict[str, dict] = {"w": {}, "s": {}, "packs": {}}
    tones = {f"{s}{n}" for s in TONE_SYLLABLES for n in range(1, 5)}
    syllables = {p.stem: p.read_bytes() for p in sorted((AUDIO / "s").glob("*.mp3"))}
    voice = recordings()
    packs: dict[str, list[tuple[str, str, bytes]]] = {"core": [], "hsk2": [], "hsk3": [], "syllables": []}
    for name, words in (("core", core), ("hsk2", hsk2 - core), ("hsk3", hsk3 - hsk2 - core)):
        packs[name] += [("w", zh, voice[zh]) for zh in sorted(words) if zh in voice]
        silent = sorted(words - voice.keys())
        if silent:
            print(f"  {name}: the device voice says {len(silent)} texts: {' '.join(silent)}")
    for key, sound in syllables.items():
        packs["core" if key in tones else "syllables"].append(("s", key, sound))
    for name, rows in packs.items():
        data = bytearray()
        for kind, key, sound in rows:
            index[kind][key] = [name, len(data), len(sound)]
            data += sound
        (OUT / f"audio-{name}.bin").write_bytes(data)
        # The version goes into the address, so an old pack never plays with a new index.
        index["packs"][name] = {"version": hashlib.sha256(data).hexdigest()[:10], "bytes": len(data)}
        print(f"  audio-{name}.bin: {len(rows)} recordings, {len(data) / 1e6:.1f} MB")
    write("audio.json", index)


def write(name: str, data: object) -> None:
    """Write compact JSON for the app."""
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (OUT / name).write_text(text, encoding="utf-8")
    print(f"  {name}: {len(text.encode()) / 1000:.0f} kB")


def write_strokes(name: str, chars: set[str]) -> list[str]:
    """Write one file with the stroke order of many characters. Return the missing ones."""
    found = {c: load(STROKES / f"{c}.json") for c in sorted(chars) if (STROKES / f"{c}.json").exists()}
    # `radStrokes` is not used in the app.
    write(name, {c: {"strokes": d["strokes"], "medians": d["medians"]} for c, d in found.items()})
    return sorted(chars - found.keys())


def hanzi(entries: list[Entry]) -> set[str]:
    """Collect the characters that can have a stroke order. Digits have none."""
    return {c for e in entries for c in str(e["zh"]) if is_spoken(c) and not c.isdigit()}


def main() -> None:
    """Check everything first, then write. Wrong content never reaches the app."""
    known = {p.stem.rstrip("12345") for p in (AUDIO / "s").glob("*.mp3")}
    lines, slang, videos = topics(), load(CONTENT / "slang.json"), load(CONTENT / "videos.json")
    levels = {level: hsk(level) for level in (1, 2, 3)}
    words = [w for t in lines for w in t["words"]]
    found = [] if known else ["No syllable audio. Run `uv run python -m tools.fetch_audio` first."]
    for entry in [*lines, *words, *(row for t in lines for row in t["talk"]), *levels[1]]:
        found += check_entry(entry, LANGS, known)
    for entry in [*levels[2], *levels[3]]:
        found += check_entry(entry, ("en",), known)
    found += check_readings([*words, *levels[1], *levels[2], *levels[3], *slang])
    found += check_slang(slang, known) + check_videos(videos, {t["id"] for t in lines})
    if [t["order"] for t in lines] != list(range(1, len(lines) + 1)):
        found.append("the topic orders must be 1, 2, 3 and so on")
    if found:
        raise SystemExit(f"{len(found)} problems:\n" + "\n".join(found))

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    write("topics.json", lines)
    for level, rows in levels.items():
        write(f"hsk{level}.json", rows)
    write("slang.json", slang)
    write("videos.json", videos)
    first = [*lines, *words, *levels[1], *slang]
    names = [{str(w["zh"]) for w in rows} for rows in (first, levels[2], levels[3])]
    write_audio(names[0] | sentences(), *names[1:])
    core = hanzi(first)
    missing = write_strokes("strokes1.json", core)
    missing += write_strokes("strokes2.json", hanzi(levels[2]) - core)
    missing += write_strokes("strokes3.json", hanzi(levels[3]) - hanzi(levels[2]) - core)
    if set(missing) - NO_STROKES:
        raise SystemExit(f"No stroke order for: {' '.join(missing)}")
    counted = [*words, *levels[1], *levels[2], *levels[3]]
    print(
        f"{len(lines)} topics, {len({w['zh'] for w in counted})} words and phrases, {len(slang)} slang words"
    )


if __name__ == "__main__":
    main()
