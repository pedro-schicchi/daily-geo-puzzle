// The rows of the board. `key` matches a field in data/countries.js.
// Rank 1 is always the HIGHEST value. Add, remove or reorder rows here.

const oneDecimal = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

export const CATEGORIES = [
  {
    key: 'population',
    label: 'Population',
    hint: '1 = most people',
    format: (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} B` : `${oneDecimal(m)} M`),
  },
  {
    key: 'hci',
    label: 'Human Capital Index',
    hint: '1 = highest',
    format: (v) => v.toFixed(2),
  },
  {
    key: 'area',
    label: 'Area',
    hint: '1 = largest',
    format: (km2) => (km2 >= 1e6 ? `${(km2 / 1e6).toFixed(2)} M km²` : `${Math.round(km2 / 1000)}k km²`),
  },
  {
    key: 'capitalPop',
    label: 'Capital population',
    hint: '1 = biggest city',
    format: (m) => `${oneDecimal(m)} M`,
  },
  {
    key: 'gdp',
    label: 'Economy size (GDP)',
    hint: '1 = largest',
    format: (bn) => (bn >= 1000 ? `$${(bn / 1000).toFixed(1)} T` : `$${Math.round(bn)} B`),
  },
];
