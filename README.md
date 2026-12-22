# XORPDE

[![XORPDE, free G25 ancestry tools](index-og.png)](https://xorpde.github.io)

Free ancestry tools for Global25 (G25) coordinates. **Open the site: [xorpde.github.io](https://xorpde.github.io)**

## Tools

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://xorpde.github.io/calculator.html"><img src="calculator-og.png" alt="Balkan Ancestry Calculator with an example result"></a>
      <br><b><a href="https://xorpde.github.io/calculator.html">Balkan Ancestry Calculator</a></b>
      <br>Thracian, Illyrian, Ancient Macedonian, Anatolian and Slavic shares, a pre-Slavic profile and the closest populations.
    </td>
    <td width="50%" valign="top">
      <a href="https://xorpde.github.io/hunter.html"><img src="hunter-og.png" alt="Hunter-Gatherer and Farmer calculator with an example result"></a>
      <br><b><a href="https://xorpde.github.io/hunter.html">Hunter-Gatherer &amp; Farmer</a></b>
      <br>Your ancestry as a mix of early hunter-gatherers, farmers and steppe herders. See the <a href="hunter-validation.md">method and tests</a>.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://xorpde.github.io/pca.html"><img src="pca-og.png" alt="Balkan PCA plot with an example sample"></a>
      <br><b><a href="https://xorpde.github.io/pca.html">Balkan PCA Plot</a></b>
      <br>Your position among modern Balkan and ancient populations.
    </td>
    <td width="50%" valign="top">
      <a href="https://xorpde.github.io/heatmap.html"><img src="heatmap-og.png" alt="Example genetic distance heatmap"></a>
      <br><b><a href="https://xorpde.github.io/heatmap.html">Genetic Distance Heatmap</a></b>
      <br>The regions genetically closest to you, with optional borders and mountains.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://xorpde.github.io/compare.html"><img src="compare-og.png" alt="Example closer-to map of Europe"></a>
      <br><b><a href="https://xorpde.github.io/compare.html">Closer-To Map</a></b>
      <br>Which of your chosen populations every country is closest to.
    </td>
    <td width="50%" valign="top">
      <a href="https://xorpde.github.io/heatmap.html"><img src="heatmap-example-greek.png" alt="Heatmap for Central Macedonian Greeks in the Classic colours"></a>
      <br><b>Example heatmap</b>
      <br>Greek (Central Macedonia), in the Classic colours.
    </td>
  </tr>
</table>

Everything is calculated in the browser. Coordinates are never sent anywhere.

## Running it

The site is plain HTML, CSS and JavaScript without a build step. On GitHub Pages it works as it is. On your own computer the heatmap needs a small web server, for example `python -m http.server` in this folder, and then http://localhost:8000.

## Data and credits

- Population averages and calculator models: [Makedonas G25](https://codeberg.org/MAKEDONAS/MAKEDONAS-G25) and the Moriopoulos Collection
- Global25 system: Davidski (Eurogenes). Fitting method of the Balkan calculator: after Vahaduo Admixture JS
- Maps: Natural Earth, public domain
- The heatmap runs on Pyodide, NumPy, SciPy and Matplotlib

This site is not affiliated with any of these projects. The results show genetic similarity, not nationality or identity.