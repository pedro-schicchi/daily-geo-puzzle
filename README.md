# Daily Geo Puzzle

A daily geography game with two modes, each with its own 4 countries per day (never overlapping):

- **Classic:** rank the countries 1–4 across population, human capital, area, capital size and GDP. Exact rank = 3 pts, one off = 1 pt, 60 max.
- **Hard:** guess the real number with a slider (log scale where values span orders of magnitude). Up to 10 pts per slider, 200 max. Scoring and slider ranges are tunable in `src/hard.js` and `src/categories.js`.

Open a mode directly with `?mode=hard` or `?mode=classic`. Plain JavaScript, with Vite for the dev server and builds and Vitest for tests.

## Commands

First time: `npm install`

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at http://localhost:5173, reloads on every save |
| `npm run dev:phone` | Same, reachable from your phone on the same Wi-Fi (it prints the address) |
| `npm test` | Run the tests once |
| `npm run test:watch` | Re-run tests as you edit |
| `npm run simulate` | Simulated casual, decent and nerd players: every category's averages, before and now |
| `npm run calibrate -- exports` | One category's spread, simulated scores per profile, and a draft scoring-log entry |
| `npm run build` | Production build into `dist/`, the folder you upload or wrap as an app |
| `npm run preview` | Serve the built `dist/` to check it before release |

Stop a running server with `Ctrl+C`.

### Testing helpers (URL parameters)

| URL | What it does |
| --- | --- |
| `?date=2026-12-25` | Play the puzzle for another date |
| `?reset` | Wipe saved progress and stats |
| `?reset&date=2026-12-03` | Both |
| `?flags=svg` / `?flags=emoji` | Force SVG or emoji flags (normally picked per device; Windows gets SVG) |

## How a day works

Each day (`src/daily.js`, seeded by the puzzle number, so the same for everyone) draws:

- **3 categories** from `src/categories.js`, each from a different group (People, Economy,
  Geography, Health, Society, Environment). Both modes play the same 3.
- **4 countries for Classic and 4 different ones for Hard**, only from countries that have
  data for all 3 categories. (Classic's results show real values, so the modes never share
  a country.)

Each category is one round, checked one at a time; after the last, a results screen.
**Classic:** drag the countries into order (or move the focused one with the arrow keys).
**Hard:** a slider (or typed number) per country. Every category scores by how far
the guess is from the real value on the slider, as a share of its width: 10 within 0.75%, down to 1
within 22%. A miss that looks small scores well in every category. The words after Check say the
miss in the category's own terms ("Within 60%", "Within 8 points"). The reveal shades where a guess scores green or
orange. `npm run simulate` prints what simulated players average. Each category can tune its own tiers (`scoring` in `src/categories.js`; defaults
are `DEFAULT_TIERS` in `src/hard.js`). Every guess is scored into one shape, with a band
(great 8–10 pts, close 4–7, miss 0–3) that the board, summary and share grid all read.
Every category's scoring and the numbers behind it are in `docs/scoring-log.md`; to add or retune one, follow `CLAUDE.md`.

## Structure

```
index.html            page shell
public/               copied as-is into the build (manifest, icon)
tests/                Vitest tests for the game rules, daily draw and real data
styles/main.css       all styling (light + dark)
src/main.js           entry point: wires everything together
src/daily.js          date -> puzzle number -> today's categories and countries (seeded random)
src/categories.js     every category: label, group, number format, slider scale and range
src/game.js           Classic: ordering + scoring rules (pure logic, no DOM)
src/hard.js           Hard: slider mapping, typed guesses, scoring (pure logic, no DOM)
src/storage.js        saved progress + stats (localStorage)
src/ui.js             shared page parts (steps, Back / Next) + Classic page
src/ui-hard.js        Hard page (sliders)
src/sortable.js       drag-to-reorder, mouse and touch
src/share.js          share text / share sheet
data/countries.js     loads the country pool from countries.json
data/countries.json   the country pool (generated: don't edit by hand)
data/worldbank.json   raw World Bank download (generated)
data/data_sources.xlsx  candidate data sources and their review
scripts/extract_worldbank.py  downloads data/worldbank.json
scripts/build_game_data.py    worldbank.json -> countries.json (pool, names, units)
scripts/simulate-scoring.js   simulated casual, decent and nerd players, every category
scripts/calibrate.js          the same for one category, with tier proposals
public/manifest.webmanifest  lets phones "Add to Home Screen"
```

`game.js` and `daily.js` don't touch the page, so they carry over unchanged into a mobile app.
Storage sits behind `storage.js`, so it's the one place to change to use native storage.

## Data

`data/worldbank.json` holds the World Bank indicators approved in `data/data_sources.xlsx`:
every country's most recent value for each one (2010 or later), with its year.
`data/countries.json` is the game's pool built from it: countries of 3 M+ people, everyday
names, game units (population in millions, GDP and exports in $ billions). To refresh both
(Python 3, nothing to install, no API key):

```
py scripts/extract_worldbank.py && py scripts/build_game_data.py               # Windows
python3 scripts/extract_worldbank.py && python3 scripts/build_game_data.py     # macOS / Linux
npm test   # checks every value still fits its slider, and every day can be drawn
```

Refreshing the data can change past puzzles (the draw depends on which countries have data).

To add a category: add the indicator to `INDICATORS` in `extract_worldbank.py`, its unit to
`GAME_FIELDS` in `build_game_data.py`, and an entry to `src/categories.js`, then calibrate its scoring (see `CLAUDE.md`).
The data is CC BY 4.0: credit the World Bank in the game.

## Path to mobile

1. **PWA (now):** the manifest already lets users install it from the browser. Add a service worker for offline play.
2. **Native app (later):** wrap the `dist/` build with [Capacitor](https://capacitorjs.com) to get iOS/Android projects from the same code.
