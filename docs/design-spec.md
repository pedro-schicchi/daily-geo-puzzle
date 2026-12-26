# Daily Geo: design spec

Status: Approved, 12 December 2026. The mockups are in [mockups/](mockups/); open [mockups/index.html](mockups/index.html) to see every screen at 375px and 1280px, in light and dark.

This adapts the original design brief (it lives in the project chat, not in this repo) to the decisions made on 12 December 2026:

- **Format stays as built.** Each day has 3 categories and 4 countries per category, in two modes: Classic (rank them) and Hard (guess each value). It's for geography nerds, so depth is fine. The job is to make it feel like a game rather than a form.
- **Full rules text stays.** It appears on the home screen and in a "How to play" sheet, not as a one-liner.
- **Mascot: Topo, a cartoon explorer goat.** Six expressions are tied to results.
- **Colour-blind support is not a priority.** WCAG AA contrast and 44px tap targets still apply.
- **Scoring follows `src/hard.js`**: every category by distance on the slider, said in its own terms ("Within 15%!", "Within 6 points!").
- **Comparison tips ("about 2× Germany") are planned.** The Hard input reserves a line for them now.

Nothing in the game code changes with this document. It describes the target for the build slices in section 13.

---

## 1. Direction: field notebook meets arcade

The look combines two things:

- **An atlas or field notebook:** warm paper, contour lines and a teal ink.
- **An arcade:** buttons that press in, a reveal that plays out, a goat that reacts, and the day's score drawn as height climbed up a mountain.

Principles:

1. **Numbers are the heroes.** Scores, guesses and real values use the display face or tabular figures, and they're big. Labels stay quiet.
2. **Every check is an event.** The reveal is a short sequence (section 7). Points count up and the goat reacts.
3. **The UI tells you where you stand.** The stepper shows round scores, and untouched sliders look empty. The comparison-tip line will show what your guess means.
4. **Depth without clutter.** The full rules, scoring table and stats are always one tap away. On desktop they sit in an aside instead of hiding.
5. **Same layout, two densities.** Mobile is one column with a sticky action bar. Desktop puts the round in one column and a sticky aside beside it.

---

## 2. Tokens

Paste the block below at the top of `styles/main.css`, replacing the old `:root` block and its dark-mode media query. Those are the first 22 lines today.

The same text is in [mockups/tokens.css](mockups/tokens.css), and every mockup uses it. Keep the two identical.

**Fonts** (both from Google Fonts). Put this in `<head>` before the stylesheet:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Figtree:wght@400;600;700&display=swap">
```

| Role | Family | Weights | Why |
|---|---|---|---|
| Display: titles, scores, points | Bricolage Grotesque | 600–800, optical size 12–96 | Chunky and a little quirky, which suits a game. The optical-size axis keeps small headings crisp. |
| Body, UI and figures | Figtree | 400, 600, 700 | Friendly and very legible. Its zero has no slash or dot. Atkinson Hyperlegible and DM Mono were tried first and dropped because "120" read as "12ø". Use `font-variant-numeric: tabular-nums` for any number that changes or lines up. |

<!-- TOKENS:START (generated from docs/mockups/tokens.css, do not edit by hand) -->
```css
/* Daily Geo design tokens: paste this block at the top of styles/main.css.
   Source of truth: this file. docs/mockups/sync_spec.py copies it into docs/design-spec.md section 2.
   Fonts (put in <head> before the stylesheet):
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Figtree:wght@400;600;700&display=swap"> */

