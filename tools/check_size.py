"""Fails when the JavaScript of the app is too large for a fast start on a phone."""

import gzip
import sys
from pathlib import Path

LIMIT = 150_000


def compressed_size(folder: Path) -> int:
    """Adds the gzip size of all scripts, in bytes, because GitHub Pages sends them with gzip."""
    return sum(len(gzip.compress(f.read_bytes(), 9)) for f in folder.glob("*.js"))


def main() -> int:
    """Prints the size and returns 1 when it is above the limit or when there is no build."""
    size = compressed_size(Path("dist/assets"))
    print(f"JavaScript: {size:,} of {LIMIT:,} bytes")
    return 0 if 0 < size <= LIMIT else 1


if __name__ == "__main__":
    sys.exit(main())
