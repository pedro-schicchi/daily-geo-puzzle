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
| `npm run build` | Production build into `dist/`, the folder you upload or wrap as an app |
| `npm run preview` | Serve the built `dist/` to check it before release |

Stop a running server with `Ctrl+C`.

### Testing helpers (URL parameters)

| URL | What it does |
| --- | --- |
| `?date=2026-12-25` | Play the puzzle for another date |
| `?reset` | Wipe saved progress and stats |
| `?reset&date=2026-12-03` | Both |

## Structure

```
index.html            page shell
public/               copied as-is into the build (manifest, icon)
tests/                Vitest tests for the game rules and daily logic
styles/main.css       all styling (light + dark)
src/main.js           entry point: wires everything together
src/daily.js          date -> puzzle number -> today's 4 countries (seeded random)
src/categories.js     the rows to rank, their labels and number formatting
src/game.js           Classic: ranking + scoring rules (pure logic, no DOM)
src/hard.js           Hard: slider mapping + scoring rules (pure logic, no DOM)
src/storage.js        saved progress + stats (localStorage)
src/ui.js             shared page parts + Classic board
src/ui-hard.js        Hard board (sliders)
src/share.js          share text / share sheet
data/countries.js     country pool + stats (PLACEHOLDER numbers, verify before launch)
public/manifest.webmanifest  lets phones "Add to Home Screen"
```

`game.js` and `daily.js` don't touch the page, so they carry over unchanged into a mobile app.
Storage sits behind `storage.js`, so it's the one place to change to use native storage.

## Path to mobile

1. **PWA (now):** the manifest already lets users install it from the browser. Add a service worker for offline play.
2. **Native app (later):** wrap the `dist/` build with [Capacitor](https://capacitorjs.com) to get iOS/Android projects from the same code.