:root {
  color-scheme: light dark;

  /* Colour: light (default). Text pairs are WCAG AA checked, see the spec's contrast table. */
  --color-paper: #f5efe3;          /* page background, atlas paper */
  --color-paper-deep: #e9dfca;     /* contour lines, page texture */
  --color-surface: #fffcf5;        /* cards, sheets, inputs */
  --color-surface-sunken: #efe7d6; /* slider track, wells, untouched inputs */
  --color-ink: #1d2422;            /* body text, the real-value marker */
  --color-ink-muted: #59605b;      /* secondary text, hints */
  --color-line: #ddd2bc;           /* dividers, card borders (decorative) */
  --color-line-strong: #857a66;    /* control outlines, unset thumb: 3:1 on paper and surface */
  --color-accent: #0f766e;         /* primary buttons, links, set slider fill */
  --color-accent-deep: #0a4f49;    /* button bottom edge, hover, pressed */
  --color-accent-soft: #e0f2ee;    /* selected tab, current step */
  --color-on-accent: #ffffff;      /* text on --color-accent */
  --color-summit: #f2b33d;         /* goat flags, streak, celebration (fills only, never text) */
  --color-summit-ink: #7a4d00;     /* text that sits next to summit fills */
  --color-on-summit: #2b1b00;      /* text on summit fills (both themes) */
  --color-great: #126b34;          /* great band: text, icons */
  --color-great-soft: #d9eed6;     /* great band: fills behind --color-ink text */
  --color-close: #9a5300;          /* close band */
  --color-close-soft: #f7e3c2;
  --color-miss: #b42318;           /* miss band */
  --color-miss-soft: #f6d9d3;
  --color-marker: #1d2422;         /* real-value line on the slider */
  --color-focus: #0f766e;          /* focus ring */
  --color-scrim: rgb(29 36 34 / 0.55);

  /* Type */
  --font-display: "Bricolage Grotesque", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  --font-body: "Figtree", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  --font-figure: "Figtree", "Segoe UI", system-ui, sans-serif; /* always with tabular-nums */
  --text-xs: 0.75rem;    /* 12px: legal, axis ticks */
  --text-sm: 0.875rem;   /* 14px: hints, captions, capitals */
  --text-md: 1rem;       /* 16px: body, buttons, country names */
  --text-lg: 1.125rem;   /* 18px: typed guesses, sheet body */
  --text-xl: 1.375rem;   /* 22px: card titles */
  --text-2xl: 1.75rem;   /* 28px: screen titles, round score */
  --text-3xl: 2.25rem;   /* 36px: home hero (mobile) */
  --text-4xl: 3rem;      /* 48px: home hero (desktop) */
  --text-score: 4.5rem;  /* 72px: final score */
  --leading-tight: 1.1;
  --leading-snug: 1.3;
  --leading-body: 1.5;
  --weight-regular: 400;
  --weight-semibold: 600;
  --weight-bold: 700;
  --weight-display: 800;
  --tracking-caps: 0.08em;   /* eyebrow labels, uppercase */
  --tracking-display: -0.02em;

  /* Space (4px grid) */
  --space-1: 0.25rem;  /* 4 */
  --space-2: 0.5rem;   /* 8 */
  --space-3: 0.75rem;  /* 12 */
  --space-4: 1rem;     /* 16 */
  --space-5: 1.5rem;   /* 24 */
  --space-6: 2rem;     /* 32 */
  --space-7: 3rem;     /* 48 */
  --space-8: 4rem;     /* 64 */

  /* Shape */
  --radius-sm: 6px;     /* chips, flags */
  --radius-md: 10px;    /* inputs, rows */
  --radius-lg: 16px;    /* cards */
  --radius-xl: 24px;    /* sheets, hero */
  --radius-pill: 999px; /* buttons, pills, steps */
  --border-thin: 1px;
  --border-thick: 2px;

  /* Elevation */
  --shadow-card: 0 1px 0 rgb(29 36 34 / 0.05), 0 6px 16px -6px rgb(29 36 34 / 0.18);
  --shadow-raised: 0 16px 32px -8px rgb(29 36 34 / 0.32);   /* row being dragged */
  --shadow-sheet: 0 -8px 40px rgb(29 36 34 / 0.28);
  --shadow-button: 0 4px 0 var(--color-accent-deep);         /* chunky game button */
  --shadow-button-pressed: 0 1px 0 var(--color-accent-deep);
  --shadow-button-secondary: 0 3px 0 var(--color-line-strong);
  --ring-focus: 0 0 0 3px var(--color-surface), 0 0 0 5px var(--color-focus);

  /* Motion */
  --duration-instant: 80ms;    /* press feedback */
  --duration-fast: 140ms;      /* hover, toggles */
  --duration-base: 220ms;      /* page and sheet moves */
  --duration-slow: 360ms;      /* step change, sheet open */
  --duration-reveal: 640ms;    /* marker slides to the real value */
  --duration-celebrate: 1200ms;/* goat pop + confetti */
  --stagger: 90ms;             /* delay between rows in a reveal */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-out: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-in: cubic-bezier(0.3, 0, 0.8, 0.15);
  --ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);

  /* Layout */
  --tap: 44px;               /* minimum tap target, both axes */
  --topbar-height: 56px;
  --content-max: 640px;      /* single column (mobile, home, sheet) */
  --page-max: 1120px;        /* desktop: round column + aside */
  --aside-width: 340px;
  --flag-width: 28px;        /* 4:3 flags */
  --flag-height: 21px;
  --goat-sm: 48px;
  --goat-md: 96px;
  --goat-lg: 160px;
  --z-sticky: 10;
  --z-sheet: 50;
  --z-toast: 60;
}

