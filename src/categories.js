// The rows of the board. `key` matches a field in data/countries.js.
// Rank 1 is always the HIGHEST value. Add, remove or reorder rows here.
//
// `slider` is used by Hard mode, where players guess the actual number.
//   min/max: the slider's ends. Fixed per category (never per day) so they don't leak the answer.
//            Every country in the pool must fall inside (a test checks this).
//   scale:   'log' when values span orders of magnitude (5 M to 1.4 B people), so that
//            small and large countries both get a usable stretch of slider; else 'linear'.

const oneDecimal = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

export const CATEGORIES = [
  {
    key: 'population',
    label: 'Population',
    hint: '1 = most people',
    format: (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} B` : `${oneDecimal(m)} M`),
    slider: { min: 1, max: 2000, scale: 'log' },
  },
  {
    key: 'hci',
    label: 'Human Capital Index',
    hint: '1 = highest',
    format: (v) => v.toFixed(2),
    slider: { min: 0.3, max: 0.9, scale: 'linear' },
  },
  {
    key: 'area',
    label: 'Area',
    hint: '1 = largest',
    format: (km2) => (km2 >= 1e6 ? `${(km2 / 1e6).toFixed(2)} M km²` : `${Math.round(km2 / 1000)}k km²`),
    slider: { min: 10_000, max: 20_000_000, scale: 'log' },
  },
  {
    key: 'capitalPop',
    label: 'Capital population',
    hint: '1 = biggest city',
    format: (m) => `${oneDecimal(m)} M`,
    slider: { min: 0.1, max: 50, scale: 'log' },
  },
  {
    key: 'gdp',
    label: 'Economy size (GDP)',
    hint: '1 = largest',
    format: (bn) => (bn >= 1000 ? `$${(bn / 1000).toFixed(1)} T` : `$${Math.round(bn)} B`),
    slider: { min: 50, max: 30_000, scale: 'log' },
  },
];
