# Hunter-Gatherer & Farmer | method and tests

Updated 23 December 2026.

## What the calculator estimates

The calculator looks for the mix of samples closest to a set of 25 scaled Global25 coordinates and adds the samples up by group. The result describes how samples fit together in coordinate space. It cannot establish an individual's descent, dates of migration or the routes by which ancestry arrived.

## Samples

All 316 samples and their groups come from one file, the [Eurasian Neolithic Calculator](https://codeberg.org/MAKEDONAS/MAKEDONAS-G25/src/branch/main/Eurasian%20Neolithic%20Calculator.txt) of Makedonas G25, in the version of 23 December 2026. No other samples are used. Earlier versions of this page used site averages, later populations as stepping stones and a separate Eastern Hunter-Gatherer group.

| Row on the page | Group in the file | Samples |
|---|---|---:|
| Anatolian Neolithic Farmer | Anatolian_Farmer | 30 |
| Steppe Herder (Yamnaya) | Yamnaya | 47 |
| Western Hunter-Gatherer | WHG | 25 |
| Caucasus Hunter-Gatherer | CHG | 3 |
| Zagros Neolithic Farmer | Iran_N | 10 |
| Levantine Neolithic Farmer | Levant_N | 11 |
| North African Hunter-Gatherer | Iberomaurusian | 7 |
| West Siberian Hunter-Gatherer | WSHG | 4 |
| Lake Baikal Hunter-Gatherer | Lake_Baikal | 18 |
| East Siberian Hunter-Gatherer | ESHG | 13 |
| Amur Hunter-Gatherer | Devils_Cave | 7 |
| Jomon Hunter-Gatherer | Jomon | 19 |
| Yellow River Farmer | Yellow_River | 15 |
| Fujian Neolithic | Fujian_N | 6 |
| Southeast Asian Farmer | MSEA_N | 8 |
| Austronesian (Lapita) | Austronesian_Lapita | 4 |
| Ancient South Asian | AASI | 23 |
| Native American | Amerindian | 25 |
| Sub-Saharan African | SSA | 41 |

The Yoruba, Dinka, Mbuti and Onge samples are from present-day people. Two samples of the Ancient South Asian group are simulated.

## Method

- Every sample is fitted on its own. The solver finds the smallest Euclidean distance with nonnegative weights that sum to one.
- The groups from West Siberian Hunter-Gatherer downwards in the table are left out if they get less than 1.5%, one after the other, and the rest is fitted again.
- After that, shares below 0.3% are left out and the others scaled to 100%. Shares are rounded to tenths.
- The page flags distances over 0.05 and gives no percentages over 0.09. These limits are practical and have not been calibrated.

A run with 500 equal slots, the way Vahaduo works, was compared with the solver before the two limits are applied. The distances were 0.01017 and 0.01016 (Albanian), 0.01350 and 0.01349 (Macedonian), and 0.03016 for both (Croat). No share differed by more than 0.5 points.

## Results across examples

| Input | Anatolian | Yamnaya | Western HG | Caucasus | Zagros | Levantine | Distance |
|---|---:|---:|---:|---:|---:|---:|---:|
| Albanian | 59.9 | 35.7 | 1.8 | 0.0 | 1.9 | 0.7 | 0.0103 |
| Greek | 54.7 | 30.6 | 0.7 | 2.6 | 4.9 | 6.5 | 0.0106 |
| Macedonian | 54.3 | 38.5 | 3.2 | 0.0 | 1.0 | 3.0 | 0.0137 |
| Bulgarian | 47.0 | 42.4 | 4.7 | 0.0 | 0.6 | 5.3 | 0.0188 |
| Serb | 41.9 | 45.5 | 9.3 | 0.0 | 0.0 | 3.3 | 0.0260 |
| Romanian | 44.7 | 44.9 | 6.3 | 0.0 | 0.0 | 4.1 | 0.0217 |
| Croat | 38.4 | 47.6 | 14.0 | 0.0 | 0.0 | 0.0 | 0.0303 |

| Population | Largest shares | Distance |
|---|---|---:|
| Turkish | Anatolian 34.4, Yamnaya 18.2, Zagros 14.0, Caucasus 13.4, Levantine 13.3, Yellow River 3.8, Lake Baikal 2.9 | 0.0104 |
| Moroccan Arab | Levantine 27.7, North African 24.2, Anatolian 22.0, Sub-Saharan African 13.0, Yamnaya 11.1 | 0.0094 |
| Mexican Mestizo | Native American 44.1, Anatolian 26.2, Yamnaya 18.1, Sub-Saharan African 3.7 | 0.0066 |
| Kazakh | Lake Baikal 25.7, Yamnaya 21.0, Yellow River 18.8, East Siberian 14.2, Anatolian 12.3 | 0.0129 |
| Punjabi Jat Sikh | Zagros 30.2, Yamnaya 22.2, Ancient South Asian 20.9, Anatolian 12.6, West Siberian 9.6 | 0.0088 |
| Japanese | Yellow River 62.2, Amur 19.3, Jomon 18.5 | 0.0247 |
| Filipino | Austronesian 52.3, Fujian 34.9 | 0.0085 |

### Compared with other sources

[ExploreYourDNA](https://www.exploreyourdna.com/population/macedonian) also uses G25, with fewer sources. Its averages may come from different people.

| Population | Anatolian here | Anatolian there | Yamnaya here | Yamnaya there |
|---|---:|---:|---:|---:|
| Macedonian | 54.3 | 52.4 | 38.5 | 43.2 |
| Albanian | 59.9 | 61.4 | 35.7 | 37.2 |
| Bulgarian | 47.0 | 52.8 | 42.4 | 42.4 |
| Serb | 41.9 | 49.6 | 45.5 | 43.4 |
| Croat | 38.4 | 43.2 | 47.6 | 44.4 |
| Spanish | 53.6 | 56.4 | 31.6 | 29.2 |
| Lithuanian | 24.7 | 28.7 | 53.5 | 43.1 |

[Gravel et al. (2013)](https://arxiv.org/abs/1306.4021) used whole genomes instead of G25 and estimated Native American ancestry of 48% in Mexicans, 25% in Colombians and 13% in Puerto Ricans. The calculator gives 44.1, 31.0 and 13.7 for the G25 averages. The people sampled are not necessarily the same.

[Haak et al. (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5048219/) model present-day Europeans in a similar way, as a mix of western hunter-gatherers, early farmers and Yamnaya.

## Tests

- **Fit.** Of 564 averages of present-day populations (every fifth in Makedonas G25), 393 fit closely (distance up to 0.025), 131 fairly (up to 0.05) and 24 roughly (up to 0.09). For 16 no percentages are given.
- **Single samples or group averages.** The fit used 20 coordinates and predicted the other 5, in five rounds, always keeping coordinates 1 and 2. The mean error over 64 European averages was 0.0165 with single samples and 0.0186 with one average per group.
- **Noise.** With noise of 0.003 added to each coordinate, the middle 90% of Macedonian results were 45.5 to 56.5% Anatolian, 33.8 to 40.9% Yamnaya and 0 to 11.2% Levantine. The Anatolian and Levantine rows trade with each other.
- **False shares.** With noise of 0.005 added to European averages, 55% got a small false share of a Siberian, Asian, American or Sub-Saharan group. The 1.5% limit lowers that to 18%. In return, true shares below that limit are not shown.

## Known limits

- The file has no Eastern Hunter-Gatherer group. Most of that ancestry is counted under Yamnaya, which raises the Yamnaya share of Baltic, Finnish and East Slavic populations.
- Baltic, Ukrainian, Russian and some Arabian, Siberian and African populations fit only roughly.
- Papuans, Polynesians, the San, some Central African foragers and Yakuts are not covered, and no percentages are given for them.
- Several points of uncertainty remain in every share. These tests are not an accuracy rate for living individuals.