/* Dark: follows the system unless the page sets data-theme. */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --color-paper: #0f1715;
    --color-paper-deep: #1a2522;
    --color-surface: #17221f;
    --color-surface-sunken: #0b1210;
    --color-ink: #edf3ef;
    --color-ink-muted: #a2b2ab;
    --color-line: #2a3833;
    --color-line-strong: #71847b;
    --color-accent: #3fc7b5;
    --color-accent-deep: #1d7f73;
    --color-accent-soft: #143a35;
    --color-on-accent: #04211d;
    --color-summit: #f5c065;
    --color-summit-ink: #f5c065;
    --color-great: #63d58e;
    --color-great-soft: #153523;
    --color-close: #f2b44c;
    --color-close-soft: #3b2b10;
    --color-miss: #ff8b7b;
    --color-miss-soft: #3e1b16;
    --color-marker: #edf3ef;
    --color-focus: #3fc7b5;
    --color-scrim: rgb(0 0 0 / 0.62);
    --shadow-card: 0 1px 0 rgb(0 0 0 / 0.3), 0 8px 20px -8px rgb(0 0 0 / 0.6);
    --shadow-raised: 0 18px 36px -8px rgb(0 0 0 / 0.7);
    --shadow-sheet: 0 -8px 40px rgb(0 0 0 / 0.6);
  }
}
:root[data-theme="dark"] {
  --color-paper: #0f1715;
  --color-paper-deep: #1a2522;
  --color-surface: #17221f;
  --color-surface-sunken: #0b1210;
  --color-ink: #edf3ef;
  --color-ink-muted: #a2b2ab;
  --color-line: #2a3833;
  --color-line-strong: #71847b;
  --color-accent: #3fc7b5;
  --color-accent-deep: #1d7f73;
  --color-accent-soft: #143a35;
  --color-on-accent: #04211d;
  --color-summit: #f5c065;
  --color-summit-ink: #f5c065;
  --color-great: #63d58e;
  --color-great-soft: #153523;
  --color-close: #f2b44c;
  --color-close-soft: #3b2b10;
  --color-miss: #ff8b7b;
  --color-miss-soft: #3e1b16;
  --color-marker: #edf3ef;
  --color-focus: #3fc7b5;
  --color-scrim: rgb(0 0 0 / 0.62);
  --shadow-card: 0 1px 0 rgb(0 0 0 / 0.3), 0 8px 20px -8px rgb(0 0 0 / 0.6);
  --shadow-raised: 0 18px 36px -8px rgb(0 0 0 / 0.7);
  --shadow-sheet: 0 -8px 40px rgb(0 0 0 / 0.6);
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --duration-base: 1ms;
    --duration-slow: 1ms;
    --duration-reveal: 1ms;
    --duration-celebrate: 1ms;
    --stagger: 0ms;
  }
}
```
<!-- TOKENS:END -->

**Bridge for the current stylesheet.** Add this after the tokens so the existing rules keep working until each component is moved over. It follows dark mode automatically, because it points at the tokens.

```css
:root {
  --bg: var(--color-paper);
  --fg: var(--color-ink);
  --muted: var(--color-ink-muted);
  --card: var(--color-surface);
  --border: var(--color-line);
  --accent: var(--color-accent);
  --great: var(--color-great);
  --close: var(--color-close);
  --miss: var(--color-miss);
  font-family: var(--font-body);
}
```

Token rules:

- **Summit gold is never text colour.** `--color-summit` is for fills only. Text on it uses `--color-on-summit`; text next to it uses `--color-summit-ink`.
- **Band text sits on soft fills.** `--color-great`, `--color-close` and `--color-miss` are for text and icons on surface or paper, and for the share squares. Behind text, use the `-soft` fills.
- **Shadows are part of the style.** `--shadow-button` is a solid 4px bottom edge, not a blur, and it is what makes buttons feel pressable. On `:active`, swap to `--shadow-button-pressed` and move the button down by 3px.
- **Reduced motion is already handled.** Under `prefers-reduced-motion` the tokens shorten durations to 1ms. Code should read the tokens instead of hard-coding times.

---

## 3. Contrast (WCAG AA)

Every text pair passes 4.5:1, and every control or marker pair passes 3:1. These are checked by script against `tokens.css`.

<!-- CONTRAST:START -->
| Use | Foreground | Background | Light | Dark | Needs |
|---|---|---|---|---|---|
| Text | `--color-ink` | `--color-paper` | 13.81 | 16.18 | 4.5:1 |
| Text | `--color-ink` | `--color-surface` | 15.44 | 14.53 | 4.5:1 |
| Text | `--color-ink` | `--color-surface-sunken` | 12.86 | 16.84 | 4.5:1 |
| Text | `--color-ink-muted` | `--color-paper` | 5.64 | 8.23 | 4.5:1 |
| Text | `--color-ink-muted` | `--color-surface` | 6.31 | 7.39 | 4.5:1 |
| Text | `--color-ink-muted` | `--color-surface-sunken` | 5.25 | 8.57 | 4.5:1 |
| Text | `--color-accent` | `--color-paper` | 4.78 | 8.71 | 4.5:1 |
| Text | `--color-accent` | `--color-surface` | 5.34 | 7.82 | 4.5:1 |
| Text | `--color-on-accent` | `--color-accent` | 5.47 | 8.10 | 4.5:1 |
| Text | `--color-accent` | `--color-accent-soft` | 4.72 | 5.96 | 4.5:1 |
| Text | `--color-ink` | `--color-accent-soft` | 13.64 | 11.07 | 4.5:1 |
| Text | `--color-great` | `--color-surface` | 6.45 | 8.90 | 4.5:1 |
| Text | `--color-close` | `--color-surface` | 5.68 | 8.88 | 4.5:1 |
| Text | `--color-miss` | `--color-surface` | 6.42 | 7.18 | 4.5:1 |
| Text | `--color-great` | `--color-paper` | 5.77 | 9.91 | 4.5:1 |
| Text | `--color-close` | `--color-paper` | 5.08 | 9.89 | 4.5:1 |
| Text | `--color-miss` | `--color-paper` | 5.74 | 8.00 | 4.5:1 |
| Text | `--color-great` | `--color-great-soft` | 5.40 | 7.31 | 4.5:1 |
| Text | `--color-close` | `--color-close-soft` | 4.63 | 7.41 | 4.5:1 |
| Text | `--color-miss` | `--color-miss-soft` | 4.94 | 6.72 | 4.5:1 |
| Text | `--color-ink` | `--color-great-soft` | 12.92 | 11.93 | 4.5:1 |
| Text | `--color-ink` | `--color-close-soft` | 12.59 | 12.13 | 4.5:1 |
| Text | `--color-ink` | `--color-miss-soft` | 11.89 | 13.59 | 4.5:1 |
| Text | `--color-summit-ink` | `--color-paper` | 6.35 | 10.93 | 4.5:1 |
| Text | `--color-summit-ink` | `--color-surface` | 7.09 | 9.81 | 4.5:1 |
| Text | `--color-on-summit` | `--color-summit` | 8.96 | 10.01 | 4.5:1 |
| Control | `--color-line-strong` | `--color-paper` | 3.69 | 4.58 | 3.0:1 |
| Control | `--color-line-strong` | `--color-surface` | 4.12 | 4.12 | 3.0:1 |
| Control | `--color-accent` | `--color-surface-sunken` | 4.45 | 9.07 | 3.0:1 |
| Control | `--color-marker` | `--color-surface` | 15.44 | 14.53 | 3.0:1 |
| Control | `--color-marker` | `--color-surface-sunken` | 12.86 | 16.84 | 3.0:1 |
| Control | `--color-focus` | `--color-paper` | 4.78 | 8.71 | 3.0:1 |
| Control | `--color-focus` | `--color-surface` | 5.34 | 7.82 | 3.0:1 |
<!-- CONTRAST:END -->

Not checked as text: `--color-line` (decorative dividers) and `--color-summit` (fills only).

---

## 4. Layout

| Width | Layout |
|---|---|
| < 480px | One column, 16px gutters. Stepper pills show only the number and score. The action bar is sticky at the bottom and respects the safe area. |
| 480–959px | One column, up to `--content-max` (640px). Stepper pills also show the category name. |
| ≥ 960px | `--page-max` (1120px). The round column is up to 640px, beside a 340px sticky aside: the goat's comment, today's rounds with scores, the scoring table and a How to play button. Actions sit inside the round card instead of a sticky bar. Home and results use two columns. |

The aside only repeats information. Everything it shows is also reachable on mobile, through the stepper, the How to play sheet and the results screen.

**Tap targets:** at least `--tap` (44px) in both directions. This covers buttons, tabs, steps, drag grips, value fields and slider hit areas (the visual track is 8px; the input is 44px tall). Inline text links in paragraphs are exempt under WCAG 2.5.8. The mockups are checked by script: nothing below 44px.

**Focus:** use `--ring-focus` on `:focus-visible`. It is a 3px gap in the surface colour plus a 2px accent ring, and it works on any fill.

---

## 5. Components

The class names in the mockups are suggestions; the current names are noted where they differ.

### 5.1 Top bar

It is 56px tall and sticky, on translucent paper with an 8px blur.

- **Left:** a Back to home button (44px) and the brand mark, a teal mountain with a gold flag. In a round the mark is followed by "#12"; on home it is followed by "Daily Geo".
- **Right:** the streak chip (gold, mountain icon and number), How to play, and Statistics.
- **Date picker:** it moves out of the bar into "Other days" on home. That link opens the existing native date input, so the bar stays uncluttered on 375px.

### 5.2 Mode tabs

A segmented control: two 44px pills on a sunken track, with the selected tab raised in the surface colour and given `--shadow-card`. They keep the current `role="tab"` markup.

### 5.3 Round stepper (current `#steps`)

