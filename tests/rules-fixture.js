// Made-up scoring rules for the tests, so changing src/scoring-config.js never breaks one.
// They happen to match the points of December 2026, which the tests' examples were written for.
// Tests that check the live file read it themselves (rulesFor / SCORING).

export const TEST_RULES = Object.freeze({
  version: 1,
  from: null,
  bands: { green: 8, orange: 4 },
  easy: { pointsByPlacesOff: [3, 1] },
  classic: { pointsByBucketsOff: [10, 8, 5, 1], orderBonus: 1, roundMax: 40 },
  hard: {
    tiers: [[0.75, 10], [1.75, 9], [3, 8], [4.5, 7], [6, 6], [8, 5], [10, 4], [12.5, 3], [16, 2], [22, 1]],
    profiles: { strict: 0.8, standard: 1, lenient: 1.25 },
    categories: {},
    orderBonus: 0, // the bonus tests bring their own
    roundMax: 40,
  },
});
