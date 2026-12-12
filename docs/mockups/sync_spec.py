"""Keeps docs/design-spec.md in step with docs/mockups/tokens.css.

    py -X utf8 docs/mockups/sync_spec.py           # rewrite the token block and contrast table
    py -X utf8 docs/mockups/sync_spec.py --check   # exit 1 if the spec is out of date or a pair fails AA

The token block between <!-- TOKENS:START --> and <!-- TOKENS:END --> is a verbatim copy of
tokens.css. The contrast table is computed from the light and dark values in tokens.css
(WCAG 2.x relative luminance): text pairs need 4.5:1, control and marker pairs 3:1.
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
TOKENS = HERE / "tokens.css"
SPEC = HERE.parent / "design-spec.md"

TEXT_PAIRS = [
    ("ink", "paper"), ("ink", "surface"), ("ink", "surface-sunken"),
    ("ink-muted", "paper"), ("ink-muted", "surface"), ("ink-muted", "surface-sunken"),
    ("accent", "paper"), ("accent", "surface"), ("on-accent", "accent"), ("accent", "accent-soft"), ("ink", "accent-soft"),
    ("great", "surface"), ("close", "surface"), ("miss", "surface"),
    ("great", "paper"), ("close", "paper"), ("miss", "paper"),
    ("great", "great-soft"), ("close", "close-soft"), ("miss", "miss-soft"),
    ("ink", "great-soft"), ("ink", "close-soft"), ("ink", "miss-soft"),
    ("summit-ink", "paper"), ("summit-ink", "surface"), ("on-summit", "summit"),
]
UI_PAIRS = [
    ("line-strong", "paper"), ("line-strong", "surface"), ("accent", "surface-sunken"),
    ("marker", "surface"), ("marker", "surface-sunken"), ("focus", "paper"), ("focus", "surface"),
]


def palettes(css):
    light_part = css.split("@media (prefers-color-scheme")[0]
    light = dict(re.findall(r"--(color-[\w-]+):\s*(#[0-9a-fA-F]{6})", light_part))
    dark = dict(light)
    dark.update(re.findall(r"--(color-[\w-]+):\s*(#[0-9a-fA-F]{6})", css.split(':root[data-theme="dark"]')[1]))
    return light, dark


def luminance(hex_colour):
    channels = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    channels = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def ratio(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def contrast_table(css):
    light, dark = palettes(css)
    rows = ["| Use | Foreground | Background | Light | Dark | Needs |", "|---|---|---|---|---|---|"]
    failures = []
    for kind, pairs, need in (("Text", TEXT_PAIRS, 4.5), ("Control", UI_PAIRS, 3.0)):
        for fg, bg in pairs:
            values = []
            for name, pal in (("light", light), ("dark", dark)):
                r = ratio(pal[f"color-{fg}"], pal[f"color-{bg}"])
                values.append(f"{r:.2f}")
                if r < need:
                    failures.append(f"{name}: {fg} on {bg} = {r:.2f} < {need}")
            rows.append(f"| {kind} | `--color-{fg}` | `--color-{bg}` | {values[0]} | {values[1]} | {need}:1 |")
    return "\n".join(rows), failures


def replace_between(text, name, body):
    start, end = f"<!-- {name}:START", f"<!-- {name}:END -->"
    i = text.index(start)
    i = text.index("-->", i) + 3
    j = text.index(end)
    return text[:i] + "\n" + body + "\n" + text[j:]


def main():
    css = TOKENS.read_text(encoding="utf-8")
    spec = SPEC.read_text(encoding="utf-8")
    table, failures = contrast_table(css)
    updated = replace_between(spec, "TOKENS", "```css\n" + css.rstrip("\n") + "\n```")
    updated = replace_between(updated, "CONTRAST", table)
    for failure in failures:
        print("AA FAIL", failure)
    if "--check" in sys.argv:
        if updated != spec:
            print("design-spec.md is out of date: run sync_spec.py")
        sys.exit(1 if failures or updated != spec else 0)
    SPEC.write_text(updated, encoding="utf-8")
    print("design-spec.md updated;", "all pairs pass AA" if not failures else f"{len(failures)} failures")


if __name__ == "__main__":
    main()