Three equal pills, each holding a number disc, the category name (hidden under 480px) and, once checked, the score `22/40`.

| State | Look |
|---|---|
| Current | Accent border, `--color-accent-soft` fill, accent disc |
| Checked | Ink disc, score shown |
| Reachable | Solid line border |
| Locked (not reached) | Dashed border, muted text, `disabled` |

### 5.4 Classic row (current `.rank-item`)

Each row is at least 60px tall and has three parts:

- a rank disc (32px);
- the flag (28×21, 4:3) with the name in bold and the capital muted below;
- the grip (44×44, six dots).

Above the list, a "▲ Most" label sits in eyebrow style; below it, "▼ Fewest". The words come from the category hint.

| State | Look |
|---|---|
| Idle | Surface, 2px line border, `--radius-md` |
| Focus | `--ring-focus`; ↑ ↓ move the row (as now) |
| Dragging | Lift 6px, rotate −1.5°, scale 1.02, `--shadow-raised`, accent border. The gap left behind is a dashed slot on the sunken fill. |
| Checked | Band border and soft band fill. The grip is replaced by the points (`+3` in the display face, in band colour) over "Right spot" or "Really #4". The capital line becomes the real value, e.g. `237.5 M`. |

### 5.5 Hard row (current `.guess-row`)

