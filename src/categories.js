// Every category the game can ask about. Each day draws 3 of them (src/daily.js).
//
// ---------- Tuning how Hard mode scores a category ----------
// Every category scores a guess by how far it is from the real value on the slider, as a share
// of the slider's width (hard.tiers in src/scoring-config.js). So the slider's range is part of the
// difficulty: a wider range makes the same miss cover less of the track. Each category has
//     scoring: { measure, profile, tiers, rationale }
//   measure: how the miss is put into words; it never changes the points.
//            'relative' (the default): "Within 60%", "2.1× too high", for values that span
//                       orders of magnitude (log sliders) and other ratios.
//            'points':  "Within 8 points", for 0–100% shares and per-100 rates.
//            'years':   "Within 2 years", for life expectancy.
//   profile: optional: 'strict', 'standard' (the default) or 'lenient'. Narrows or widens the
//            default table (hard.profiles in src/scoring-config.js), to make one category harder or easier.
//   tiers:   optional, and better avoided: a whole table of its own, [[maxDistance, points], ...],
//            closest first, distances in % of the slider. Wins over profile. Rows go from 10
//            points down, distances growing and points falling each row (a test checks).
//   rationale: why, in one line. The numbers behind it are in docs/scoring-log.md, which must
//            be updated with any change here (a test checks). How to: CLAUDE.md.
// The colours come from the points (bands in src/scoring-config.js: 8–10 green, 4–7 amber, 0–3 red), so a
// retuned category needs nothing else changed.

// `key` matches a field in data/countries.json (built by scripts/build_game_data.py).
// Easy: higher value = higher in the order (top of the list is "rank 1").
//
// `group`:   a day never draws two categories from the same group, so it doesn't get
//            e.g. GDP, GDP per capita and exports together.
// `slider`:  Hard mode. min/max are the slider's ends: fixed per category (never per day)
//            so they don't leak the answer. Every country in the pool must fall inside, or
//            (log sliders only) sit below min at exactly the start, like a 0% (a test checks).
//   scale:   'log' when values span orders of magnitude ($2 B to $31 T), so small and
//            large countries both get a usable stretch of slider; 'linear' otherwise.
// `tipAnchors`: Hard mode's comparison tips (src/tips.js): [first choice, backup], both
//            from DEFAULT_ANCHORS. The tip compares with the first, or the backup when the first
//            is in today's puzzle or has no data. Chosen near the middle of the slider, so the
//            comparison is a reference point, not a near-answer.
// `scoring`: how Hard mode scores a guess (see "Tuning" above).
// `buckets`: Classic mode's 10 ranges (src/buckets.js). 'percentile': about 10% of the countries
//            each, the normal choice. 'even': 10 equal steps across the slider (or `bucketScale`
//            { min, max }), for a category whose values clump so much that readable edges can't
//            give 10 ranges of 7–13% each. Check with `npm run buckets`; see CLAUDE.md.
// `base`:    what one unit of the data is worth. Hard mode reads a bare typed number in the
//            data's unit ("67" people = 67 M) and k / M / B / T suffixes as absolute amounts
//            ("1.4B" people = 1,400 M).

const number = (n, maxDigits) => n.toLocaleString('en-US', { maximumFractionDigits: maxDigits });
/** 3 significant digits below 100 (0.0126, 3.46, 26.9), whole numbers from 100 up (125, 1,234). */
const short = (n) => (n < 100 ? number(Number(n.toPrecision(3)), 6) : number(Math.round(n), 0));
const percent = (v) => `${short(v)}%`;
const dollarsBn = (bn) => (bn >= 1000 ? `$${(bn / 1000).toFixed(1)} T` : `$${short(bn)} B`);
const per100k = (v) => `${short(v)} per 100k`;

