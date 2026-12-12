"""Draws the Daily Geo goat ("Topo") in its six expressions as standalone SVGs.

Run from anywhere:  py docs/mockups/goat/make_goats.py
Writes goat-<expression>.svg next to this file. Every expression shares the same head,
horns, ears and pith helmet (the horns poke through the hat); only eyes, mouth, tilt and
props change, so new expressions stay on-model. Colours are fixed (not theme tokens):
the ink outline keeps the goat readable on both light and dark paper.
"""
from pathlib import Path

INK = "#1d2422"
FUR = "#f7f2e8"
SNOUT = "#ecdfc8"
HORN = "#b8996d"
EAR_IN = "#f0b7a6"
EYE = "#fff3c4"   # goats have yellow eyes...
HAT = "#d8b673"
BRIM = "#c49b55"
BAND = "#0f766e"  # = --color-accent (light)
SUMMIT = "#f2b33d"  # = --color-summit
BLUSH = "#f3a28f"
def stroke(width=3):
    return f'stroke="{INK}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round"'


S = stroke()

HORNS = f"""
  <path d="M63 40 C58 22 49 11 37 6 C44 15 49 26 53 43 Z" fill="{HORN}" {S}/>
  <path d="M97 40 C102 22 111 11 123 6 C116 15 111 26 107 43 Z" fill="{HORN}" {S}/>
  <path d="M50 22 l6 2 M47 30 l7 1 M110 22 l-6 2 M113 30 l-7 1" {stroke(2)}/>"""

EARS = f"""
  <g transform="rotate(-22 38 72)"><ellipse cx="38" cy="72" rx="19" ry="8" fill="{FUR}" {S}/><ellipse cx="34" cy="72" rx="11" ry="3.5" fill="{EAR_IN}"/></g>
  <g transform="rotate(22 122 72)"><ellipse cx="122" cy="72" rx="19" ry="8" fill="{FUR}" {S}/><ellipse cx="126" cy="72" rx="11" ry="3.5" fill="{EAR_IN}"/></g>"""

HEAD = f"""
  <path d="M80 40 C104 40 114 58 112 80 C110 104 98 124 80 124 C62 124 50 104 48 80 C46 58 56 40 80 40 Z" fill="{FUR}" {S}/>
  <path d="M73 121 Q80 148 87 121" fill="{FUR}" {S}/>
  <ellipse cx="80" cy="105" rx="21" ry="14" fill="{SNOUT}"/>
  <ellipse cx="73.5" cy="101" rx="2.6" ry="1.8" fill="{INK}"/><ellipse cx="86.5" cy="101" rx="2.6" ry="1.8" fill="{INK}"/>"""

HAT_SHAPE = f"""
  <path d="M51 47 C52 20 108 20 109 47 Z" fill="{HAT}" {S}/>
  <path d="M54 36 C70 32 90 32 106 36 L107 41 C90 37 70 37 53 41 Z" fill="{BAND}"/>
  <ellipse cx="80" cy="47" rx="38" ry="7.5" fill="{BRIM}" {S}/>
  <path d="M80 27 v-4" {S}/>"""


def eye(cx, cy, dx=0.0, dy=0.0):
    """Goat eye: yellow with the (funny) horizontal pupil, pupil offset by dx/dy."""
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="10" ry="9" fill="{EYE}" {stroke(2.5)}/>'
            f'<rect x="{cx - 6 + dx}" y="{cy - 2 + dy}" width="12" height="4" rx="2" fill="{INK}"/>')


def happy_eye(cx, cy):
    return f'<path d="M{cx - 8} {cy + 2} Q{cx} {cy - 8} {cx + 8} {cy + 2}" fill="none" {S}/>'


def spiral_eye(cx, cy):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="10" ry="9" fill="{EYE}" {stroke(2.5)}/>'
            f'<path d="M{cx} {cy} m-1 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -6 0 a5.5 5.5 0 1 1 10 1" fill="none" {stroke(1.8)}/>')


