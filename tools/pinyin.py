"""Pinyin helpers: tone numbers and the match between Hanzi and syllables."""

import unicodedata

TONE_MARKS = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}
"""Combining accents and the tone that each one shows."""


def split_tone(syllable: str) -> tuple[str, int]:
    """Split one syllable into plain letters and a tone number.

    Args:
        syllable: Pinyin with a tone mark, for example `nǚ`.

    Returns:
        The letters in lowercase, with `v` for ü, and the tone. The neutral tone is 5.
    """
    letters, tone = "", 5
    for char in unicodedata.normalize("NFD", syllable.lower()):
        if char in TONE_MARKS:
            tone = TONE_MARKS[char]
        elif char == "\u0308":
            letters = letters[:-1] + "v"
        else:
            letters += char
    return letters, tone


def is_spoken(char: str) -> bool:
    """Tell if a character needs a syllable above it, because punctuation has none."""
    return "\u3400" <= char <= "\u9fff" or char.isdigit()


def problems(zh: str, py: str, known: set[str]) -> list[str]:
    """List what is wrong with the Pinyin of one entry.

    Args:
        zh: Hanzi, with or without punctuation.
        py: Syllables with one space between them.
        known: All valid syllables without tone marks. An empty set turns this check off.

    Returns:
        One text for each problem. The list is empty when the entry is correct.
    """
    spoken = [c for c in zh if is_spoken(c)]
    syllables = py.split(" ")
    found = []
    if len(spoken) != len(syllables):
        found.append(f"{zh}: {len(spoken)} characters but {len(syllables)} syllables in “{py}”")
    for syllable in syllables:
        letters, _ = split_tone(syllable)
        # `r` is the written form of 儿 at the end of a word, as in 哪儿 nǎ r.
        if known and letters not in known and letters != "r":
            found.append(f"{zh}: “{syllable}” is not a Pinyin syllable")
    return found
