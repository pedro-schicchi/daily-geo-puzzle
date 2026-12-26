# Think-aloud playtest: Hard mode baseline, December 2026

Claude played the casual, decent and nerd personas on real daily rounds. The guesses were saved in [2026-12-guesses.json](2026-12-guesses.json) before their answers were looked up, so the same guesses can be replayed after tuning.

- **Not blind:** puzzle #21 (Libya, Niger, Norway, Armenia). Its answers were in the brief. A real player's guesses for that round are included.
- **Partly blind:** the lowest, middle and highest value of every category had already been printed while checking the data. The highest GDP is the United States, so that guess in puzzle #39 was not blind either.
- **Limit:** one model imitated three players and may know more than they would, the nerd especially. Use this for how scores feel; the averages come from `scripts/simulate-scoring.js`.

## Options

- **Current:** symmetric ratio tiers.
- **Percentile:** points by percentile points off (points: limit): 10: 0.5, 9: 1, 8: 2.5, 7: 3.5, 6: 5, 5: 10, 4: 14, 3: 18, 2: 25, 1: 45.
- **Floor:** the lower of the percentile score and a loose ratio score (points: limit): 10: 1.15, 9: 1.35, 8: 1.7, 7: 2.2, 5: 2.8, 3: 3.8, 1: 6; 0 beyond 6×.
- **Blend:** the rounded average of those two scores.

## Average per round, of 40

| Player | Rounds | Current | Percentile | Floor | Blend |
|---|---|---|---|---|---|
| Real player | 1 | 14.0 | 22.0 | 22.0 | 24.0 |
| Casual | 5 | 10.6 | 16.0 | 15.8 | 21.6 |
| Decent | 5 | 25.6 | 25.0 | 24.6 | 30.6 |
| Nerd | 5 | 36.2 | 34.6 | 34.6 | 37.2 |

Flagged guesses: 15 felt close but scored 0–3 today; 2 felt wild but scored 8+ under at least one option.

## Puzzle #21: Exports (not blind)

### Real player: current 14, percentile 22, floor 22, blend 24 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Libya | (real round, from the brief) | $203 B | $34.5 B | 5.9× too high | 0 | 1 | 1 | 1 | Fair: well out, whatever the ranking. |
| Niger | (real round) | $2.05 B | $3.41 B | Within 66% | 3 | 8 | 8 | 8 | **[close, scored low]** Harsh: right at the bottom of the list, where it belongs, for 3 points. |
| Norway | (real round) | $281 B | $241 B | Within 17%! | 8 | 8 | 8 | 9 | Fair. |
| Armenia | (real round) | $25.2 B | $14.1 B | Within 79% | 3 | 5 | 5 | 6 | **[close, scored low]** Harsh: right kind of country, right size, 3 points. |

### Casual: current 10, percentile 19, floor 19, blend 24 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Libya | "Desert, but there's oil, and oil sells." | $60 B | $34.5 B | Within 74% | 3 | 5 | 5 | 6 | **[close, scored low]** Harsh: I said 'oil, middling' and that was right. |
| Niger | "Poor and in the Sahara. Low, but I don't know how low." | $8 B | $3.41 B | 2.3× too high | 1 | 3 | 3 | 4 | Fair: more than double. |
| Norway | "Rich, oil and salmon, not many people." | $150 B | $241 B | Within 61% | 3 | 7 | 7 | 8 | **[close, scored low]** Harsh: I said rich but small, and it is. |
| Armenia | "Small. Somewhere near Turkey? Same as Niger, I guess." | $8 B | $14.1 B | Within 76% | 3 | 4 | 4 | 6 | **[close, scored low]** Harsh: I had it small, and it is small. |

### Decent: current 18, percentile 25, floor 25, blend 29 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Libya | "Oil is nearly everything, but production has been disrupted for years." | $45 B | $34.5 B | Within 30% | 7 | 5 | 5 | 7 | Fair: $10B out on a volatile oil exporter. |
| Niger | "Landlocked, some uranium, very poor." | $1.8 B | $3.41 B | Within 90% | 3 | 7 | 7 | 7 | **[close, scored low]** Harsh: very poor, tiny exporter, correct, 3 points. |
| Norway | "Gas to all of Europe." | $190 B | $241 B | Within 27% | 7 | 9 | 9 | 9 | Fair. |
| Armenia | "Small and landlocked, two closed borders." | $7 B | $14.1 B | 2.1× too low | 1 | 4 | 4 | 6 | **[close, scored low]** Harsh: half the real value, but still 'small Caucasus exporter'. 1 point stings. |

### Nerd: current 31, percentile 32, floor 32, blend 35 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Libya | "Around 1.2 million barrels a day, so $30B or so." | $32 B | $34.5 B | Within 8%! | 9 | 8 | 8 | 9 | Fair. |
| Niger | "Uranium, and the new oil pipeline through Benin." | $2.2 B | $3.41 B | Within 55% | 5 | 8 | 8 | 8 | Slightly harsh: a $1.2B miss. |
| Norway | "Gas prices are down from the 2022 peak." | $260 B | $241 B | Within 8%! | 9 | 9 | 9 | 10 | Fair. |
| Armenia | "Re-exports to Russia pushed it well up." | $12 B | $14.1 B | Within 17%! | 8 | 7 | 7 | 8 | Fair. |

