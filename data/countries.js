// Country pool. Each day 4 of these are drawn at random (same 4 for everyone).
//
// PLACEHOLDER DATA: rough approximations, not verified. Check against a real source before launch.
// Units:
//   population   millions of people
//   hci          Human Capital Index, 0–1
//   area         km²
//   capitalPop   capital city (urban area), millions of people
//   gdp          nominal GDP, billions of US$

export const COUNTRIES = [
  { name: 'Argentina',      capital: 'Buenos Aires',     population: 46.0,   hci: 0.60, area: 2_780_400,  capitalPop: 15.6, gdp: 640 },
  { name: 'Australia',      capital: 'Canberra',         population: 26.6,   hci: 0.77, area: 7_692_024,  capitalPop: 0.47, gdp: 1720 },
  { name: 'Brazil',         capital: 'Brasília',         population: 216.4,  hci: 0.55, area: 8_515_767,  capitalPop: 4.8,  gdp: 2170 },
  { name: 'Canada',         capital: 'Ottawa',           population: 40.1,   hci: 0.80, area: 9_984_670,  capitalPop: 1.5,  gdp: 2140 },
  { name: 'Chile',          capital: 'Santiago',         population: 19.6,   hci: 0.65, area: 756_102,    capitalPop: 6.9,  gdp: 335 },
  { name: 'China',          capital: 'Beijing',          population: 1410,   hci: 0.65, area: 9_596_961,  capitalPop: 21.9, gdp: 17800 },
  { name: 'Colombia',       capital: 'Bogotá',           population: 52.1,   hci: 0.60, area: 1_141_748,  capitalPop: 11.5, gdp: 364 },
  { name: 'Egypt',          capital: 'Cairo',            population: 112.7,  hci: 0.49, area: 1_002_450,  capitalPop: 22.2, gdp: 395 },
  { name: 'Ethiopia',       capital: 'Addis Ababa',      population: 126.5,  hci: 0.38, area: 1_104_300,  capitalPop: 5.7,  gdp: 160 },
  { name: 'France',         capital: 'Paris',            population: 68.2,   hci: 0.76, area: 643_801,    capitalPop: 11.1, gdp: 3030 },
  { name: 'Germany',        capital: 'Berlin',           population: 84.5,   hci: 0.75, area: 357_022,    capitalPop: 4.6,  gdp: 4460 },
  { name: 'Greece',         capital: 'Athens',           population: 10.3,   hci: 0.69, area: 131_957,    capitalPop: 3.2,  gdp: 243 },
  { name: 'India',          capital: 'New Delhi',        population: 1428,   hci: 0.49, area: 3_287_263,  capitalPop: 33.8, gdp: 3550 },
  { name: 'Indonesia',      capital: 'Jakarta',          population: 277.5,  hci: 0.54, area: 1_904_569,  capitalPop: 11.2, gdp: 1370 },
  { name: 'Iran',           capital: 'Tehran',           population: 89.2,   hci: 0.59, area: 1_648_195,  capitalPop: 9.5,  gdp: 400 },
  { name: 'Italy',          capital: 'Rome',             population: 58.9,   hci: 0.73, area: 301_340,    capitalPop: 4.3,  gdp: 2250 },
  { name: 'Japan',          capital: 'Tokyo',            population: 124.5,  hci: 0.80, area: 377_975,    capitalPop: 37.2, gdp: 4210 },
  { name: 'Kenya',          capital: 'Nairobi',          population: 55.1,   hci: 0.55, area: 580_367,    capitalPop: 5.3,  gdp: 108 },
  { name: 'Mexico',         capital: 'Mexico City',      population: 128.5,  hci: 0.61, area: 1_964_375,  capitalPop: 22.3, gdp: 1790 },
  { name: 'Morocco',        capital: 'Rabat',            population: 37.8,   hci: 0.50, area: 446_550,    capitalPop: 1.9,  gdp: 141 },
  { name: 'Netherlands',    capital: 'Amsterdam',        population: 17.9,   hci: 0.79, area: 41_850,     capitalPop: 1.2,  gdp: 1120 },
  { name: 'New Zealand',    capital: 'Wellington',       population: 5.2,    hci: 0.76, area: 268_021,    capitalPop: 0.43, gdp: 253 },
  { name: 'Nigeria',        capital: 'Abuja',            population: 223.8,  hci: 0.36, area: 923_768,    capitalPop: 3.8,  gdp: 363 },
  { name: 'Norway',         capital: 'Oslo',             population: 5.5,    hci: 0.78, area: 385_207,    capitalPop: 1.1,  gdp: 485 },
  { name: 'Pakistan',       capital: 'Islamabad',        population: 240.5,  hci: 0.41, area: 881_913,    capitalPop: 1.2,  gdp: 338 },
  { name: 'Peru',           capital: 'Lima',             population: 34.4,   hci: 0.58, area: 1_285_216,  capitalPop: 11.2, gdp: 268 },
  { name: 'Philippines',    capital: 'Manila',           population: 117.3,  hci: 0.52, area: 300_000,    capitalPop: 14.9, gdp: 437 },
  { name: 'Poland',         capital: 'Warsaw',           population: 36.7,   hci: 0.75, area: 312_696,    capitalPop: 1.8,  gdp: 811 },
  { name: 'Portugal',       capital: 'Lisbon',           population: 10.4,   hci: 0.77, area: 92_212,     capitalPop: 3.0,  gdp: 287 },
  { name: 'Russia',         capital: 'Moscow',           population: 144.4,  hci: 0.68, area: 17_098_246, capitalPop: 12.7, gdp: 2020 },
  { name: 'Saudi Arabia',   capital: 'Riyadh',           population: 36.9,   hci: 0.57, area: 2_149_690,  capitalPop: 7.7,  gdp: 1070 },
  { name: 'South Africa',   capital: 'Pretoria',         population: 60.4,   hci: 0.43, area: 1_221_037,  capitalPop: 2.8,  gdp: 377 },
  { name: 'South Korea',    capital: 'Seoul',            population: 51.7,   hci: 0.81, area: 100_210,    capitalPop: 10.0, gdp: 1710 },
  { name: 'Spain',          capital: 'Madrid',           population: 48.3,   hci: 0.74, area: 505_990,    capitalPop: 6.8,  gdp: 1580 },
  { name: 'Sweden',         capital: 'Stockholm',        population: 10.5,   hci: 0.79, area: 450_295,    capitalPop: 1.7,  gdp: 594 },
  { name: 'Thailand',       capital: 'Bangkok',          population: 71.8,   hci: 0.61, area: 513_120,    capitalPop: 11.1, gdp: 515 },
  { name: 'Turkey',         capital: 'Ankara',           population: 85.3,   hci: 0.64, area: 783_562,    capitalPop: 5.9,  gdp: 1110 },
  { name: 'United Kingdom', capital: 'London',           population: 67.7,   hci: 0.78, area: 243_610,    capitalPop: 9.6,  gdp: 3340 },
  { name: 'United States',  capital: 'Washington, D.C.', population: 334.9,  hci: 0.70, area: 9_833_520,  capitalPop: 5.4,  gdp: 27360 },
  { name: 'Vietnam',        capital: 'Hanoi',            population: 98.9,   hci: 0.69, area: 331_212,    capitalPop: 5.3,  gdp: 430 },
];
