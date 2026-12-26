// The country pool. The data lives in countries.json, generated from World Bank data:
//   py scripts/extract_worldbank.py   (download)  then   py scripts/build_game_data.py
// Don't edit countries.json by hand; change the scripts and re-run them.
//
// Each country: { iso3, name, capital, years: { key: year }, ...one number per category key }.
// Units: population in millions, gdp and exports in billions of US$, others as in src/categories.js.

import data from './countries.json' with { type: 'json' }; // the attribute lets Node scripts load it too

export const COUNTRIES = data.countries;

/** Where the numbers come from, for a credits line. */
export const DATA_SOURCE = { source: data.source, license: data.license, fetched: data.fetched };