Grid: the country on the left and the value field on the right; the slider across the full width; the tip line across the full width.

**Value field.** At least 44px tall, 2px `--color-line-strong` border, right-aligned tabular number in `--text-lg`, and the unit suffix (`M`, `%`, `yrs`) muted inside the field.

**Slider.** A 44px hit area with an 8px track. Mapped onto `input[type=range]`:

```css
input[type=range] { appearance: none; height: var(--tap); background: transparent; --fill: 0%; }
input[type=range]::-webkit-slider-runnable-track {
  height: 8px; border-radius: var(--radius-pill);
  background: linear-gradient(var(--color-accent), var(--color-accent)) 0 / var(--fill) 100% no-repeat, var(--color-surface-sunken);
  box-shadow: inset 0 0 0 1px var(--color-line);
}
input[type=range]::-webkit-slider-thumb {
  appearance: none; width: 28px; height: 28px; margin-top: -10px; border-radius: 50%;
  background: var(--color-accent); border: 3px solid var(--color-surface);
  box-shadow: 0 2px 0 var(--color-accent-deep), 0 0 0 1px var(--color-accent-deep);
  transition: transform var(--duration-fast) var(--ease-bounce);
}
input[type=range]:active::-webkit-slider-thumb { transform: scale(1.12); }
/* -moz-range-track / -moz-range-progress / -moz-range-thumb: same values */
input[type=range].unset::-webkit-slider-thumb { background: var(--color-surface); border: 2px dashed var(--color-line-strong); box-shadow: none; }
```

`ui-hard.js` sets `--fill` from the slider position, for example `input.style.setProperty('--fill', pos / 10 + '%')`.

| State | Look |
|---|---|
| Untouched | Dashed, sunken value field with the italic placeholder "Drag or type". No fill, and a hollow dashed thumb in the middle. The tip line shows the range: "1 M to 2 B on the slider". Touching still counts as a guess (as now). |
| Set | Accent fill up to the thumb, solid thumb, the number in the field |
| Active (dragging or typing) | Accent row border, thumb scaled 1.12 with an 8px accent halo, and the tip line updating live |
| Checked | See below |

**Checked state:**

- **Track:** your guess becomes a ghost thumb (22px, hollow, muted ring). The real value is the marker: a 4px ink line, 26px tall, with a 10px dot on top and a halo in the surface colour so it reads on any fill. The stretch of track between guess and marker is filled with the band colour.
- **Header:** the closeness pill sits top right, e.g. `Within 8%!  +8`. It uses the band's soft fill and band text.
- **Bottom line:** "You **17 M** · Real **18.3 M**".

### 5.6 Comparison-tip line (planned)

