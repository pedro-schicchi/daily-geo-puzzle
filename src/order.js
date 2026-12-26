// The order bonus, shared by Classic and Hard: after a round's guesses are scored, each country
// placed in the right order earns the mode's orderBonus. Pure logic, no DOM.
//
// A country is in the right order when it is on the correct side (higher or lower) of each of the
// other countries in the round. For any two countries:
//   - real values equal: any order is right;
//   - guesses differ: right when they go the same way as the real values;
//   - guesses equal (the same bucket in Classic, the same slider spot in Hard): right only when
//     `tieIsRight` says so. Classic: their real values share a bucket too, so putting all four
//     in one bucket earns nothing for free. Hard: never (the real values differ).
// The bonus belongs to the round: it never changes a guess's own points, colour or emoji.

const sign = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);

/**
 * Which countries are in the right order: [true, false, ...], one per country.
 *   guesses: comparable guesses (bucket indexes, slider positions); reals: the exact real values
 *   tieIsRight(i, j): whether two equal guesses count as right (their real values differ)
 */
export function inOrder(guesses, reals, { tieIsRight = () => false } = {}) {
  const pairRight = (i, j) => {
    if (reals[i] === reals[j]) return true;
    if (guesses[i] === guesses[j]) return tieIsRight(i, j);
    return sign(guesses[i] - guesses[j]) === sign(reals[i] - reals[j]);
  };
  return guesses.map((_, i) => guesses.every((__, j) => i === j || pairRight(i, j)));
}

/**
 * A round's score with the bonus: { points, guessPoints, bonus: { perCountry, earned, points, capped } }.
 *   guessPoints: the guesses' own points; earned: inOrder's answer; perCountry: the mode's orderBonus
 *   roundMax: the cap. bonus.points is what the bonus added after the cap; capped says the cap cut it.
 */
export function withOrderBonus(guessPoints, earned, perCountry, roundMax) {
  const full = perCountry * earned.filter(Boolean).length;
  const points = Math.min(roundMax, guessPoints + full);
  return { points, guessPoints, bonus: { perCountry, earned, points: points - guessPoints, full, capped: points < guessPoints + full } };
}
