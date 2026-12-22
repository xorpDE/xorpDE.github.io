# Hunter-Gatherer & Farmer | research and validation

Updated 22 December 2026.

## What the calculator estimates

The calculator estimates shares of eight early ancient groups from scaled Global25 coordinates. The European hunter-gatherer row combines western and eastern. Later populations such as Yamnaya are used in the fit but are split into the early groups.

The result describes how samples fit together in coordinate space. It cannot establish an individual's descent, dates of migration or the routes by which ancestry arrived.

### Background

- [Posth et al. (2023)](https://www.nature.com/articles/s41586-023-05726-0) describe changing mixtures among western and eastern hunter-gatherers.
- [Lazaridis et al. (2025)](https://www.nature.com/articles/s41586-024-08531-5) trace Yamnaya origins through populations of the Caucasus, lower Volga and Dnipro region. Adding eastern and Caucasus shares does not recover a Yamnaya share.
- The [Southern Arc study (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10064553/) used earlier hunter-gatherers with Anatolian and Levantine farmers to study deeper ancestry. This calculator takes a similar perspective but does not reproduce its genotype analysis.
- The [PANE study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11818073/) discusses bias and source similarity in PCA methods.

## Reference data and method

The references come from the ancient averages in [Makedonas G25](https://codeberg.org/MAKEDONAS/MAKEDONAS-G25). Site averages are weighted by their number of individuals. The page lists the sites of every group.

| Reference | Individuals |
|---|---:|
| Anatolian Neolithic Farmer | 28 |
| Western Hunter-Gatherer | 9 |
| Eastern Hunter-Gatherer | 16 |
| Caucasus Hunter-Gatherer (Kotias, Satsurblia) | 2 |
| Zagros Neolithic Farmer | 7 |
| Levantine Neolithic Farmer | 7 |
| North African Hunter-Gatherer | 6 |
| Lake Baikal Hunter-Gatherer | 14 |

### Later populations as stepping stones

Present-day people descend from these eight groups through later populations. The solver therefore fits the eight groups together with seven later ones: early Balkan farmers, later Balkan and Danube farmers, Globular Amphora, Yamnaya, Copper Age Anatolia, Bronze Age Anatolia and Kura-Araxes. Each later group is split into the eight early groups by its own fit, and those parts are added up.

Two additions change how that split is made:

- **Yamnaya** is split through the parents published by Lazaridis et al. (2025): 73.7% Sredni Stog (five sites) and 26.3% Remontnoye. Each parent is fitted separately.
- **Çatalhöyük** (30 individuals) is fitted as a second Anatolian source and counted as Anatolian Neolithic Farmer. The other Anatolian samples are from the northwest, so farmer ancestry from central Anatolia was partly being shown as Levantine.

The solver minimizes Euclidean distance in 25 scaled coordinates under nonnegative weights summing to one. Displayed shares are rounded to tenths by largest remainder. The page flags distance over 0.05 and withholds percentages over 0.15. These limits are practical and have not been calibrated.

## Results across examples

| Input | Anatolian | Western + eastern HG | Caucasus | Zagros | Levantine | Distance |
|---|---:|---:|---:|---:|---:|---:|
| Albanian | 61.8 | 4.8 + 16.5 | 10.8 | 4.4 | 1.7 | 0.0176 |
| Greek | 58.0 | 3.8 + 14.2 | 12.2 | 6.1 | 5.6 | 0.0162 |
| Macedonian | 57.1 | 5.2 + 18.5 | 11.3 | 4.2 | 3.7 | 0.0212 |
| Bulgarian | 50.9 | 6.5 + 20.4 | 12.1 | 4.3 | 5.6 | 0.0272 |
| Serb | 49.2 | 9.2 + 23.7 | 11.9 | 3.2 | 2.8 | 0.0347 |
| Romanian | 49.9 | 7.3 + 22.4 | 11.9 | 3.4 | 4.8 | 0.0302 |
| Croat | 46.3 | 11.8 + 27.1 | 11.7 | 3.1 | 0.0 | 0.0401 |

Lake Baikal shares of 0.1 to 0.3 are omitted.

## Tests

### New references against the previous ones

Mixtures with known shares were simulated from populations outside the reference panel, in five scenarios of 300 mixtures each. The error is half the sum of absolute errors across the eight groups, in percentage points. Lower is better.

| Scenario | Previous | Current | Previous, with noise | Current, with noise |
|---|---:|---:|---:|---:|
| Balkan-like | 12.66 | 10.91 | 13.95 | 12.68 |
| North European | 9.21 | 8.13 | 10.86 | 9.79 |
| South European | 13.19 | 11.84 | 15.50 | 14.27 |
| West Asian | 8.40 | 6.99 | 12.61 | 11.45 |
| Farmer | 14.11 | 13.32 | 15.61 | 14.79 |
| **All** | **11.51** | **10.24** | **13.71** | **12.60** |

Kotias and Satsurblia are both in the panel and in the simulated sources. With Kotias alone as the Caucasus reference the errors are 10.76 and 13.05, still below the previous panel. The error of the hunter-gatherer total is about unchanged (1.60 to 1.62, and 2.05 to 2.03 with noise). Adding Iron Gates in various ways did worse overall.

The table above compares reference panels without stepping stones.

### With and without stepping stones

Fitting only the eight early groups gave Macedonians 61.0% Anatolian at distance 0.0349. That fit was nearly flat: with the Anatolian share held at 50% the distance was still 0.0371. With stepping stones the share is 54.4% at distance 0.0212.

- **Held-out coordinates.** For 425 averages of present-day populations, the fit used 20 coordinates and predicted the other 5, in five rounds. The mean error fell from 0.0475 to 0.0286, and it was lower for 423 of the 425. More sources alone would not guarantee this.
- **Dropping one stepping stone.** The Macedonian Anatolian share stayed between 54.4 and 56.9%.
- **Simulated mixtures.** For mixtures built directly from early populations the stepping stones do slightly worse in most cases (Balkan-like: 10.51 to 10.93 points, with noise 12.25 to 12.94). Real people are not direct mixtures of these groups, so the held-out test was given more weight.

These three tests were run before the two additions below.

### Yamnaya through its parents

| Yamnaya | Anatolian | Western HG | Eastern HG | Caucasus | Zagros |
|---|---:|---:|---:|---:|---:|
| Fitted directly | 9.7 | 0.0 | 59.7 | 29.3 | 1.4 |
| Through its parents | 11.3 | 4.1 | 50.6 | 26.6 | 7.4 |

These figures are from before Çatalhöyük was added. The parents fit the early groups better (0.030 and 0.041) than Yamnaya does (0.057). The recipe itself is 0.0407 away from Yamnaya in G25. Depending on which Sredni Stog site is used, the Macedonian eastern share is 17.9 to 19.0% and the western share 3.9 to 6.7%.

### Adding Çatalhöyük

- The Levantine share fell from 3.8 to 1.7 (Albanian), 5.2 to 3.7 (Macedonian), 9.1 to 5.6 (Greek) and 6.9 to 5.6 (Bulgarian).
- The Anatolian share rose by 2 to 5 points in the same populations.
- The held-out error did not change (0.0267). Mean error over nine simulated scenarios fell from about 11.4 to 10.0 points.
- When the true Levantine share is 15%, the calculator now underestimates it more (for example 6.1 instead of 10.3).

### Known limits

- The western and eastern split depends on how Yamnaya is divided, so it is less certain than the hunter-gatherer total.
- Baltic and northern Slavic populations still fit roughly.
- Several points of uncertainty remain in every share.
These simulations are not an accuracy rate for living individuals.