export const CATEGORIES = [
  // ---------- People ----------
  {
    key: 'population',
    tipAnchors: ['CA', 'ES'],
    label: 'Population',
    group: 'People',
    hint: 'Most people at the top',
    format: (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} B` : `${number(m, 1)} M`),
    slider: { min: 1, max: 2000, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1e6,
  },
  {
    key: 'fertilityRate',
    tipAnchors: ['EG', 'NG'],
    label: 'Births per woman',
    group: 'People',
    hint: 'Most births per woman at the top',
    // Two decimals: values bunch between 1 and 3, and Hard's "Within 9%" needs 1.55 vs 1.68, not 1.5 vs 1.7.
    format: (v) => v.toFixed(2),
    slider: { min: 0, max: 7, scale: 'linear' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },

  // ---------- Geography ----------
  {
    key: 'landArea',
    tipAnchors: ['GB', 'IT'],
    label: 'Land area',
    group: 'Geography',
    hint: 'Largest at the top',
    format: (km2) => {
      if (km2 >= 1e6) return `${(km2 / 1e6).toFixed(2)} M km²`;
      if (km2 >= 1e4) return `${Math.round(km2 / 1000)}k km²`;
      return `${number(km2, 0)} km²`;
    },
    slider: { min: 500, max: 20_000_000, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },

  // ---------- Economy ----------
  {
    key: 'gdp',
    tipAnchors: ['EG', 'ZA'],
    label: 'Economy size (GDP)',
    group: 'Economy',
    hint: 'Largest economy at the top',
    format: dollarsBn,
    slider: { min: 1, max: 40_000, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1e9,
  },
  {
    key: 'gdpPerCapita',
    tipAnchors: ['ZA', 'EG'],
    label: 'GDP per person',
    group: 'Economy',
    hint: 'Richest per person at the top',
    format: (usd) => `$${number(Math.round(usd), 0)}`,
    slider: { min: 100, max: 200_000, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'exports',
    tipAnchors: ['EG', 'ZA'],
    label: 'Exports',
    group: 'Economy',
    hint: 'Biggest exporter at the top',
    format: dollarsBn,
    slider: { min: 0.1, max: 5000, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1e9,
  },
  {
    key: 'agricultureEmployment',
    tipAnchors: ['IN', 'NG'],
    label: 'Jobs in farming',
    group: 'Economy',
    hint: 'Highest share of jobs at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    scoring: { measure: 'points', rationale: 'standard: scored by slider distance like every category; misses said in percentage points' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'militarySpending',
    tipAnchors: ['DE', 'GB'],
    label: 'Military spending (% of GDP)',
    group: 'Economy',
    hint: 'Highest share of GDP at the top',
    format: percent,
    // Log: most countries spend 0.5–3%, a few far more (Ukraine ~40%). Costa Rica's 0% sits at the start.
    slider: { min: 0.1, max: 50, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'remittances',
    tipAnchors: ['FR', 'IT'],
    label: 'Money sent home from abroad (% of GDP)',
    group: 'Economy',
    hint: 'Highest share of GDP at the top',
    format: percent,
    slider: { min: 0.01, max: 100, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },

  // ---------- Health ----------
  {
    key: 'lifeExpectancy',
    tipAnchors: ['IN', 'EG'],
    label: 'Life expectancy',
    group: 'Health',
    hint: 'Longest lives at the top',
    format: (years) => `${years.toFixed(1)} yrs`,
    slider: { min: 50, max: 90, scale: 'linear' },
    scoring: { measure: 'years', rationale: 'standard: scored by slider distance like every category; misses said in years' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'roadDeaths',
    tipAnchors: ['US', 'EG'],
    label: 'Road deaths',
    group: 'Health',
    hint: 'Most deaths per 100,000 people at the top',
    format: per100k,
    slider: { min: 1, max: 100, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },

  // ---------- Society ----------
  {
    key: 'internetUsers',
    tipAnchors: ['NG', 'IN'],
    label: 'Internet users',
    group: 'Society',
    hint: 'Highest share of people online at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    scoring: { measure: 'points', rationale: 'standard: scored by slider distance like every category; misses said in percentage points' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'mobileSubscriptions',
    tipAnchors: ['GB', 'DE'],
    label: 'Mobile phone contracts',
    group: 'Society',
    hint: 'Most per 100 people at the top',
    format: (v) => `${Math.round(v)} per 100`,
    // Often above 100: many people have several SIMs.
    slider: { min: 0, max: 250, scale: 'linear' },
    scoring: { measure: 'points', rationale: 'standard: scored by slider distance like every category; misses said in percentage points' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'womenInParliament',
    tipAnchors: ['MX', 'AU'],
    label: 'Women in parliament',
    group: 'Society',
    hint: 'Highest share of seats at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    scoring: { measure: 'points', rationale: 'standard: scored by slider distance like every category; misses said in percentage points' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'homicideRate',
    tipAnchors: ['CA', 'IN'],
    label: 'Murder rate',
    group: 'Society',
    hint: 'Most murders per 100,000 people at the top',
    format: per100k,
    slider: { min: 0.05, max: 100, scale: 'log' },
    scoring: { measure: 'relative', rationale: 'standard: scored by slider distance like every category; misses said as a ratio' },
    buckets: 'percentile',
    base: 1,
  },

  // ---------- Environment ----------
  {
    key: 'forestCover',
    tipAnchors: ['RU', 'CA'],
    label: 'Forest cover',
    group: 'Environment',
    hint: 'Most forested at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    scoring: { measure: 'points', rationale: 'standard: scored by slider distance like every category; misses said in percentage points' },
    buckets: 'percentile',
    base: 1,
  },
  {
    key: 'arableLand',
    tipAnchors: ['IN', 'NG'],
    label: 'Farmland (arable)',
    group: 'Environment',
    hint: 'Highest share of land at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    scoring: { measure: 'points', profile: 'strict', rationale: 'strict: the countries only use 60% of the 0–100% slider, which made it the easiest category' },
    buckets: 'percentile',
    base: 1,
  },
];