def star(x, y, r, fill=SUMMIT):
    pts = []
    import math
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append(f"{x + rr * math.cos(a):.1f},{y - rr * math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" {stroke(2)}/>'


FLAG = f"""
  <path d="M80 27 V-4" {S}/>
  <path d="M81 -4 L100 2 L81 8 Z" fill="{SUMMIT}" {stroke(2.5)}/>"""

BLUSHES = f'<ellipse cx="58" cy="92" rx="6" ry="3.5" fill="{BLUSH}" opacity=".7"/><ellipse cx="102" cy="92" rx="6" ry="3.5" fill="{BLUSH}" opacity=".7"/>'

EXPRESSIONS = {
    # Home screen, idle: friendly, one brow up.
    "hello": dict(
        face=eye(66, 74, 1, 0) + eye(94, 74, 1, 0)
        + f'<path d="M57 61 Q65 55 74 60" fill="none" {S}/>'
        + f'<path d="M70 112 Q80 121 90 112" fill="none" {S}/>' + BLUSHES,
        title="Topo says hi"),
    # How to play, unanswered rounds: looking up, chewing on the problem.
    "thinking": dict(
        face=eye(66, 74, 2, -3) + eye(94, 74, 2, -3)
        + f'<path d="M86 60 Q94 56 102 60" fill="none" {S}/>'
        + f'<path d="M72 114 q4 -3 8 0 t8 0" fill="none" {S}/>',
        props=f'<text x="122" y="40" font-family="Georgia, serif" font-size="34" font-weight="700" fill="{BAND}" stroke="{INK}" stroke-width="1.2">?</text>',
        title="Topo is thinking"),
    # Spot on (10-point guess / perfect round / >=85% total): summit flag, stars.
    "spot-on": dict(
        face=happy_eye(66, 76) + happy_eye(94, 76)
        + f'<path d="M66 108 Q80 104 94 108 Q92 124 80 124 Q68 124 66 108 Z" fill="{INK}" {stroke(2.5)}/>'
        + f'<path d="M72 118 Q80 113 88 118 Q86 123 80 123 Q74 123 72 118 Z" fill="{EAR_IN}"/>' + BLUSHES,
        props=FLAG + star(22, 50, 10) + star(140, 58, 8) + star(132, 104, 6),
        title="Topo planted the flag: spot on"),
    # Close (round 50-84%): wink and grin.
    "close": dict(
        face=eye(66, 74, 0, 0) + happy_eye(94, 76)
        + f'<path d="M69 110 Q82 120 93 108" fill="none" {S}/>'
        + f'<path d="M91 106 l4 3" {stroke(2.5)}/>' + BLUSHES,
        props=star(138, 62, 7),
        title="Topo winks: close"),
    # Miss (round <50%): dizzy, head tilted, stars circling.
    "miss": dict(
        face=spiral_eye(66, 74) + spiral_eye(94, 74)
        + f'<path d="M68 114 q4 -5 8 0 t8 0 t8 0" fill="none" {S}/>',
        props=f'<ellipse cx="80" cy="12" rx="34" ry="7" fill="none" stroke="{INK}" stroke-width="1.5" stroke-dasharray="3 5"/>'
        + star(48, 12, 6) + star(112, 10, 6) + star(80, 4, 5),
        tilt=-10, title="Topo is dizzy: a miss"),
    # Streak (milestones, home chip): sunglasses, flag.
    "streak": dict(
        face=f'<path d="M50 68 H110 L108 72 Q106 86 92 86 Q82 86 81 74 H79 Q78 86 68 86 Q54 86 52 72 Z" fill="{INK}" {stroke(2.5)}/>'
        + '<path d="M58 73 l6 -3 M88 73 l6 -3" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>'
        + f'<path d="M70 110 Q82 118 92 109" fill="none" {S}/>',
        props=FLAG,
        title="Topo on a streak"),
}


def svg(name, face, props="", tilt=0, title=""):
    body = EARS + HEAD + HAT_SHAPE + HORNS + face
    group = f'<g transform="rotate({tilt} 80 84)">{body}</g>' if tilt else body
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -12 176 172" role="img" aria-labelledby="t">'
            f'<title id="t">{title}</title>{group}{props}</svg>\n')


if __name__ == "__main__":
    # The SVGs live with the app's assets; the mockups load them from there.
    out = Path(__file__).resolve().parents[3] / "src" / "assets" / "goat"
    for name, parts in EXPRESSIONS.items():
        (out / f"goat-{name}.svg").write_text(svg(name, **parts), encoding="utf-8")
        print("wrote", f"goat-{name}.svg")
