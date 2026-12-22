window.SITE_CONFIG = {
  mapBrand: "xorpde.github.io",
  imprintUrl: "",
  privacyUrl: "",

  defaultSamples: "moriopoulos",
  sampleSets: [
    { key: "moriopoulos", label: "Advanced Moriopoulos" },
    { key: "makedonas", label: "Makedonas G25" }
  ],

  defaultTheme: "rainbow",
  themes: [
    { key: "rainbow", label: "Blue, green, red", closest: "red", farthest: "dark blue" },
    { key: "standard", label: "Classic", closest: "red", farthest: "dark blue" },
    { key: "bold", label: "Bold", closest: "dark red", farthest: "dark blue" },
    { key: "viridis", label: "Viridis", closest: "yellow", farthest: "dark purple" }
  ],

  defaultLayers: [],
  layers: [
    { key: "countries", label: "Country borders" },
    { key: "regions", label: "Regional borders" },
    { key: "landscape", label: "Mountains" }
  ],

  defaultRegion: "europe",
  regions: [
    { key: "europe", label: "Europe" },
    { key: "mediterranean", label: "Mediterranean" },
    { key: "world", label: "World" },
    { key: "middle_east", label: "Middle East" },
    { key: "central_asia", label: "Caucasus & Central Asia" },
    { key: "south_asia", label: "South Asia" },
    { key: "east_asia", label: "East Asia" },
    { key: "southeast_asia", label: "Southeast Asia & Oceania" },
    { key: "africa", label: "Africa" },
    { key: "north_america", label: "North America" },
    { key: "south_america", label: "South America" }
  ],

  samples: [
    { label: "Albanian", coords: "Albanian,0.1200632,0.1458635,0.0177916,-0.0183336,0.0237096,-0.0079737,0.0026197,0.0007576,0.0028344,0.0180283,0.0022946,0.0034211,-0.0058836,0.0043126,-0.0162907,-0.0043345,0.0067297,0.001229,0.0050205,-0.0052081,-0.0046645,0.0016817,-0.0005496,0.0003883,-0.0036751" },
    { label: "Greek", coords: "Greek,0.11630095,0.14465934,0.00370666,-0.02919750,0.01584419,-0.01091855,0.00217927,-0.00037531,-0.00094386,0.01528584,0.00265810,0.00249533,-0.00414670,0.00520995,-0.01460961,-0.00306695,0.00617995,0.00098951,0.00472435,-0.00435340,-0.00445689,0.00192207,0.00018417,-0.00018773,-0.00221061" },
    { label: "Macedonian", coords: "Macedonian,0.1207933,0.1423572,0.0220355,-0.0107455,0.0236814,-0.004511,0.0029726,0.002071,0.001687,0.0118901,0.0021986,0.0015383,-0.0025815,0.006539,-0.014296,-0.0027179,0.0058057,0.0009315,0.0044026,-0.0038734,-0.0044693,0.0012686,0.000612,-0.0011907,-0.0023499" },
    { label: "Bulgarian", coords: "Bulgarian,0.1202080,0.1364889,0.0265938,0.0002429,0.0228222,0.0000171,0.0041594,0.0037360,-0.0001604,0.0036038,0.0015908,-0.0008062,0.0019248,0.0096683,-0.0127929,-0.0020030,0.0044720,0.0007346,0.0038528,-0.0022942,-0.0030530,0.0004420,0.0017862,-0.0028340,-0.0018168" },
    { label: "Serb", coords: "Serb,0.1247637,0.1336447,0.0440729,0.0200857,0.0307066,0.0074126,0.0054139,0.0065784,0.0016277,-0.0019676,0.0004544,-0.0025233,0.0049132,0.0121298,-0.0115444,-0.0011178,0.0042012,0.000453,0.0033572,-0.001174,-0.0032698,-0.0003207,0.0032414,-0.0037009,-0.0013965" },
    { label: "Romanian", coords: "Romanian,0.1223994,0.1337700,0.0350159,0.0093834,0.0261245,0.0033015,0.0048216,0.0049262,0.0005578,0.0011695,0.0008340,-0.0012266,0.0031346,0.0105502,-0.0121937,-0.0017912,0.0046913,0.0005022,0.0036537,-0.0016926,-0.0034550,0.0001281,0.0023588,-0.0028461,-0.0016755" },
    { label: "Croat", coords: "Croat,0.127609,0.130066,0.058530,0.039482,0.035440,0.014819,0.006720,0.008745,0.002127,-0.008137,-0.000462,-0.003417,0.006661,0.012520,-0.007982,-0.000077,0.002372,0.000602,0.002859,0.000311,-0.001656,-0.000903,0.003782,-0.003372,-0.001126" }
  ],

  examples: [
    { file: "heatmap-example-albanian.png", width: 2629, height: 2688, title: "Albanian", note: "Europe, Blue, green, red colours" },
    { file: "heatmap-example-sicilian.png", width: 2629, height: 2688, title: "Sicilian", note: "Europe, Bold colours" },
    { file: "heatmap-example-greek.png", width: 2629, height: 1693, title: "Greek (Central Macedonia)", note: "Mediterranean, Classic colours" },
    { file: "heatmap-example-world_czech.png", width: 2629, height: 1717, title: "Czech", note: "World, Viridis colours" }
  ]
};
