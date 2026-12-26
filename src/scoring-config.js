// Every points number in the game, for every mode. Data only: the rules that read it are in
// src/scoring.js, and nothing else in the game holds a points number.
//
// ---------- How to change the points ----------
// On the live game: copy the last version below, give it the next `version` number and a `from`
// date in the future (the first puzzle date it applies to), and change what you want in the copy.
// Everyone playing the same puzzle then gets the same rules, and past scores never change.
// While testing locally, you can edit a version in place.
//
// Then run `npm test` (it validates this file, as does `npm run dev`) and `npm run scoring:preview`,
// which plays simulated players on your new version and the one before it, side by side.
//
//   bands:   colour by points per guess: green from `green` up, orange from `orange`, red below.
//   easy:    pointsByPlacesOff[n]: points for a country n places from its real rank. Further: 0.
//   classic: pointsByBucketsOff[n]: points for a guess n ranges (buckets) from the right one,
//            too high or too low. Further: 0.
//   orderBonus (classic and hard): points per country placed in the right order against the
//            other three, added to the round (never to a guess). 0 turns it off, with its rule
//            and its line on the reveal.
//   hard:    tiers: [[distance, points], ...], closest first. Distance is how far the guess is
//            from the real value on the slider, in % of its width. Further than the last row: 0.
//            profiles: how much wider (lenient) or narrower (strict) a category's tiers are; a
//            category picks one with scoring.profile in src/categories.js.
//            categories: optional, per category key: { profile } or { tiers }, winning over
//            src/categories.js for puzzles of this version. Use it to retune one category on
//            the live game, so its past scores stay as they were.
//   roundMax (classic and hard): the most a round can score, the bonus included.
// Points never go up as the miss grows, and none is negative (the tests check).

export const SCORING = [
  {
    version: 1,
    from: null, // every puzzle before version 2 starts
    bands: { green: 8, orange: 4 },
    easy: { pointsByPlacesOff: [3, 1] },
    classic: { pointsByBucketsOff: [10, 8, 5, 1], orderBonus: 1, roundMax: 40 }, // earlier puzzles played in Classic
    hard: {
      tiers: [[0.75, 10], [1.75, 9], [3, 8], [4.5, 7], [6, 6], [8, 5], [10, 4], [12.5, 3], [16, 2], [22, 1]],
      profiles: { strict: 0.8, standard: 1, lenient: 1.25 },
      categories: {},
      orderBonus: 0,
      roundMax: 40,
    },
  },
  {
    version: 2,
    from: '2026-12-27', // the first puzzle with Classic and Hard's order bonus: set to the day this ships
    bands: { green: 8, orange: 4 },
    easy: { pointsByPlacesOff: [3, 1] },
    classic: { pointsByBucketsOff: [10, 8, 5, 1], orderBonus: 1, roundMax: 40 },
    hard: {
      tiers: [[0.75, 10], [1.75, 9], [3, 8], [4.5, 7], [6, 6], [8, 5], [10, 4], [12.5, 3], [16, 2], [22, 1]],
      profiles: { strict: 0.8, standard: 1, lenient: 1.25 },
      categories: {},
      orderBonus: 1,
      roundMax: 40,
    },
  },
];
