"""Make the recordings of words and sentences with the ElevenLabs voice "Mr. Chen".

Run this after you add words: `uv run python -m tools.make_voice`
Make some recordings again: `uv run python -m tools.make_voice 咖啡 朋友`
It needs ffmpeg and the variable ELEVENLABS_API_KEY. It uses characters of your ElevenLabs plan.

The recordings go into one joined file. The ElevenLabs terms do not allow single audio files in public.
"""

import base64
import hashlib
import json
import os
import random
import subprocess
import sys
import urllib.request
from array import array
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

from tools.build import CONTENT, ROOT, all_words, file_key, load, sentences

VOICE = "cwzmKSYMCC9Aym1ymCnt"
"""Mr. Chen - Trustworthy Chinese Narrator, Beijing Mandarin."""
MODEL = "eleven_v3"
"""The best model in a small test. In the full set, one take gave about 75% clear single characters."""
CLIPS = ROOT / ".cache" / "voice"
"""Single recordings. Git ignores this folder."""
ANSWERS = ROOT / ".cache" / "elevenlabs"
"""Answers of the service, so that a new cut of the same list costs nothing. Git ignores this folder."""
VOICE_BIN, VOICE_INDEX = CONTENT / "voice" / "voice.bin", CONTENT / "voice" / "index.json"
LIST_SIZE = 12
"""Words in one request. A word alone is too short and often has a wrong tone. In a list it is clear."""
WORKERS = 3
"""The Starter plan allows 3 requests at the same time."""
RATE = 44_100
SHORTEST, LONGEST = 0.28, (0.6, 0.4)
"""Normal length of a word in seconds. The longest is 0.6 and 0.4 more for each character."""
FRAME = RATE // 100
"""Samples in 10 milliseconds."""
LOUD, PEAK = 3_700, 27_500
"""Target level and highest peak of 16-bit samples, so that all recordings have the same volume."""

type Sound = array[int]


def call(path: str, body: dict) -> tuple[dict, dict]:
    """Send one request to ElevenLabs. Return the answer and its headers."""
    request = urllib.request.Request(
        f"https://api.elevenlabs.io/v1{path}",
        data=json.dumps(body).encode(),
        headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=120) as reply:
        return json.load(reply), dict(reply.headers)


def spoken(zh: str) -> str:
    """Write digits as words, because the voice can read 996 as one large number."""
    return zh.replace("996", "九九六")