Each Hard row reserves one line, at least 24px tall, under the slider. It exists in every state, so the layout never jumps when tips arrive.

- **Now:** it holds the slider range while untouched, and stays empty once set (or shows the range).
- **Later:** it holds the tip: a small chart icon, then "36 M ≈ **0.4× Germany**".

Format rules for the tip builder:

- **Ratio from your guess to an anchor country**, rounded to one significant figure:
  - from 1.5 upward, "≈ 2× Germany";
  - between 0.9 and 1.1, "≈ Germany";
  - below 0.5, a fraction: "≈ ⅕ of Germany".
- **Anchor:** a well-known country that is not in today's puzzle. Pick the one whose value is nearest your guess on the slider's scale (log or linear) from a fixed list of about 15 well-known countries. Never use a country from today's round, because that would give answers away.
- **For points and years categories**, use a difference instead: "3 points above Germany", "about Germany's life expectancy".
- **Accessibility:** connect the line to the input with `aria-describedby`. It updates politely: no `aria-live` while dragging, and one announcement 500ms after typing stops.
- **After checking**, the line becomes the "You … · Real …" line.

### 5.7 Action bar

The order is Back (secondary, a "←" icon on mobile), then progress text ("2 / 4 set" or "Round 1 of 3"), then the primary button. The primary reads "Check round", then "Next round →" after checking, and "Check & finish" on the last round.

- **Mobile:** sticky at the bottom.
- **Desktop:** inline at the bottom of the round card.
- **Primary button:** `btn-lg` (52px tall, `--text-lg`).

### 5.8 Buttons

| Variant | Fill | Edge | Use |
|---|---|---|---|
| Primary | `--color-accent`, text `--color-on-accent` | `--shadow-button` (4px solid) | Check, Next, Play, Share |
| Secondary | surface, 2px `--color-line-strong` inset | `--shadow-button-secondary` | Back, Review rounds, Results |
| Ghost | none, accent text | none | Low-priority links in cards |
| Disabled | sunken fill, muted text | none | Back on round 1 |

Every variant is pill-shaped, at least 44px tall, and bold `--text-md`. On press: move down 3px (2px for secondary) and swap to the pressed edge, over `--duration-instant`.

### 5.9 Results screen (current `#result`)

This is its own screen (the quick fix already shipped that), reached by "Check & finish" or "See results".

1. **Hero card:**
   - eyebrow "Daily Geo #12 · Hard · final score";
   - title by score band (section 8);
   - the score in `--text-score` (72px), e.g. **70** / 120;
   - **the mountain:** score as altitude. The goat's expression matches the band, and it stands at score ÷ max of the way up the trail. The summit flag is a perfect day. The trail behind the goat draws in gold over `--duration-celebrate`.
2. **Streak banner** (gold): goat-streak, "12 days", and "Hard streak · best 15".
3. **Actions:** Share (primary) and Review rounds (secondary), side by side.
4. "Next puzzle in 05:12:33", plus a link to the other mode if it isn't played yet.
5. **Rounds card:** one row per category with its 4 band squares and points, plus a legend.
6. **Stats card:** played, average, best and max streak, all from `loadStats` (average = totalPoints ÷ played).
7. **Share preview** (planned: share image): the existing text grid with the goat. The image version adds the mountain. Text share stays exactly as `share.js` builds it.

On desktop, the hero, streak and actions go on the left; rounds, stats and share go on the right.

### 5.10 How to play sheet

- **Mobile:** a bottom sheet with a 40×5px grabber, `--radius-xl` on the top corners, at most 88vh, scrolling inside.
- **Desktop (≥ 720px):** a centred dialog up to 640px wide.
- **Header:** the thinking goat (48px), "How to play", and a Close button (44px).
- **Body:** the same full rules text as the home screen (section 9), then the primary button "Got it, let's play".
- **Implementation:** use `<dialog>` (as the stats dialog already does); `Esc` and the scrim close it.
- **Opens from:** the top bar ?, the aside button, and automatically on a first visit.

### 5.11 Home

1. **Hero** (topographic texture):
   - "Puzzle #12";
   - "How well do you know the world?";
   - the full date, with "Other days" (the date picker);
   - goat-hello, floated right.
2. Today's categories as chips.
3. **One card per mode:**
   - not started: name, "Guess the real numbers · up to 120" and Play;
   - done: a sunken card with ✓, the score and a Results button.
4. The countdown.
5. The full rules card (section 9).

On desktop, the hero spans both columns; the cards sit left and sticky, the rules on the right.

---

## 6. Scoring as shown

