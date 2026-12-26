# Daily Geo Puzzle

Daily geography game in plain JavaScript with Vite. The README covers commands, structure and data.

Every points number lives only in `src/scoring-config.js`. To change points on the live game, add a new version with a future `from` date (the file's top comment says how); edit a version in place only while testing locally.

## Adding or changing a category

Every category scores a guess by its distance from the real value on the slider, as a % of the slider's width, with one table (Hard's `tiers` in `src/scoring-config.js`). So a category's difficulty comes from its slider: how much of it the countries use, and whether it is log or linear. Follow this whenever a category is added, or its scoring, slider or data changes.

1. **Set up the slider and the words** in `src/categories.js`.
   - Values that span orders of magnitude (people, km², dollars, murder rate): a log slider, `measure: 'relative'` ("Within 60%").
   - 0–100% shares and per-100 rates: linear, `measure: 'points'`. Life expectancy: linear, `measure: 'years'`.
   - Range: just wider than the lowest and highest country, in round numbers, so the countries use most of it (aim for 70% or more). A wider range makes the category easier.
2. **Run `npm run calibrate -- <categoryId>`** and check the averages per round of 40 on the standard profile:

   | Casual | Decent | Nerd |
   |---|---|---|
   | 16–22 | 22–28 | 30–35 |

   It also checks that casual players score 0 on at most 25% of guesses and that a decent player has a green guess in most rounds. If the category is off, first look at its slider range; if the range is right, set `profile: 'strict'` or `'lenient'` (each moves a decent player by about 2 points a round). Avoid hand-written `tiers`.
3. **Choose the Classic buckets.** Run `npm run buckets` and check the category's table: 10 ranges with readable edges, each holding 7–13% of the countries. Keep `buckets: 'percentile'` (the normal choice) unless the values clump so much that this can't work; then set `buckets: 'even'` (10 equal steps across the slider, or a `bucketScale`). The script flags any range holding more than 40% of the countries: ask before narrowing an even scale.
4. **Play one think-aloud round per persona** (casual, decent, nerd). Write each guess down before looking at the answer, then note how the score felt. Save it in `docs/playtests/`.
5. **Record it:**
   - the `scoring` block, with a one-line `rationale`;
   - the entry in `docs/scoring-log.md` (calibrate prints a draft), including its "Classic buckets" line from `npm run buckets`. Add a dated "Changed" line and never rewrite old ones;
   - the category's test. `tests/scoring-log.test.js` compares every category with its log entry automatically; add a test of its own for anything unusual.
6. Run `npm test`. `tests/simulation.test.js` keeps a decent player at 70–80 of 120 a day.

To change difficulty for every category at once, change Hard's `tiers` in `src/scoring-config.js` (in a new dated version), re-run `npm run simulate`, `npm run scoring:preview` and the simulation test, and add a "Changed" line to every log entry.

If the data is refreshed, check that every country still fits its slider (a test does) and run the calibration again for categories whose range of values moved. Classic's percentile buckets move with the data too: the scoring-log test fails until each "Classic buckets" line matches `npm run buckets` again.

On Windows, if every test file fails with `Cannot read properties of undefined (reading 'config')`, run the tests from a path with a capital drive letter (`cd C:/...`).