def record(text: str, fresh: bool = False) -> tuple[Sound, dict, int]:
    """Let Mr. Chen say a text.

    Args:
        text: Chinese text with punctuation.
        fresh: Ask the service again, also when an answer is saved.

    Returns:
        The sound, the time of each character, and the characters that the plan pays for.
    """
    body = {
        "text": text,
        "model_id": MODEL,
        "language_code": "zh",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.8,
            "style": 0.0,
            "use_speaker_boost": True,
        },
    }
    saved = ANSWERS / f"{hashlib.sha256(json.dumps(body).encode()).hexdigest()[:20]}.json"
    cost = 0
    if saved.exists() and not fresh:
        reply = load(saved)
    else:
        reply, headers = call(f"/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128", body)
        cost = int({k.lower(): v for k, v in headers.items()}.get("character-cost", len(text)))
        ANSWERS.mkdir(parents=True, exist_ok=True)
        saved.write_text(json.dumps(reply), encoding="utf-8")
    if "".join(reply["alignment"]["characters"]) != text:
        raise ValueError(f"The times do not fit the text: {text}")
    command = ["ffmpeg", "-v", "error", "-i", "-", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"]
    raw = subprocess.run(
        command, input=base64.b64decode(reply["audio_base64"]), capture_output=True, check=True
    )
    return array("h", raw.stdout), reply["alignment"], cost


def levels(sound: Sound) -> list[float]:
    """Measure the level of each 10 milliseconds."""
    parts = (sound[i : i + FRAME] for i in range(0, len(sound) - FRAME + 1, FRAME))
    return [(sum(v * v for v in part) / FRAME) ** 0.5 for part in parts]


def trim(sound: Sound) -> Sound:
    """Remove the silence at both ends, set the volume and make the ends soft."""
    level = levels(sound)
    loud = [i for i, v in enumerate(level) if v > max(level) * 0.015]
    sound = sound[max(0, loud[0] - 5) * FRAME : (loud[-1] + 10) * FRAME]
    voiced = [v for v in level if v > max(level) * 0.2]
    gain = min(LOUD / (sum(voiced) / len(voiced)), PEAK / max(abs(v) for v in sound))
    fade_in, fade_out, size = FRAME // 2, FRAME * 3, len(sound)
    return array(
        "h", (int(v * gain * min(1, i / fade_in, (size - i) / fade_out)) for i, v in enumerate(sound))
    )


def split(sound: Sound, times: dict, words: list[str]) -> dict[str, Sound]:
    """Cut a spoken list into words, in the middle of the pause between two words.

    Returns:
        The words with a real pause on both sides and a normal length. Sometimes the times of the
        service are wrong, and a cut has two words or half a word. Such a word is not in the result.
    """
    level, starts, ends = (
        levels(sound),
        times["character_start_times_seconds"],
        times["character_end_times_seconds"],
    )
    limit = max(level) * 0.02
    cuts, quiet, at = [0], [True], 0
    for word in words[:-1]:
        at += len(spoken(word)) + 1
        first = int(ends[at - 2] * 100) - 5
        last = max(int(starts[at] * 100) + 5, first + 1)
        start = end = min(range(first, min(last, len(level))), key=level.__getitem__)
        quiet.append(level[start] < limit)
        while start > cuts[-1] + 1 and level[start - 1] < limit:
            start -= 1
        while end < len(level) - 1 and level[end + 1] < limit:
            end += 1
        cuts.append((start + end) // 2)
    cuts.append(len(level))
    quiet.append(True)
    parts = {
        word: trim(sound[cuts[i] * FRAME : cuts[i + 1] * FRAME])
        for i, word in enumerate(words)
        if quiet[i] and quiet[i + 1]
    }
    return {
        word: part
        for word, part in parts.items()
        if SHORTEST <= len(part) / RATE <= LONGEST[0] + LONGEST[1] * len(spoken(word))
    }


def save(zh: str, sound: Sound) -> None:
    """Write one recording as a small MP3 file. 48 kbit/s mono is clear for a voice."""
    CLIPS.mkdir(parents=True, exist_ok=True)
    command = ["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-"]
    command += ["-ar", "24000", "-b:a", "48k", "-write_xing", "0", "-id3v2_version", "0"]
    subprocess.run([*command, str(CLIPS / f"{file_key(zh)}.mp3")], input=sound.tobytes(), check=True)


def make_list(words: list[str], fresh: bool) -> int:
    """Record some words as one spoken list. Return the used characters."""
    sound, times, cost = record("".join(f"{spoken(w)}。" for w in words), fresh)
    for zh, part in split(sound, times, words).items():
        save(zh, part)
    return cost


def make_sentence(zh: str, fresh: bool) -> int:
    """Record one sentence. Return the used characters."""
    sound, _, cost = record(spoken(zh), fresh)
    save(zh, trim(sound))
    return cost


def join() -> None:
    """Put all recordings into one file. New ones go to the end, so Git stores only the new part."""
    index = load(VOICE_INDEX) if VOICE_INDEX.exists() else {}
    old = VOICE_BIN.read_bytes() if VOICE_BIN.exists() else b""
    clips = {zh: old[start : start + size] for zh, (start, size) in index.items()}
    for zh in sorted(all_words() | sentences()):
        path = CLIPS / f"{file_key(zh)}.mp3"
        if path.exists() and path.read_bytes() != clips.get(zh):
            clips.pop(zh, None)
            clips[zh] = path.read_bytes()
    data, index = bytearray(), {}
    for zh, sound in clips.items():
        index[zh] = [len(data), len(sound)]
        data += sound
    VOICE_BIN.parent.mkdir(exist_ok=True)
    VOICE_BIN.write_bytes(data)
    rows = ",\n".join(f"  {json.dumps(zh, ensure_ascii=False)}: {place}" for zh, place in index.items())
    VOICE_INDEX.write_text(f"{{\n{rows}\n}}\n", encoding="utf-8")
    print(f"{len(index)} recordings, {len(data) / 1e6:.1f} MB")


def main(again: list[str]) -> None:
    """Record what is missing, or only the texts in `again`."""
    have = set(load(VOICE_INDEX)) if VOICE_INDEX.exists() else set()
    have |= {zh for zh in all_words() | sentences() if (CLIPS / f"{file_key(zh)}.mp3").exists()}
    words = [w for w in sorted(all_words()) if (w in again if again else w not in have)]
    lines = [s for s in sorted(sentences()) if (s in again if again else s not in have)]
    # Mixed words, so that two neighbours do not become one phrase. The first mix is always the same.
    random.Random(None if again else 1).shuffle(words)
    lists = [words[i : i + LIST_SIZE] for i in range(0, len(words), LIST_SIZE)]
    jobs: list[tuple[Callable[..., int], object]] = [(make_list, x) for x in lists]
    jobs += [(make_sentence, s) for s in lines]
    print(f"{len(words)} words and {len(lines)} sentences in {len(jobs)} requests")
    with ThreadPoolExecutor(WORKERS) as pool:
        used = sum(pool.map(lambda job: job[0](job[1], bool(again)), jobs))
    print(f"ElevenLabs characters: {used}")
    join()


if __name__ == "__main__":
    main(sys.argv[1:])
