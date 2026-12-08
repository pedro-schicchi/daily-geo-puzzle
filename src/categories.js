// Every category the game can ask about. Each day draws 3 of them (src/daily.js).
// `key` matches a field in data/countries.json (built by scripts/build_game_data.py).
// Classic: higher value = higher in the order (top of the list is "rank 1").
//
// `group`:   a day never draws two categories from the same group, so it doesn't get
//            e.g. GDP, GDP per capita and exports together.
// `slider`:  Hard mode. min/max are the slider's ends: fixed per category (never per day)
//            so they don't leak the answer. Every country in the pool must fall inside, or
//            (log sliders only) sit below min at exactly the start, like a 0% (a test checks).
//   scale:   'log' when values span orders of magnitude ($2 B to $31 T), so small and
//            large countries both get a usable stretch of slider; 'linear' otherwise.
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
    label: 'Population',
    group: 'People',
    hint: 'Most people at the top',
    format: (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} B` : `${number(m, 1)} M`),
    slider: { min: 1, max: 2000, scale: 'log' },
    base: 1e6,
  },
  {
    key: 'fertilityRate',
    label: 'Births per woman',
    group: 'People',
    hint: 'Most births per woman at the top',
    format: (v) => v.toFixed(1),
    slider: { min: 0, max: 7, scale: 'linear' },
    base: 1,
  },

  // ---------- Geography ----------
  {
    key: 'landArea',
    label: 'Land area',
    group: 'Geography',
    hint: 'Largest at the top',
    format: (km2) => {
      if (km2 >= 1e6) return `${(km2 / 1e6).toFixed(2)} M km²`;
      if (km2 >= 1e4) return `${Math.round(km2 / 1000)}k km²`;
      return `${number(km2, 0)} km²`;
    },
    slider: { min: 500, max: 20_000_000, scale: 'log' },
    base: 1,
  },

  // ---------- Economy ----------
  {
    key: 'gdp',
    label: 'Economy size (GDP)',
    group: 'Economy',
    hint: 'Largest economy at the top',
    format: dollarsBn,
    slider: { min: 1, max: 40_000, scale: 'log' },
    base: 1e9,
  },
  {
    key: 'gdpPerCapita',
    label: 'GDP per person',
    group: 'Economy',
    hint: 'Richest per person at the top',
    format: (usd) => `$${number(Math.round(usd), 0)}`,
    slider: { min: 100, max: 200_000, scale: 'log' },
    base: 1,
  },
  {
    key: 'exports',
    label: 'Exports',
    group: 'Economy',
    hint: 'Biggest exporter at the top',
    format: dollarsBn,
    slider: { min: 0.1, max: 5000, scale: 'log' },
    base: 1e9,
  },
  {
    key: 'agricultureEmployment',
    label: 'Jobs in farming',
    group: 'Economy',
    hint: 'Highest share of jobs at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    base: 1,
  },
  {
    key: 'militarySpending',
    label: 'Military spending (% of GDP)',
    group: 'Economy',
    hint: 'Highest share of GDP at the top',
    format: percent,
    // Log: most countries spend 0.5–3%, a few far more (Ukraine ~40%). Costa Rica's 0% sits at the start.
    slider: { min: 0.1, max: 50, scale: 'log' },
    base: 1,
  },
  {
    key: 'remittances',
    label: 'Money sent home from abroad (% of GDP)',
    group: 'Economy',
    hint: 'Highest share of GDP at the top',
    format: percent,
    slider: { min: 0.01, max: 100, scale: 'log' },
    base: 1,
  },

  // ---------- Health ----------
  {
    key: 'lifeExpectancy',
    label: 'Life expectancy',
    group: 'Health',
    hint: 'Longest lives at the top',
    format: (years) => `${years.toFixed(1)} yrs`,
    slider: { min: 50, max: 90, scale: 'linear' },
    base: 1,
  },
  {
    key: 'roadDeaths',
    label: 'Road deaths',
    group: 'Health',
    hint: 'Most deaths per 100,000 people at the top',
    format: per100k,
    slider: { min: 1, max: 100, scale: 'log' },
    base: 1,
  },

  // ---------- Society ----------
  {
    key: 'internetUsers',
    label: 'Internet users',
    group: 'Society',
    hint: 'Highest share of people online at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    base: 1,
  },
  {
    key: 'mobileSubscriptions',
    label: 'Mobile phone contracts',
    group: 'Society',
    hint: 'Most per 100 people at the top',
    format: (v) => `${Math.round(v)} per 100`,
    // Often above 100: many people have several SIMs.
    slider: { min: 0, max: 250, scale: 'linear' },
    base: 1,
  },
  {
    key: 'womenInParliament',
    label: 'Women in parliament',
    group: 'Society',
    hint: 'Highest share of seats at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    base: 1,
  },
  {
    key: 'homicideRate',
    label: 'Murder rate',
    group: 'Society',
    hint: 'Most murders per 100,000 people at the top',
    format: per100k,
    slider: { min: 0.05, max: 100, scale: 'log' },
    base: 1,
  },

  // ---------- Environment ----------
  {
    key: 'forestCover',
    label: 'Forest cover',
    group: 'Environment',
    hint: 'Most forested at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    base: 1,
  },
  {
    key: 'arableLand',
    label: 'Farmland (arable)',
    group: 'Environment',
    hint: 'Highest share of land at the top',
    format: percent,
    slider: { min: 0, max: 100, scale: 'linear' },
    base: 1,
  },
];
