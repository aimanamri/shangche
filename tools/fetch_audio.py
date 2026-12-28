"""Get the word and syllable recordings from audio-cmn (CC BY-SA 4.0).

Run this after you add words: `uv run python -m tools.fetch_audio`
"""

import hashlib
import json
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote

from tools.build import AUDIO, all_words, file_key

COMMIT = "3b48e380c5eb5d23c1d3d815d52c182a812c81c8"
"""Fixed version of the audio repository, so the files cannot change without a review."""
REPO = "hugolpz/audio-cmn"
MAX_BYTES = 200_000
"""A word file is about 5 kB. A much larger file is an error."""


def file_list() -> dict[str, str]:
    """Read the names and Git hashes of all 24 kbit/s files at the fixed commit."""
    url = f"https://api.github.com/repos/{REPO}/git/trees/{COMMIT}?recursive=1"
    with urllib.request.urlopen(url, timeout=60) as reply:
        tree = json.load(reply)
    if tree["truncated"]:
        raise RuntimeError("GitHub did not send the full file list")
    return {
        item["path"]: item["sha"]
        for item in tree["tree"]
        if item["type"] == "blob" and item["path"].startswith("24k-abr/")
    }


def download(path: str, sha: str, target: Path) -> str | None:
    """Save one file after its Git hash is correct.

    Args:
        path: Path inside the audio repository.
        sha: Git blob hash from the file list.
        target: Local file to write.

    Returns:
        An error text, or None when the file is saved.
    """
    url = f"https://raw.githubusercontent.com/{REPO}/{COMMIT}/{quote(path)}"
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as reply:
                data = reply.read(MAX_BYTES + 1)
            break
        except (urllib.error.URLError, TimeoutError) as error:
            if attempt == 2:
                return f"{path}: {error}"
    header = f"blob {len(data)}\0".encode()
    if hashlib.sha1(header + data, usedforsecurity=False).hexdigest() != sha:
        return f"{path}: the content does not match the Git hash"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return None


def main() -> None:
    """Download each recording that the app needs and does not have yet."""
    files = file_list()
    jobs = []
    for zh in sorted(all_words()):
        path = f"24k-abr/hsk/cmn-{zh}.mp3"
        target = AUDIO / "w" / f"{file_key(zh)}.mp3"
        if path in files and not target.exists():
            jobs.append((path, files[path], target))
    for path, sha in files.items():
        if path.startswith("24k-abr/syllabs/cmn-"):
            target = AUDIO / "s" / path.rsplit("cmn-", 1)[1]
            if not target.exists():
                jobs.append((path, sha, target))
    print(f"{len(jobs)} files to download")
    with ThreadPoolExecutor(16) as pool:
        errors = [e for e in pool.map(lambda job: download(*job), jobs) if e]
    if errors:
        raise SystemExit("\n".join(errors))
    print("All files are complete")


if __name__ == "__main__":
    main()