From `src/hard.js` (`DEFAULT_TIERS`, `BANDS`, `closenessLabel`); the design adds no rules. A category can bring its own tiers (`scoring` in `src/categories.js`), so read each guess's result, never this table: every guess is `{ points, band, label, error, measure, answerPosition }` and every round row `{ points, max, band }`.

| Points | Within (% of the slider) | Band |
|---|---|---|
| 10 | 0.75% | great |
| 9 | 1.75% | great |
| 8 | 3% | great |
| 7 | 4.5% | close |
| 6 | 6% | close |
| 5 | 8% | close |
| 4 | 10% | close |
| 3 | 12.5% | miss |
| 2 | 16% | miss |
| 1 | 22% | miss |
| 0 | further | miss |

The same table for every category (a category's `profile` can narrow or widen it); the distance is measured on the slider, as a share of its width.

- **Words**, shown exactly as `label` gives them; "!" only on great: "Spot on!" (10), "Within 15%!" / "Within 3 points!" / "Within 2 years!" (great), "Within 45%" / "Within 12 points" (close). Misses: "Within 90%" up to 2× off, then "2.1× too high" / "3× too low"; "Off by 20 points".
- **Zones** on the checked slider (`scoringZones`): green where a guess scores 8+, orange where it scores 4+, around the real value and cut off at the slider's ends. They are the same width for every country and category.
- **Legend** (by points, true for every category): "8–10 pts", "4–7 pts", "0–3 pts".
- **Classic:** right spot 3 points (great), one place off 1 point (close), further 0 (miss).
- **Colours:** green = great, amber = close, red = miss, everywhere: rows, pills, squares and the share grid.

---

## 7. Motion

| Moment | What moves | Duration | Easing |
|---|---|---|---|
| Button press | Down 3px, edge shrinks | `--duration-instant` 80ms | `--ease-standard` |
| Hover, tab and toggle colours | Background, colour | `--duration-fast` 140ms | `--ease-standard` |
| Drag lift and drop | Row lifts and rotates, the others slide into place | `--duration-base` 220ms | `--ease-standard` |
| Slider thumb grab | Scale 1.12 and halo | `--duration-fast` | `--ease-bounce` |
| Step change (Next round) | Old card slides 24px left and fades out; new card comes from 24px right | `--duration-slow` 360ms | out `--ease-in`, in `--ease-out` |
| Sheet open | Slides up from the bottom (mobile), fades and scales from 0.97 (desktop) | `--duration-slow` | `--ease-out` |
| **Reveal** | See below | | |
| Results mountain | Gold trail draws to the goat; goat pops | `--duration-celebrate` 1200ms | `--ease-out` / `--ease-bounce` |

**Reveal sequence after Check** (about 1.4s in total; any tap skips to the end):

1. The rows lock, and the grips and inputs fade out (`--duration-fast`).
2. Row by row, `--stagger` (90ms) apart:
   - **Hard:** the marker slides from the guess to the real value over `--duration-reveal` (640ms), `--ease-out`. The band tint fills in behind it, then the pill pops in (`--ease-bounce`).
   - **Classic:** the row's band colour floods in, the points pop, and rows that were off show "Really #n".
3. The round score counts up from 0 (`--duration-reveal`).
4. The goat pops in with its expression (`goat-pop`, `--duration-celebrate`, `--ease-bounce`). On "spot-on", 12 small gold triangles burst from the goat and fall within 800ms.

Under `prefers-reduced-motion`, the tokens collapse to 1ms, so everything appears at once. The count-up shows the final number and the goat doesn't pop. No information depends on motion.

---

## 8. Topo the goat

Topo is a mountain goat in a pith helmet with its horns through the hat. Its pupils are horizontal, like real goats', which is the joke. The source is [mockups/goat/make_goats.py](mockups/goat/make_goats.py), which writes the six SVGs from shared parts. The sheet is [mockups/goat.html](mockups/goat.html).

| Expression | File | Shows when |
|---|---|---|
| hello | `goat-hello.svg` | Home before today's game; first visit |
| thinking | `goat-thinking.svg` | How to play; the desktop aside during an unchecked round; loading |
| spot-on | `goat-spot-on.svg` | A round or day ≥ 85% of max (Classic 12/12; Hard ≥ 34/40 or ≥ 102/120). Also a small pop next to any single "Spot on!" row. |
| close | `goat-close.svg` | A round or day at 50–84% of max |
| miss | `goat-miss.svg` | A round or day under 50% of max |
| streak | `goat-streak.svg` | The streak banner on results; the streak chip on milestones: 3, 7, 14, 30, 50, 100, then every 100 |

**Results titles by band:** "Summit!" (spot-on), "Good climb!" (close), "Lost in the fog" (miss).

**Sizes:** `--goat-sm` 48px (chips, sheet header, share card), `--goat-md` 96px (round reveal, aside), `--goat-lg` 160px (home hero, results; 200px on the desktop hero).

**Voice:** short, warm and a bit nerdy, never mocking. When things go badly, the goat is the one who fell over. The lines add a fact from the round when there is one ("Japan has 40 M more people than Germany"). Example lines are on the goat sheet.

The colours are fixed inside the SVGs: an ink outline on cream fur reads on both paper colours, so the goat doesn't switch with the theme. As decoration the image has `alt=""`. Where it carries the result (the hero), its alt says the result, e.g. "Topo the goat winks: close".

---

## 9. Copy

The canonical rules text is the "How to play" card in [mockups/home.html](mockups/home.html). The same text appears in the sheet. When it is built, keep it in one place (a template or a JS string), so the card and the sheet can't drift.

It covers:

- the daily puzzle and both modes;
- Classic rules and points, including keyboard reordering;
- Hard input, with typed suffixes `67`, `67M` and `1.4B`;
- untouched sliders counting as the middle;
- the full scoring table, and the percent / percentage-point / years rule;
- the band colours;
- streaks per mode, and that other days don't count;
- spoiler-free sharing.

Round hints keep the current pattern: "Most people at the top. Drag to reorder." and, after checking, "Your order, with the real values".

---

## 10. Accessibility checklist

- Text contrast is AA in both themes (section 3).
- Control outlines (`--color-line-strong`), the focus ring and the marker are at least 3:1.
- Tap targets are at least 44px, the native slider included.
- Results are never colour-only: every band also has words ("Right spot", "Within 8%!") and points. Colour-blind palettes are out of scope.
- Drag-and-drop has a keyboard path (↑ ↓, as now), and every slider has a text input.
- The reveal and the goat are announced through the existing `#message` live region, e.g. "Round 1: 22 of 40. Malaysia spot on."
- The sheet is a `<dialog>`: focus moves in and is restored on close.
- Under `prefers-reduced-motion`, all motion tokens are cut to 1ms.
- Dark mode follows the system, and a stored setting can override it through `data-theme`.

---

## 11. Mockups

| File | Screen |
|---|---|
| [index.html](mockups/index.html) | Overview: every screen at 375px and 1280px, light and dark |
| [home.html](mockups/home.html) | Home with the full rules |
| [how-to-play.html](mockups/how-to-play.html) | How to play sheet (bottom sheet on mobile, dialog on desktop) |
| [round-classic.html](mockups/round-classic.html) | Classic round, mid-drag |
| [round-classic-reveal.html](mockups/round-classic-reveal.html) | Classic round, checked (8/12) |
| [round-hard.html](mockups/round-hard.html) | Hard round: set, active and untouched rows, with the tip line |
| [round-hard-reveal.html](mockups/round-hard-reveal.html) | Hard round, checked (22/40) |
| [results.html](mockups/results.html) | Results (Hard, 70/120) |
| [goat.html](mockups/goat.html) | Topo's expressions and sizes |

Every page is responsive: resize it, or use the overview, to see mobile and desktop. Add `?theme=dark` or `?theme=light` to force a theme.

The data comes from `data/countries.json`. The Hard closeness words were produced by running `scoreGuess` (its `label`) on the example guesses.

The flag SVGs in `mockups/flags/` are copied from flag-icons (MIT), so the pages open straight from disk.

---

## 12. Not in scope here

- A colour-blind palette.
- New game modes or formats.
- Changes to scoring.
- The comparison-tip logic itself: only its slot and format rules are specified (5.6).
- The share image renderer: only its look is shown on results.

## 13. Build slices (phase 3)

1. **Tokens and fonts.** Paste the tokens and the bridge, and load the fonts. Expected: no visual regressions apart from the new palette and type.
2. **Buttons, tabs, stepper, top bar and action bar.** Includes the sticky mobile bar and the date picker moving to "Other days".
3. **Classic row.** Flag and capital, grip, drag states and checked state.
4. **Hard row.** The new slider styling with `--fill`, the value field with a unit suffix, the reserved tip line, and the checked state with the gap tint.
5. **Reveal choreography and goat reactions.** Includes the `#message` announcements.
6. **Home screen** with the full rules, plus the How to play `<dialog>` (auto-opens on a first visit).
7. **Results:** mountain, streak banner and stats card. Then the share image as a follow-up.
8. **Desktop layout:** aside, and two columns on home and results.
9. **Later:** comparison tips into the reserved line.