## Puzzle #52: Exports

### Casual: current 9, percentile 15, floor 15, blend 20 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Paraguay | "One of the small South American ones. Beef?" | $8 B | $18.3 B | 2.3× too low | 1 | 3 | 3 | 4 | **[close, scored low]** Slightly harsh: I knew it was small. |
| Peru | "Bigger than Paraguay. Avocados, some mining." | $30 B | $100 B | 3.3× too low | 0 | 2 | 2 | 3 | Fair: I was far too low. |
| New Zealand | "Rich, all that lamb and milk." | $120 B | $64.6 B | Within 86% | 3 | 4 | 4 | 6 | **[close, scored low]** Harsh: right neighbourhood for a small rich country. |
| Finland | "Rich, Nokia, paper." | $200 B | $134 B | Within 49% | 5 | 6 | 6 | 7 | Fair. |

### Decent: current 26, percentile 24, floor 24, blend 30 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Paraguay | "Soy and power from Itaipu, but small." | $12 B | $18.3 B | Within 53% | 5 | 5 | 5 | 7 | Fair. |
| Peru | "Copper, so more than people think." | $55 B | $100 B | Within 83% | 3 | 5 | 5 | 6 | **[close, scored low]** Harsh: I knew copper made it bigger than people think, and still got 3. |
| New Zealand | "Dairy and tourism, only 5 million people." | $75 B | $64.6 B | Within 16%! | 8 | 6 | 6 | 8 | Fair. |
| Finland | "Small EU country, very trade-heavy." | $130 B | $134 B | Spot on! | 10 | 8 | 8 | 9 | Fair. |

### Nerd: current 35, percentile 31, floor 31, blend 36 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Paraguay | "Soy, beef, electricity, about 40% of a $45B economy." | $17 B | $18.3 B | Within 8%! | 9 | 7 | 7 | 9 | Fair. |
| Peru | "World no. 2 or 3 in copper, plus gold." | $75 B | $100 B | Within 34% | 7 | 7 | 7 | 8 | Fair: I missed the copper price. |
| New Zealand | "About a quarter of a $250B economy." | $62 B | $64.6 B | Spot on! | 10 | 10 | 10 | 10 | Fair. |
| Finland | "About 40% of a $300B economy." | $125 B | $134 B | Within 7%! | 9 | 7 | 7 | 9 | Fair. |

## Puzzle #57: Land area

### Casual: current 10, percentile 13, floor 13, blend 19 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Iraq | "Looks big in the Middle East, smaller than Iran." | 800k km² | 434k km² | Within 84% | 3 | 3 | 3 | 5 | **[close, scored low]** Slightly harsh: 'big, but smaller than Iran' was right. |
| Togo | "One of the thin ones in West Africa." | 120k km² | 54k km² | 2.2× too high | 1 | 3 | 3 | 4 | Fair: more than double. |
| Ukraine | "Biggest country in Europe apart from Russia." | 900k km² | 579k km² | Within 55% | 5 | 4 | 4 | 6 | Fair. |
| Bangladesh | "Small next to India, but so many people." | 300k km² | 130k km² | 2.3× too high | 1 | 3 | 3 | 4 | Fair: more than double. |

### Decent: current 33, percentile 29, floor 29, blend 34 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Iraq | "A bit smaller than Spain." | 450k km² | 434k km² | Spot on! | 10 | 8 | 8 | 9 | Fair. |
| Togo | "A narrow strip beside Ghana." | 70k km² | 54k km² | Within 29% | 7 | 7 | 7 | 8 | Fair. |
| Ukraine | "Slightly bigger than France." | 650k km² | 579k km² | Within 12%! | 8 | 6 | 6 | 8 | Fair: percentile is a little stingy at 6. |
| Bangladesh | "About half of Italy." | 150k km² | 130k km² | Within 15%! | 8 | 8 | 8 | 9 | Fair. |

### Nerd: current 40, percentile 40, floor 40, blend 40 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Iraq | "438k in total, a little less as land." | 435k km² | 434k km² | Spot on! | 10 | 10 | 10 | 10 | Fair: I know these. |
| Togo | "About 57k in total." | 55k km² | 54k km² | Spot on! | 10 | 10 | 10 | 10 | Fair. |
| Ukraine | "603k in total, minus water." | 580k km² | 579k km² | Spot on! | 10 | 10 | 10 | 10 | Fair. |
| Bangladesh | "148k in total, but lots of river." | 130k km² | 130k km² | Spot on! | 10 | 10 | 10 | 10 | Fair. |

## Puzzle #39: Economy size (GDP)

