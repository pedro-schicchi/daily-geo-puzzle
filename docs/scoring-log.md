# Scoring log

How Hard mode scores each category and why, one entry per category. `tests/scoring-log.test.js` checks that the title and Tiers lines match `src/categories.js`.

- When a category's scoring changes, update its entry and add a new dated "Changed" line. Never rewrite old "Changed" lines.
- `npm run calibrate -- <categoryId>` prints a draft entry. The routine is in [CLAUDE.md](../CLAUDE.md).
- "Sim per round" is the average for simulated players over real daily rounds, out of 40.
- "Classic buckets" is the category's 10 ranges in Classic mode: percentile (about 10% of countries each) or even (equal steps), with the edges and the countries in each range. `npm run buckets` prints them.
- "Spread" says how much of the slider the countries use, and how much of it a 2× error and a miss of 10 places in the ranking cover at the middle country. Every category scores by distance on the slider, so these show how hard its slider makes it.

### Population (`population`) | slider, said as relative | standard | 2026-12-22
Spread: 3.1 M to 1.46 B, 135 countries, on a log slider of 1 M to 2.00 B; the countries use 81% of it; at the middle country 2× off = 9.1% and 10 places = 4.6% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 5 M, 6 M, 8 M, 11 M, 15 M, 20 M, 35 M, 50 M, 100 M; countries per range 10 12 12 15 12 10 17 16 15 16
Sim per round (casual / decent / nerd): 19.9 / 26.3 / 33.4; casual zeros 8%; decent rounds with a green 88%
Playtest: 3 rounds. Percentile scoring (21 Dec) was harsh on near misses mid-table; slider scoring gives them back (Jordan 9 M for 11.5 M: 7 → 4 → 7). A real round 6.4–14% of the slider off scored 12/40, against 22/40 for farming guesses 2–13.5% off.
Changed: 2026-12-21 moved from ratio to percentile scoring, with 0 beyond 6× off
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 15.7 / 22.7 / 31.6 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Births per woman (`fertilityRate`) | slider, said as relative | standard | 2026-12-22
Spread: 0.75 to 6.03, 135 countries, on a linear slider of 0.00 to 7.00; the countries use 75% of it; at the middle country 2× off = 22.9% and 10 places = 3.7% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 1.30, 1.44, 1.50, 1.80, 2.00, 2.50, 3.00, 3.80, 4.40; countries per range 16 12 10 15 10 16 13 16 13 14
Sim per round (casual / decent / nerd): 20.6 / 26.0 / 32.7; casual zeros 13%; decent rounds with a green 92%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 27.0 / 31.9 / 36.7 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Land area (`landArea`) | slider, said as relative | standard | 2026-12-22
Spread: 725 km² to 16.38 M km², 135 countries, on a log slider of 500 km² to 20.00 M km²; the countries use 95% of it; at the middle country 2× off = 6.5% and 10 places = 2.6% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 50k km², 80k km², 120k km², 200k km², 300k km², 400k km², 600k km², 1.00 M km², 2.00 M km²; countries per range 16 11 14 13 12 12 14 15 16 12
Sim per round (casual / decent / nerd): 20.6 / 26.3 / 33.0; casual zeros 6%; decent rounds with a green 89%
Playtest: 1 round. Fair under every scoring; the decent persona went 33 → 29 → 36.
Changed: 2026-12-21 moved from ratio to percentile scoring, with 0 beyond 6× off
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 12.9 / 19.2 / 28.5 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Economy size (GDP) (`gdp`) | slider, said as relative | standard | 2026-12-22
Spread: $2.06 B to $30.8 T, 134 countries, on a log slider of $1 B to $40.0 T; the countries use 91% of it; at the middle country 2× off = 6.5% and 10 places = 2.6% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges $15 B, $25 B, $40 B, $70 B, $100 B, $200 B, $400 B, $600 B, $2.0 T; countries per range 10 16 14 12 10 17 15 13 16 11
Sim per round (casual / decent / nerd): 19.0 / 25.3 / 32.4; casual zeros 8%; decent rounds with a green 86%
Playtest: 1 round. Tiny economies felt harsh on ratios (Mauritania at half its value scored 3); slider scoring gives 5 (6.3% of the slider off).
Changed: 2026-12-21 moved from ratio to percentile scoring, with 0 beyond 6× off
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 11.5 / 17.8 / 27.4 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### GDP per person (`gdpPerCapita`) | slider, said as relative | standard | 2026-12-22
Spread: $234 to $131,600, 134 countries, on a log slider of $100 to $200,000; the countries use 83% of it; at the middle country 2× off = 9.1% and 10 places = 3.5% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges $1,000, $1,500, $3,000, $4,000, $6,000, $10,000, $16,000, $30,000, $50,000; countries per range 14 13 15 13 13 15 10 14 10 17
Sim per round (casual / decent / nerd): 17.5 / 24.1 / 32.1; casual zeros 12%; decent rounds with a green 79%
Playtest: none yet
Changed: 2026-12-21 moved from ratio to percentile scoring, with 0 beyond 6× off
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 13.4 / 20.1 / 29.8 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Exports (`exports`) | slider, said as relative | standard | 2026-12-22
Spread: $0.375 B to $4.1 T, 128 countries, on a log slider of $0.1 B to $5.0 T; the countries use 86% of it; at the middle country 2× off = 6.4% and 10 places = 4.0% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges $2 B, $5 B, $10 B, $20 B, $40 B, $80 B, $200 B, $400 B, $800 B; countries per range 9 11 15 15 15 14 16 9 11 13
Sim per round (casual / decent / nerd): 17.9 / 24.2 / 31.9; casual zeros 10%; decent rounds with a green 81%
Playtest: 2 rounds. Small exporters felt harsh on ratios (Niger $2.05 B for $3.41 B scored 3); 8 with percentiles, 6 with slider scoring (4.7% of the slider off).
Changed: 2026-12-21 moved from ratio to percentile scoring, with 0 beyond 6× off
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 10.3 / 16.1 / 26.3 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Jobs in farming (`agricultureEmployment`) | slider, said as points | standard | 2026-12-22
Spread: 0.0954% to 85.3%, 135 countries, on a linear slider of 0% to 100%; the countries use 85% of it; at the middle country 2× off = 13.5% and 10 places = 5.5% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 2%, 4%, 7%, 10%, 15%, 25%, 33%, 44%, 60%; countries per range 12 16 11 10 11 16 15 16 15 13
Sim per round (casual / decent / nerd): 19.2 / 24.9 / 32.2; casual zeros 16%; decent rounds with a green 89%
Playtest: 1 real round. Farming used to be the easy one (28/40); 22/40 now, for guesses 2–13.5% of the slider off.
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 24.2 / 30.0 / 36.1 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Military spending (% of GDP) (`militarySpending`) | slider, said as relative | standard | 2026-12-22
Spread: 0% to 39.6%, 131 countries, on a log slider of 0.1% to 50%; the countries use 96% of it; at the middle country 2× off = 11.2% and 10 places = 2.2% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 0.6%, 1%, 1.2%, 1.5%, 2%, 2.2%, 2.5%, 3%, 5%; countries per range 14 17 10 13 15 13 12 10 17 10
Sim per round (casual / decent / nerd): 21.9 / 27.2 / 33.3; casual zeros 7%; decent rounds with a green 93%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 20.3 / 26.2 / 32.8 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Money sent home from abroad (% of GDP) (`remittances`) | slider, said as relative | standard | 2026-12-22
Spread: 0.0126% to 57.7%, 123 countries, on a log slider of 0.01% to 100%; the countries use 92% of it; at the middle country 2× off = 7.5% and 10 places = 3.2% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 0.1%, 0.2%, 0.5%, 1%, 2%, 2.7%, 4.4%, 8%, 15%; countries per range 12 10 12 10 12 15 15 14 13 10
Sim per round (casual / decent / nerd): 16.9 / 23.3 / 31.4; casual zeros 15%; decent rounds with a green 81%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 11.1 / 17.3 / 27.3 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Life expectancy (`lifeExpectancy`) | slider, said as years | standard | 2026-12-22
Spread: 54.6 yrs to 84.6 yrs, 135 countries, on a linear slider of 50.0 yrs to 90.0 yrs; the countries use 75% of it; at the middle country 2× off = 50.0% and 10 places = 4.2% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 62.0 yrs, 66.0 yrs, 68.0 yrs, 70.0 yrs, 73.0 yrs, 76.0 yrs, 78.0 yrs, 80.0 yrs, 83.0 yrs; countries per range 11 13 12 10 16 17 16 12 15 13
Sim per round (casual / decent / nerd): 18.9 / 25.2 / 32.5; casual zeros 10%; decent rounds with a green 86%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 26.0 / 32.0 / 37.3 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Road deaths (`roadDeaths`) | slider, said as relative | standard | 2026-12-22
Spread: 2.1 per 100k to 64.6 per 100k, 135 countries, on a log slider of 1 per 100k to 100 per 100k; the countries use 74% of it; at the middle country 2× off = 15.1% and 10 places = 3.0% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 5 per 100k, 7.7 per 100k, 10 per 100k, 13 per 100k, 16 per 100k, 20 per 100k, 23 per 100k, 29 per 100k, 33 per 100k; countries per range 15 11 10 14 16 13 16 14 13 13
Sim per round (casual / decent / nerd): 20.4 / 26.3 / 33.3; casual zeros 7%; decent rounds with a green 89%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 22.2 / 28.2 / 34.7 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Internet users (`internetUsers`) | slider, said as points | standard | 2026-12-22
Spread: 6.67% to 100%, 134 countries, on a linear slider of 0% to 100%; the countries use 93% of it; at the middle country 2× off = 29.8% and 10 places = 5.6% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 20%, 40%, 50%, 70%, 80%, 85%, 89%, 93%, 96%; countries per range 16 14 10 13 13 13 13 14 17 11
Sim per round (casual / decent / nerd): 17.4 / 23.0 / 30.7; casual zeros 24%; decent rounds with a green 86%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 22.1 / 28.1 / 35.0 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Mobile phone contracts (`mobileSubscriptions`) | slider, said as points | standard | 2026-12-22
Spread: 24 per 100 to 203 per 100, 135 countries, on a linear slider of 0 per 100 to 250 per 100; the countries use 72% of it; at the middle country 2× off = 34.1% and 10 places = 2.2% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 60 per 100, 71 per 100, 80 per 100, 100 per 100, 111 per 100, 120 per 100, 127 per 100, 140 per 100, 170 per 100; countries per range 10 12 10 14 15 17 17 17 11 12
Sim per round (casual / decent / nerd): 21.0 / 27.0 / 33.5; casual zeros 6%; decent rounds with a green 91%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 16.1 / 23.0 / 31.6 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Women in parliament (`womenInParliament`) | slider, said as points | standard | 2026-12-22
Spread: 0% to 63.8%, 134 countries, on a linear slider of 0% to 100%; the countries use 64% of it; at the middle country 2× off = 20.0% and 10 places = 3.3% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 10%, 16%, 20%, 23%, 27%, 31%, 34%, 40%, 44%; countries per range 11 16 15 12 14 12 17 13 10 14
Sim per round (casual / decent / nerd): 22.2 / 27.9 / 34.1; casual zeros 3%; decent rounds with a green 92%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 28.3 / 33.4 / 37.7 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Murder rate (`homicideRate`) | slider, said as relative | standard | 2026-12-22
Spread: 0.0691 per 100k to 45.7 per 100k, 122 countries, on a log slider of 0.05 per 100k to 100 per 100k; the countries use 85% of it; at the middle country 2× off = 9.1% and 10 places = 4.2% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 0.6 per 100k, 0.8 per 100k, 1 per 100k, 1.3 per 100k, 2 per 100k, 3 per 100k, 4.5 per 100k, 8 per 100k, 15 per 100k; countries per range 10 11 10 12 13 13 15 14 12 12
Sim per round (casual / decent / nerd): 19.8 / 25.4 / 32.5; casual zeros 8%; decent rounds with a green 87%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 15.8 / 22.0 / 30.5 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Forest cover (`forestCover`) | slider, said as points | standard | 2026-12-22
Spread: 0.00412% to 75.2%, 135 countries, on a linear slider of 0% to 100%; the countries use 75% of it; at the middle country 2× off = 21.1% and 10 places = 5.6% of the slider
Tiers: [[0.75,10],[1.75,9],[3,8],[4.5,7],[6,6],[8,5],[10,4],[12.5,3],[16,2],[22,1]]
Classic buckets: percentile; edges 2%, 10%, 13%, 20%, 30%, 34%, 40%, 50%, 60%; countries per range 14 16 12 12 15 11 16 15 12 12
Sim per round (casual / decent / nerd): 17.8 / 24.5 / 32.4; casual zeros 13%; decent rounds with a green 85%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 23.4 / 30.2 / 36.6 per round for casual / decent / nerd
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges

### Farmland (arable) (`arableLand`) | slider, said as points | strict | 2026-12-22
Spread: 0.301% to 60.5%, 135 countries, on a linear slider of 0% to 100%; the countries use 60% of it; at the middle country 2× off = 8.6% and 10 places = 2.1% of the slider
Tiers: [[0.6,10],[1.4,9],[2.4,8],[3.6,7],[4.8,6],[6.4,5],[8,4],[10,3],[12.8,2],[17.6,1]]
Classic buckets: percentile; edges 2%, 4%, 7%, 11%, 15%, 20%, 25%, 30%, 40%; countries per range 13 17 17 15 17 14 10 10 11 11
Sim per round (casual / decent / nerd): 20.9 / 26.6 / 33.3; casual zeros 11%; decent rounds with a green 93%
Playtest: none yet
Changed: 2026-12-21 first entry; scoring unchanged
Changed: 2026-12-22 every category now scores by distance on the slider (one table); was 28.6 / 33.4 / 37.7 per round for casual / decent / nerd
Changed: 2026-12-22 strict profile: on the standard table it averaged 23.1 / 28.6 / 34.5, the easiest category
Changed: 2026-12-26 Classic buckets added: percentile, every range 7–13% of countries with readable edges
