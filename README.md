# XORPDE

Free ancestry tools for Global25 (G25) coordinates: https://xorpde.github.io

- **Balkan Ancestry Calculator**: Thracian, Illyrian, Ancient Macedonian, Anatolian and Slavic shares, a pre-Slavic profile and the closest populations
- **Balkan PCA Plot**: your position among modern Balkan and ancient populations
- **Hunter-Gatherer & Farmer**: your ancestry as a mix of early hunter-gatherers, farmers and steppe herders ([method and tests](hunter-validation.md))
- **Genetic Distance Heatmap**: the regions genetically closest to you
- **Closer-To Map**: which of your chosen populations every country is closest to

Everything is calculated in the browser. Coordinates are never sent anywhere.

## Running it

The site is plain HTML, CSS and JavaScript without a build step. On GitHub Pages it works as it is. On your own computer the heatmap needs a small web server, for example `python -m http.server` in this folder, and then http://localhost:8000.

## Data and credits

- Population averages and calculator models: [Makedonas G25](https://codeberg.org/MAKEDONAS/MAKEDONAS-G25) and the Moriopoulos Collection
- Global25 system: Davidski (Eurogenes). Fitting method of the Balkan calculator: after Vahaduo Admixture JS
- Maps: Natural Earth, public domain
- The heatmap runs on Pyodide, NumPy, SciPy and Matplotlib

This site is not affiliated with any of these projects. The results show genetic similarity, not nationality or identity.