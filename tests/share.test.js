import { describe, it, expect } from 'vitest';
import { shareHard, shareEasy } from '../src/share.js';
import { scoreHard, toPosition } from '../src/hard.js';
import { scoreBoard } from '../src/game.js';

const pop = { key: 'pop', slider: { min: 1, max: 1000, scale: 'log' } };
const countries = [{ pop: 100 }, { pop: 100 }, { pop: 100 }, { pop: 100 }];

describe('share grid', () => {
  it('colours Hard guesses by each cell\'s band', () => {
    // 5% off (10 pts), 35% off (7 pts), 50% off (5 pts), 2× off (3 pts)
    const guesses = { pop: [105, 135, 150, 200].map((v) => toPosition(pop, v)) };
    const text = shareHard(7, scoreHard(countries, [pop], guesses), [pop], 'https://example.test/');
    expect(text).toBe('Daily Geo #7 (Hard): 26/40\n🟩🟨🟨🟥\nhttps://example.test/');
  });

  it('colours Easy by distance from the true rank', () => {
    // True ranks 1, 3, 2, 4. Picks 1, 4, 2, 3: right spot, one off, right spot, one off.
    const board = [{ pop: 4 }, { pop: 2 }, { pop: 3 }, { pop: 1 }];
    const result = scoreBoard(board, [pop], { pop: [1, 4, 2, 3] });
    expect(shareEasy(3, result, [pop], 'u')).toBe('Daily Geo #3 (Easy): 8/12\n🟩🟨🟩🟨\nu');
    const far = scoreBoard(board, [pop], { pop: [4, 3, 2, 1] }); // 3, 0, 0, 3 off
    expect(shareEasy(3, far, [pop], 'u')).toBe('Daily Geo #3 (Easy): 6/12\n🟥🟩🟩🟥\nu');
  });

  it('marks a Hard day where any comparison tip was opened with 💡 after the score', () => {
    const guesses = { pop: [105, 135, 150, 200].map((v) => toPosition(pop, v)) };
    const result = scoreHard(countries, [pop], guesses);
    expect(shareHard(7, result, [pop], 'u', { hints: true })).toBe('Daily Geo #7 (Hard): 26/40 💡\n🟩🟨🟨🟥\nu');
    expect(shareHard(7, result, [pop], 'u', { hints: false })).toBe('Daily Geo #7 (Hard): 26/40\n🟩🟨🟨🟥\nu');
  });
});
