// Runs before every test file: score with the made-up rules, not the live ones.
import { useRules } from '../src/scoring.js';
import { TEST_RULES } from './rules-fixture.js';

useRules(TEST_RULES);
