# Hunter-Gatherer & Farmer | research and validation

Updated 22 December 2026.

## What the calculator estimates

The calculator estimates shares of twelve early groups from scaled Global25 coordinates. Yamnaya has a row of its own. Other later populations are used in the fit but are split into the early groups.

The result describes how samples fit together in coordinate space. It cannot establish an individual's descent, dates of migration or the routes by which ancestry arrived.

### Background

- [Posth et al. (2023)](https://www.nature.com/articles/s41586-023-05726-0) describe changing mixtures among western and eastern hunter-gatherers.
- [Lazaridis et al. (2025)](https://www.nature.com/articles/s41586-024-08531-5) trace Yamnaya origins through populations of the Caucasus, lower Volga and Dnipro region. Adding eastern and Caucasus shares does not recover a Yamnaya share, so the page shows it separately.
- The [Southern Arc study (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10064553/) used earlier hunter-gatherers with Anatolian and Levantine farmers to study deeper ancestry. This calculator takes a similar perspective but does not reproduce its genotype analysis.
- The [PANE study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11818073/) discusses bias and source similarity in PCA methods.

## Reference data and method

Apart from two present-day averages described below, the references come from the ancient averages in [Makedonas G25](https://codeberg.org/MAKEDONAS/MAKEDONAS-G25). Site averages are weighted by their number of individuals. The page lists the sites of every group.

| Reference | Individuals |
|---|---:|
| Anatolian Neolithic Farmer | 28 |
| Western Hunter-Gatherer | 9 |
| Eastern Hunter-Gatherer | 16 |
| Caucasus Hunter-Gatherer (Kotias, Satsurblia) | 2 |
| Zagros Neolithic Farmer | 7 |
| Levantine Neolithic Farmer | 7 |
| North African Hunter-Gatherer | 6 |
| Siberian Hunter-Gatherer (Lake Baikal, Yakutia) | 22 |

### Groups from outside West Eurasia

| Reference | Sources | Ancient individuals |
|---|---|---:|
| Native American | early Americans, Mexico, Peru, Caribbean and Venezuela, Argentina | 249 |
| Sub-Saharan African | West African, Bantu, Shum Laka, Mota, South African, Kenyan (two sources) | 36 |
| Ancient South Asian | Irula and Paniya (present-day averages), Great Andamanese | 1 |
| East Asian | Yellow River, Taiwan and Fujian, Man Bac, Jomon | 62 |

Each source is fitted separately and counted towards its group. Some African sources are burials from the last few centuries, because older West African samples are missing. No unmixed ancient sample exists for South Asia. The Irula and Paniya also carry some ancestry related to early Iran, so the South Asian share is somewhat too high and the Zagros share too low.

A group in this table that gets less than 1.5% is removed and the rest is fitted again.

### Later populations as stepping stones

Present-day West Eurasians descend from the first eight groups through later populations. The solver therefore fits all groups together with seven later ones: early Balkan farmers, later Balkan and Danube farmers, Globular Amphora, Yamnaya, Copper Age Anatolia, Bronze Age Anatolia and Kura-Araxes. Each later group except Yamnaya is split into the first eight groups by its own fit, and those parts are added up. An eighth later source, people with an Indus Valley profile from Shahr-i Sokhta and Gonur Tepe, is split into all twelve.

**Çatalhöyük** (30 individuals) is fitted as a second Anatolian source and counted as Anatolian Neolithic Farmer. The other Anatolian samples are from the northwest, so farmer ancestry from central Anatolia was partly being shown as Levantine.

The solver minimizes Euclidean distance in 25 scaled coordinates under nonnegative weights summing to one. Displayed shares are rounded to tenths by largest remainder. The page flags distance over 0.05 and withholds percentages over 0.09. These limits are practical and have not been calibrated. The upper one was 0.15 before.

## Results across examples

| Input | Anatolian | Yamnaya | Western HG | Eastern HG | Caucasus | Zagros | Levantine | Distance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Albanian | 58.2 | 31.1 | 3.6 | 0.6 | 2.6 | 2.2 | 1.7 | 0.0176 |
| Greek | 54.9 | 27.1 | 2.6 | 0.5 | 5.1 | 4.2 | 5.6 | 0.0162 |
| Macedonian | 53.0 | 35.0 | 3.8 | 0.7 | 2.1 | 1.7 | 3.7 | 0.0212 |
| Bulgarian | 46.5 | 39.1 | 4.9 | 0.6 | 1.8 | 1.5 | 5.6 | 0.0272 |
| Serb | 43.9 | 45.1 | 7.4 | 0.8 | 0.0 | 0.0 | 2.8 | 0.0347 |
| Romanian | 44.9 | 42.9 | 5.5 | 0.7 | 0.5 | 0.4 | 4.8 | 0.0302 |
| Croat | 41.2 | 44.1 | 10.0 | 4.7 | 0.0 | 0.0 | 0.0 | 0.0401 |

Shares below 0.3% are left out and the others scaled to 100%. Among 551 averages of present-day populations this left out 0.8% at most (Mapuche), and no remaining share moved by more than 0.8 points. Shares below about 1% are smaller than the error of the method. The Romanian row above also has 0.3% Siberian. The fit distance is that of the full mix.

Western and eastern hunter-gatherers were one row before. In the Balkan examples except the Croat average, the eastern part is below 1%, because Yamnaya already contains it. The split is less certain where the eastern part is larger: with noise of 0.003 added to each coordinate, the Croat eastern share ranged from about 1 to 11% and the western one from 8.5 to 11.4%.

### Why Yamnaya has its own row

Earlier versions counted Yamnaya under the early groups it came from. About 12% of it is Anatolian in this calculator, so the Anatolian row of a Macedonian average read 57.1% instead of 53.0% (both before small shares are left out). The fit is the same, but the higher number could not be compared with models that list Yamnaya. [Wikipedia](https://en.wikipedia.org/wiki/Western_Steppe_Herders) gives about 14% Anatolian farmer ancestry for Yamnaya. The Southern Arc study, with other references, gives about 3% Anatolian and 3.5% Levantine, so the size of this part is uncertain.

[Haak et al. (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5048219/) model present-day Europeans in the same way, as a mix of western hunter-gatherers, early farmers and Yamnaya, although they describe Yamnaya itself as a mixture.

[ExploreYourDNA](https://www.exploreyourdna.com/population/macedonian) also uses G25, with fewer sources. Its averages may come from different people:

| Population | Anatolian here | Anatolian there | Yamnaya here | Yamnaya there |
|---|---:|---:|---:|---:|
| Macedonian | 53.4 | 52.4 | 35.2 | 43.2 |
| Albanian | 58.5 | 61.4 | 31.3 | 37.2 |
| Bulgarian | 46.7 | 52.8 | 39.4 | 42.4 |
| Serb | 44.3 | 49.6 | 45.5 | 43.4 |
| Croat | 41.2 | 43.2 | 44.1 | 44.4 |
| Spanish | 55.2 | 56.4 | 29.6 | 29.2 |
| Lithuanian | 28.5 | 28.7 | 45.6 | 43.1 |

With noise of 0.003 added to each coordinate, the middle 90% of Macedonian results were 49.9 to 56.4% Anatolian and 30.2 to 37.1% Yamnaya.
## Tests

In the tests below, Yamnaya is still counted under the early groups, so Anatolian shares are higher than on the page.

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

Earlier versions split Yamnaya through its published parents, 73.7% Sredni Stog and 26.3% Remontnoye. The page no longer does this.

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

### Adding the groups from outside West Eurasia

All 2,820 averages of present-day populations in Makedonas G25 were fitted before and after, without the 1.5% rule:

| Fit | Before | After |
|---|---:|---:|
| Close (up to 0.025) | 595 | 1494 |
| Fair (up to 0.05) | 609 | 1010 |
| Rough (up to 0.09) | 317 | 250 |
| Withheld | 1299 | 66 |

- **Europe.** In 7 of 488 European averages a share moved by more than 1 point, without the 1.5% rule. The seven examples did not change.
- **Known mixtures.** Six European averages were mixed with present-day populations that are not references. A true share of 15% came back as 13.9% (Native American), 14.9% (Sub-Saharan African) and 15.2% (East Asian).
- **False shares.** With noise of 0.005 added to European averages, 63% got a small false share. The 1.5% rule lowers that to 9%. In return, a true Native American share of 2 to 3% is often missed.
- **Held-out coordinates.** With coordinates 1 and 2 always kept, the mean error was 0.0325 before and 0.0328 after for Europe and nearby West Asia. It fell from 0.2217 to 0.0264 for Latin Americans, 0.2128 to 0.0250 for South Asians, 0.0644 to 0.0286 for North Africans and 0.0603 to 0.0299 for Central Asians. When coordinate 1 is hidden, the new version does worse in Europe and Central Asia, because that coordinate separates Africans from everyone else.

Results from the page, with Yamnaya as its own row:

| Population | Largest shares | Distance |
|---|---|---:|
| Turkish | Anatolian 43.4, Yamnaya 20.1, Caucasus 11.5, Zagros 11.3, Siberian 5.1, East Asian 2.5 | 0.0105 |
| Moroccan Arab | Anatolian 30.3, North African 27.2, Levantine 19.8, Sub-Saharan African 12.4, Yamnaya 6.7 | 0.0176 |
| Mexican | Native American 46.0, Anatolian 26.9, Yamnaya 13.8, Sub-Saharan African 3.9 | 0.0083 |
| Puerto Rican | Anatolian 40.4, Yamnaya 18.1, Native American 14.1, Sub-Saharan African 10.8 | 0.0132 |
| Kazakh | Siberian 47.0, Yamnaya 18.0, East Asian 16.6, Anatolian 12.4 | 0.0214 |
| Punjabi Jat Sikh | Zagros 30.9, Ancient South Asian 30.7, Yamnaya 25.3 | 0.0140 |

[Gravel et al. (2013)](https://arxiv.org/abs/1306.4021) used whole genomes instead of G25 and estimated Native American ancestry of 48% in Mexicans, 25% in Colombians and 13% in Puerto Ricans. The calculator gives 46.0, 30.7 and 14.1 for the G25 averages. The people sampled are not necessarily the same.
### Known limits

- Eastern hunter-gatherer and Yamnaya shares can trade several percent. Most eastern ancestry in Europeans is counted under Yamnaya.
- Baltic, northern Slavic and Arabian populations still fit roughly.
- Papuans, Polynesians, Central African foragers and Yakuts are not covered and are withheld.
- Several points of uncertainty remain in every share.
These simulations are not an accuracy rate for living individuals.