### Casual: current 16, percentile 24, floor 23, blend 28 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| United Arab Emirates | "Dubai! Must be huge." | $900 B | $552 B | Within 63% | 3 | 5 | 5 | 7 | **[close, scored low]** Harsh: big and rich, and it is, 3 points. |
| United States | "The biggest. Twenty trillion or so?" | $20.0 T | $30.8 T | Within 54% | 5 | 9 | 8 | 9 | **[wild, scored high]** Current is fair at 5. The percentile options are too generous for being $10 trillion short. |
| Cameroon | "African country, mid-sized, fairly poor." | $25 B | $58.9 B | 2.4× too low | 1 | 3 | 3 | 4 | Fair: under half. |
| Mauritania | "Mostly desert, not much there." | $15 B | $11.7 B | Within 28% | 7 | 7 | 7 | 8 | Fair. |

### Decent: current 23, percentile 28, floor 26, blend 32 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| United Arab Emirates | "Rich but only 10 million people." | $450 B | $552 B | Within 23% | 7 | 5 | 5 | 7 | Fair. |
| United States | "Mid twenty-trillions." | $26.0 T | $30.8 T | Within 18%! | 8 | 10 | 9 | 10 | Fair, though pure percentile's 10 is a gift for $5T out. |
| Cameroon | "Middling for Africa, well below Ghana or Kenya." | $40 B | $58.9 B | Within 47% | 5 | 5 | 5 | 7 | Fair. |
| Mauritania | "Iron ore, fish, few people." | $6 B | $11.7 B | Within 95% | 3 | 8 | 7 | 8 | **[close, scored low]** Harsh: $6B or $12B, it is a tiny economy. **[wild, scored high]** Pure percentile's 8 is too much for half the real value, though. |

### Nerd: current 35, percentile 36, floor 36, blend 38 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| United Arab Emirates | "Just past half a trillion." | $530 B | $552 B | Spot on! | 10 | 9 | 9 | 10 | Fair. |
| United States | "About 29 trillion in 2024." | $29.0 T | $30.8 T | Within 6%! | 9 | 10 | 10 | 10 | Fair. |
| Cameroon | "The largest in the CFA central zone, around 50." | $50 B | $58.9 B | Within 18%! | 8 | 7 | 7 | 8 | Fair. |
| Mauritania | "Around 5 million people at about $2,000 each." | $10.5 B | $11.7 B | Within 11%! | 8 | 10 | 10 | 10 | Fair. |

## Puzzle #22: Population

### Casual: current 8, percentile 9, floor 9, blend 17 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Azerbaijan | "No idea, a medium country?" | 25 M | 10.3 M | 2.4× too high | 1 | 1 | 1 | 3 | Fair: I was guessing. |
| Jordan | "Medium, lots of refugees." | 20 M | 11.5 M | Within 74% | 3 | 4 | 4 | 6 | **[close, scored low]** Slightly harsh: 'medium' was right. |
| Angola | "Big on the map but I never hear about it." | 15 M | 39 M | 2.6× too low | 1 | 1 | 1 | 3 | Fair: I was guessing. |
| Zambia | "Middle of Africa, fairly empty." | 12 M | 21.9 M | Within 83% | 3 | 3 | 3 | 5 | **[close, scored low]** Slightly harsh: 10 million out. |

### Decent: current 28, percentile 19, floor 19, blend 28 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Azerbaijan | "The biggest of the three Caucasus countries." | 8 M | 10.3 M | Within 28% | 7 | 5 | 5 | 7 | Current is fair. Percentile feels harsh: 2 million out. |
| Jordan | "Around ten with refugees." | 9 M | 11.5 M | Within 28% | 7 | 4 | 4 | 7 | Current is fair. Percentile is the harshest here: 2.5 million out, 4 points. |
| Angola | "Growing fast, 30-something." | 30 M | 39 M | Within 30% | 7 | 5 | 5 | 7 | Current is fair. Percentile feels harsh. |
| Zambia | "A bit more than Zimbabwe." | 17 M | 21.9 M | Within 29% | 7 | 5 | 5 | 7 | Current is fair. Percentile feels harsh. |

### Nerd: current 40, percentile 34, floor 34, blend 37 (of 40)

| Country | Thinking | Guess | Real | Label today | Current | Percentile | Floor | Blend | How it felt |
|---|---|---|---|---|---|---|---|---|---|
| Azerbaijan | "Just over 10." | 10.3 M | 10.3 M | Spot on! | 10 | 10 | 10 | 10 | Fair. |
| Jordan | "11 and a half, after the refugee years." | 11.4 M | 11.5 M | Spot on! | 10 | 8 | 8 | 9 | Percentile is slightly harsh: 0.1 million out and not a 10. |
| Angola | "Growing 3% a year, high thirties." | 38 M | 39 M | Spot on! | 10 | 8 | 8 | 9 | Percentile is slightly harsh: 1 million out. |
| Zambia | "Passed 20 a few years ago." | 21 M | 21.9 M | Spot on! | 10 | 8 | 8 | 9 | Percentile is slightly harsh. |
