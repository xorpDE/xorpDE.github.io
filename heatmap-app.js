(() => {
  "use strict";

  const cfg = window.SITE_CONFIG || {};
  const MAP_BRAND = String(cfg.mapBrand || "").trim() || "XORPDE";
  const THEME_KEY = "xorpde-heatmap-theme";
  const N_DIMS = 25;
  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const $ = (id) => document.getElementById(id);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const fmtSeconds = (s) => (s < 10 ? s.toFixed(1) : String(Math.round(s))) + " s";
  const setDisabled = (button, off) => (off ? button.setAttribute("aria-disabled", "true") : button.removeAttribute("aria-disabled"));

  const legal = $("legal-links");
  [["Imprint", cfg.imprintUrl], ["Privacy", cfg.privacyUrl]].forEach(([label, url]) => {
    if (!url) return;
    const link = make("a", null, label);
    link.href = url;
    legal.append(" | ", link);
    legal.hidden = false;
  });

  const openDetails = (hash) => {
    if (!hash || hash.length < 2) return;
    let id = "";
    try { id = decodeURIComponent(hash.slice(1)); } catch (e) { return; } 
    const target = document.getElementById(id);
    if (target && target.tagName === "DETAILS") target.open = true;
  };
  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest('a[href^="#"]');
    if (link) openDetails(link.getAttribute("href"));
  });
  window.addEventListener("hashchange", () => openDetails(location.hash));
  openDetails(location.hash);

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const themeButton = document.querySelector("[data-theme-toggle]");
  const BAR_COLOURS = { light: "#f6f7f9", dark: "#0f1114" };
  const barMetas = document.querySelectorAll('meta[name="theme-color"]');
  const syncTheme = () => {
    const active = root.dataset.theme || (darkQuery.matches ? "dark" : "light");
    if (root.dataset.theme) barMetas.forEach((m) => m.setAttribute("content", BAR_COLOURS[active]));
  };
  themeButton.addEventListener("click", () => {
    const now = root.dataset.theme || (darkQuery.matches ? "dark" : "light");
    root.dataset.theme = now === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (err) { }
    syncTheme();
  });
  if (darkQuery.addEventListener) darkQuery.addEventListener("change", syncTheme);
  const applySavedTheme = () => {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (err) {   }
    if (saved === "light" || saved === "dark") root.dataset.theme = saved;
    else {
      delete root.dataset.theme;
      barMetas.forEach((m) => m.setAttribute("content", /dark/.test(m.media) ? BAR_COLOURS.dark : BAR_COLOURS.light));
    }
    syncTheme();
  };
  window.addEventListener("pageshow", (e) => { if (e.persisted) applySavedTheme(); });
  window.addEventListener("storage", (e) => { if (e.key === THEME_KEY) applySavedTheme(); });
  syncTheme();

  // On narrow screens the menu scrolls; start with the current page in view.
  const nav = document.querySelector(".site-nav"), here = nav && nav.querySelector('[aria-current="page"]');
  if (here) nav.scrollLeft = here.offsetLeft - nav.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;

  // Copies text or an image and shows "Copied" on the button for a moment, as in site.js.
  function copy(content, button) {
    const fallback = () => {
      if (typeof content !== "string") return false;
      const field = make("textarea");
      field.value = content;
      field.style.cssText = "position:fixed;opacity:0";
      document.body.append(field);
      field.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { }
      field.remove();
      return ok;
    };
    const write = async () => {
      if (typeof content === "string") await navigator.clipboard.writeText(content);
      else await navigator.clipboard.write([new ClipboardItem({ [content.type]: content })]);
      return true;
    };
    write().catch(fallback).then((ok) => {
      const label = button.dataset.label || (button.dataset.label = button.textContent);
      clearTimeout(button.copyTimer);
      button.textContent = ok ? "Copied" : "Copy failed";
      button.copyTimer = setTimeout(() => { button.textContent = label; }, 1500);
    });
  }

  class InputError extends Error {}
  const NUMBER = /^[+-]?(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:e[+-]?\d+)?$/i;
  const NON_FINITE = /^[+-]?(?:inf(?:inity)?|nan)$/i;
  const toFloat = (p) => (NUMBER.test(p) ? Number(p.replace(/_/g, "")) : NON_FINITE.test(p) ? NaN : null);
  const clip = (s) => (s.length > 24 ? s.slice(0, 23) + "..." : s);

  function parseLine(raw, lineno) {
    let line = raw.replace(/[\ufeff\u200b]/g, "").replace(/\u2212/g, "-").trim();
    if (!line || line.startsWith("#")) return null;
    let parts;
    if (/[,;\t]/.test(line)) {
      if (/[;\t]/.test(line) && !/\d\.\d/.test(line)) line = line.replace(/(\d),(?=\d)/g, "$1.");
      parts = line.split(/[,;\t]/).map((p) => p.trim().replace(/^["']+|["']+$/g, "").trim());
    } else {
      parts = line.split(/\s+/);
    }
    parts = parts.filter(Boolean);
    if (!parts.length) return null;
    const vals = parts.map(toFloat);
    let first = vals.findIndex((v) => v !== null);
    if (first < 0) return null; 
    if (vals.length - first > N_DIMS && vals.slice(first).every((v) => v !== null)) first = vals.length - N_DIMS;
    const bad = vals.findIndex((v, i) => i >= first && v === null);
    if (bad >= 0) {
      throw new InputError(`Line ${lineno}: "${clip(parts[bad])}" is not a number. After the name, a G25 line contains only numbers.`);
    }
    const nums = vals.slice(first);
    if (nums.length !== N_DIMS) {
      throw new InputError(`Line ${lineno} has ${nums.length} number${nums.length === 1 ? "" : "s"}, but a G25 line needs exactly ${N_DIMS} (Name,PC1,...,PC25). Please paste the complete line.`);
    }
    if (!nums.every(Number.isFinite)) throw new InputError(`Line ${lineno}: the coordinates must be ordinary numbers.`);
    return { name: parts.slice(0, first).join(" ").trim() || `Sample${lineno}`, nums };
  }

  function parseCoordinates(text) {
    const samples = [];
    text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/).forEach((line, i) => {
      const sample = parseLine(line, i + 1);
      if (sample) samples.push(sample);
    });
    if (!samples.length) throw new InputError("No G25 coordinates found. Paste a line like 'YourName,0.1254,0.1342,...': a name followed by 25 numbers.");
    return samples;
  }

  const ui = {
    form: $("map-form"), coords: $("coords"), hint: $("coords-hint"), error: $("coords-error"),
    name: $("map-name"), maxDistance: $("max-distance"), create: $("create-button"),
    samples: $("samples"), sampleButtons: $("sample-buttons"),
    regionField: $("region-field"), regionButtons: $("region-buttons"), regionHint: $("region-hint"),
    sampleSetField: $("sampleset-field"), sampleSetButtons: $("sampleset-buttons"),
    redrawHint: $("redraw-hint"), themeField: $("theme-field"), themeButtons: $("theme-buttons"), layerField: $("layer-field"), layerButtons: $("layer-buttons"), optionsSummary: $("options-summary"),
    status: $("status"), statusText: $("status-text"), statusTime: $("status-time"),
    progress: $("progress"), progressBar: $("progress-bar"),
    area: $("result-area"), fileNotice: $("file-notice"), result: $("result"),
    frame: $("zoom-frame"), img: $("result-img"), caption: $("result-caption"),
    zoomIn: $("zoom-in"), zoomOut: $("zoom-out"), zoomReset: $("zoom-reset"),
    download: $("download"), saveView: $("save-view"), copyMap: $("copy-map"), resultHint: $("result-hint"),
    sourcesToggle: $("sources-toggle"), sourcesOverlay: $("sources-overlay"),
    nearest: $("nearest"), tableBody: $("nearest-body"), copyNearest: $("copy-nearest"),
  };
  const HINT = ui.hint.textContent;
  const NAME_PLACEHOLDER = ui.name.placeholder;
  const canRun = typeof Worker === "function" && typeof WebAssembly === "object";
  const fromFile = location.protocol === "file:";
  const NO_SUPPORT = "This browser cannot run the map engine (it needs Web Workers and WebAssembly). Please use a current version of Chrome, Edge, Firefox or Safari.";
  const NO_FILE = "Maps can only be made when the page is opened through its web address (see below).";
  const SLOW_REGION = "world";
  const SLOW_NOTE = "A world map takes about 30 to 90 s.";
  const SLOW_HINT = "World maps take about 30 to 90 s and use a wider colour scale (0.30).";
  const autoScale = (key) => (key === SLOW_REGION ? "0.3" : "0.1");

  const STAGE_TEXT = {
    boot: "Loading the map engine (about 10 to 30 s)...",
    packages: "Loading the map engine (about 10 to 30 s)...",
    engine: "Loading the map data...",
    layers: "Loading the map layers...",
    distances: "Comparing your coordinates...",
    kriging: "Filling in the map...",
    drawing: "Drawing the map...",
  };
  const stageText = (m) => STAGE_TEXT[m.stage] || String(m.text || "");

  const REGIONS = (Array.isArray(cfg.regions) ? cfg.regions : []).filter((r) => r && r.key)
    .map((r) => ({ key: String(r.key), label: String(r.label || r.key) }));
  const regionLabel = (key) => {
    const found = REGIONS.find((r) => r.key === key);
    return found ? found.label : key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
  };
  let region = String(cfg.defaultRegion || "europe");
  if (REGIONS.length && !REGIONS.some((r) => r.key === region)) region = REGIONS[0].key;

  const SAMPLE_SETS = (Array.isArray(cfg.sampleSets) ? cfg.sampleSets : []).filter((s) => s && s.key)
    .map((s) => ({ key: String(s.key), label: String(s.label || s.key) }));
  let sampleSet = String(cfg.defaultSamples || (SAMPLE_SETS[0] ? SAMPLE_SETS[0].key : ""));
  if (SAMPLE_SETS.length && !SAMPLE_SETS.some((s) => s.key === sampleSet)) sampleSet = SAMPLE_SETS[0].key;
  const sampleSetLabel = (key) => (SAMPLE_SETS.find((s) => s.key === key) || { label: key }).label;

  const THEMES = (Array.isArray(cfg.themes) ? cfg.themes : []).filter((t) => t && t.key)
    .map((t) => ({ key: String(t.key), label: String(t.label || t.key),
      closest: String(t.closest || "red"), farthest: String(t.farthest || "dark blue") }));
  const themeColours = (key) => THEMES.find((t) => t.key === key) || { closest: "red", farthest: "dark blue" };
  let theme = String(cfg.defaultTheme || (THEMES[0] ? THEMES[0].key : ""));
  if (THEMES.length && !THEMES.some((t) => t.key === theme)) theme = THEMES[0].key;


  const LAYERS = (Array.isArray(cfg.layers) ? cfg.layers : []).filter((l) => l && l.key)
    .map((l) => ({ key: String(l.key), label: String(l.label || l.key) }));
  const activeLayers = new Set((Array.isArray(cfg.defaultLayers) ? cfg.defaultLayers : []).filter((k) => LAYERS.some((l) => l.key === k)));
  const layerList = () => LAYERS.map((l) => l.key).filter((k) => activeLayers.has(k));

  const settings = () => ({ name: ui.name.value.trim() || null, maxDistance: Number(ui.maxDistance.value) || 0.1, region,
    samples: sampleSet || null, theme: theme || null, layers: layerList() });
  const isCurrent = (request) => Object.entries(settings()).every(([k, v]) => String(request[k]) === String(v));

  let worker = null;
  let engine = "idle"; 
  let job = null; 
  let shown = null; 
  let scaleTouched = false; 
  let redrawTimer = 0; 
  let nextId = 1;
  let ticker = 0;
  let blobUrl = null; 

  function setStatus(state, text, progress) {
    ui.status.dataset.state = state;
    if (text != null) ui.statusText.textContent = text;
    ui.progress.classList.toggle("is-active", state === "loading" || state === "busy");
    if (typeof progress === "number") ui.progressBar.style.width = `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`;
  }

  function startEngine() {
    if (worker || !canRun || fromFile) return;
    engine = "loading";
    try {
      worker = new Worker("heatmap-worker.js?v=20261222zd", { type: "module" }); 
    } catch (err) {
      engineFailed(err && err.message);
      return;
    }
    worker.onmessage = (e) => onEngineMessage(e.data || {});
    worker.onerror = (e) => {
      e.preventDefault();
      engineFailed(e.message);
    };
    if (!job) setStatus("loading", STAGE_TEXT.boot, 0);
  }

  function engineFailed(detail) {
    const what = engine === "ready" ? "The map engine stopped unexpectedly" : "The map engine could not be loaded";
    if (worker) worker.terminate();
    worker = null;
    engine = "failed";
    if (job) endJob();
    const text = detail && /^the map engine/i.test(detail) ? detail.replace(/\.?\s*$/, "") : `${what}${detail ? ` (${detail})` : ""}`;
    setStatus("error", `${text}. Check your internet connection, then press "Create map" to try again.`);
  }

  function jobText(text) {
    const t = String(text || "");
    const next = isCurrent(job.kind === "view" ? shown.asked : job.request) ? "" : " Your changes come next.";
    if (job.kind === "view") return `Zoomed view: ${/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t}${next}`;
    return (job.request.region === SLOW_REGION ? `${t} ${SLOW_NOTE}` : t) + next;
  }

  function onEngineMessage(m) {
    if (m.type === "status") {
      if (job) {
        job.text = stageText(m);
        setStatus("busy", jobText(job.text), m.progress);
      }
      else if (engine === "loading") setStatus("loading", stageText(m), m.progress);
    } else if (m.type === "ready") {
      engine = "ready";
      if (!job) setStatus("ready", "Ready.");
    } else if (m.type === "result") {
      if (job && m.id === job.id) (job.kind === "view" ? saveViewResult : showResult)(m);
    } else if (m.type === "error") {
      if (job && m.id === job.id) {
        const isView = job.kind === "view";
        endJob();
        const detail = m.message ? ` (${m.message})` : "";
        if (isView) {
          setStatus("error", `The zoomed view could not be drawn${detail}. Try again, or download the whole map.`);
        } else if (m.kind === "input") {
          const text = String(m.message || "These coordinates could not be read.");
          setInputError(text.charAt(0).toUpperCase() + text.slice(1));
          setStatus("ready", "Please check your coordinates and try again.");
        } else {
          setStatus("error", `The map could not be drawn${detail}. Press "Create map" to try again.`);
        }
      } else if (m.id == null) {
        engineFailed(m.message);
      }
    }
  }

  function setInputError(message) {
    ui.error.textContent = message;
    ui.error.hidden = !message;
    if (message) ui.coords.setAttribute("aria-invalid", "true");
    else ui.coords.removeAttribute("aria-invalid");
  }

  const COORDS_KEY = "xorpde-coordinates";
  const EXAMPLES = new Set((cfg.samples || []).map((s) => s && s.coords));
  function recall() { try { return sessionStorage.getItem(COORDS_KEY) || ""; } catch (err) { return ""; } }
  function remember(text) {
    try {
      if (text && text.length < 100000) sessionStorage.setItem(COORDS_KEY, text);
      else sessionStorage.removeItem(COORDS_KEY);
    } catch (err) { }
  }

  function updateHint() {
    let samples = null;
    try {
      if (ui.coords.value.trim()) samples = parseCoordinates(ui.coords.value);
    } catch (err) {
      samples = null;
    }
    ui.hint.classList.toggle("is-ok", Boolean(samples));
    ui.name.placeholder = samples && samples.length === 1 ? samples[0].name : NAME_PLACEHOLDER;
    if (!samples) ui.hint.textContent = HINT;
    else if (samples.length === 1) ui.hint.textContent = `${samples[0].name}: 25 values`;
    else ui.hint.textContent = `${samples.length} samples, averaged into one map`;
  }

  function setBusy(busy, newMap) {
    [ui.create, ...ui.sampleButtons.querySelectorAll("button")].forEach((b) => setDisabled(b, busy));
    ui.create.textContent = !(busy && newMap) ? "Create map" : job.redraw ? "Updating map..." : "Creating map...";
    ui.area.setAttribute("aria-busy", String(Boolean(busy && newMap)));
    ui.result.classList.toggle("is-stale", Boolean(busy && newMap));
    updateSaveView();
  }

  function endJob() {
    job = null;
    clearInterval(ticker);
    ui.statusTime.textContent = "";
    setBusy(false);
  }

  function createMap(redraw) {
    if (job) return;
    clearTimeout(redrawTimer);
    setInputError("");
    let coords = ui.coords.value, samples;
    try {
      samples = parseCoordinates(coords);
      if (!EXAMPLES.has(coords)) remember(coords);
    } catch (err) {
      if (!(err instanceof InputError)) throw err;
      if (!redraw) {
        setInputError(err.message);
        ui.coords.focus();
        return;
      }
      // An option was changed after the field was cleared: draw the map on the page again.
      coords = shown.request.coords;
      samples = parseCoordinates(coords);
    }
    if (!canRun) return setStatus("error", NO_SUPPORT);
    if (fromFile) return setStatus("error", NO_FILE);
    const options = settings();
    const label = options.name || (samples.length === 1 ? samples[0].name : `the average of ${samples.length} samples`);
    startJob("map", label, { coords, brand: MAP_BRAND, ...options }, redraw);
  }

  // Called when an option changes. The short wait lets several changes end up in one map.
  function optionChanged() {
    clearTimeout(redrawTimer);
    syncOptions();
    if (job) return setStatus("busy", jobText(job.text));
    if (!shown) return;
    if (isCurrent(shown.asked)) return setStatus("done", "Your map is up to date.", 1);
    setStatus("busy", "Updating your map...", 0.05);
    redrawTimer = setTimeout(createMap, 500, true);
  }

  function startJob(kind, label, request, redraw) {
    startEngine();
    if (!worker) return;
    job = { id: nextId++, kind, started: performance.now(), label, request, redraw };
    worker.postMessage({ type: "render", id: job.id, ...request });
    setBusy(true, kind === "map");
    const first = kind === "view" ? "Zoomed view: drawing the visible part as a full-size map..."
      : request.region === SLOW_REGION ? `Starting... ${SLOW_NOTE}` : "Starting...";
    const ready = engine === "ready";
    job.text = ready ? first : "Waiting for the map engine to finish loading...";
    setStatus("busy", job.text, ready ? 0.3 : undefined);
    const tick = () => {
      if (job) ui.statusTime.textContent = ` (${Math.floor((performance.now() - job.started) / 1000)} s)`;
    };
    tick();
    ticker = setInterval(tick, 1000);
  }

  ui.form.addEventListener("submit", (e) => {
    e.preventDefault();
    createMap();
  });

  const box4 = (a) => (Array.isArray(a) && a.length === 4 && a.every((v) => Number.isFinite(Number(v))) ? a.map(Number) : null);

  function showResult(m) {
    const { label, started, request, redraw } = job;
    const total = (performance.now() - started) / 1000;
    endJob();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    const png = new Blob([m.png], { type: "image/png" });
    blobUrl = URL.createObjectURL(png);
    const drawn = { ...request, region: typeof m.region === "string" && m.region ? m.region : request.region };
    const keepZoom = Boolean(redraw && shown && shown.request.region === drawn.region && shown.width === m.width && shown.height === m.height);
    shown = { asked: request, request: drawn, png, label, width: m.width, height: m.height, mapBox: box4(m.mapBox), extent: box4(m.extent),
      sources: Array.isArray(m.sources) ? m.sources : [] };
    const where = regionLabel(drawn.region);
    if (m.width && m.height) Object.assign(ui.img, { width: m.width, height: m.height });
    ui.img.src = blobUrl;
    const colours = themeColours(typeof m.theme === "string" && m.theme ? m.theme : drawn.theme);
    const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    ui.img.alt = `Genetic distance map for ${label} (${where}). ${capital(colours.closest)} marks the closest regions, ${colours.farthest} the most distant.`;
    ui.download.href = blobUrl;
    ui.download.download = m.filename || "g25-heatmap.png";

    const tooFar = Number.isFinite(m.closest) && Number.isFinite(m.vmax) && m.closest >= m.vmax;
    const largest = Math.max(...[...ui.maxDistance.options].map((o) => Number(o.value) || 0));
    const advice = m.vmax < largest - 1e-9 ? " Choose a larger maximum distance or another region."
      : drawn.region !== "world" ? " Choose another region, such as World." : "";
    ui.caption.textContent = tooFar
      ? `No place on this map is within the maximum distance of ${m.vmax.toFixed(2)} (closest: ${m.closest.toFixed(3)}).${advice}`
      : `${capital(colours.closest)} marks the closest regions, ${colours.farthest} the most distant.`;

    ui.tableBody.textContent = "";
    (Array.isArray(m.nearest) ? m.nearest : []).slice(0, 12).forEach(([population, distance], i) => {
      const row = make("tr");
      row.append(make("td", "num", String(i + 1)), make("td", null, String(population).replace(/_/g, " ")),
        make("td", "num", Number(distance).toFixed(4)));
      ui.tableBody.append(row);
    });

    ui.nearest.hidden = !ui.tableBody.children.length;

    ui.result.hidden = false;
    ui.redrawHint.hidden = false;
    closeCard(); 
    drawSources(); 
    if (keepZoom) applyZoom();
    else resetZoom(); 
    setStatus("done", `Map created in ${fmtSeconds(total)}.`, 1);
    if (!isCurrent(request)) return createMap(true);
    const top = ui.result.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.7) {
      ui.result.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    }
  }

  const MIN_VIEW = 0.02; 

  function visibleBox() {
    const g = geometry();
    const kx = (shown.width || ui.img.naturalWidth) / g.dw; 
    const ky = (shown.height || ui.img.naturalHeight) / g.dh;
    return [(0 - g.tx) / zoom.s * kx, (0 - g.ty) / zoom.s * ky, (g.fw - g.tx) / zoom.s * kx, (g.fh - g.ty) / zoom.s * ky];
  }

  function visibleView() {
    if (!shown || !shown.mapBox || !shown.extent) return null;
    const g = geometry();
    if (!g.dw || !g.dh) return null;
    const [left, top, right, bottom] = shown.mapBox;
    const [xmin, xmax, ymin, ymax] = shown.extent;
    if (!(right > left && bottom > top && xmax > xmin && ymax > ymin)) return null;
    const [vl, vt, vr, vb] = visibleBox();
    const l = Math.max(vl, left), t = Math.max(vt, top), r = Math.min(vr, right), b = Math.min(vb, bottom);
    if (r - l < MIN_VIEW * (right - left) || b - t < MIN_VIEW * (bottom - top)) return null;
    const toX = (px) => xmin + ((px - left) / (right - left)) * (xmax - xmin);
    const toY = (py) => ymax - ((py - top) / (bottom - top)) * (ymax - ymin);
    return [toX(l), toX(r), toY(b), toY(t)];
  }

  function updateSaveView() {
    ui.saveView.hidden = !isZoomed();
    setDisabled(ui.saveView, !shown || Boolean(job) || !isZoomed() || !visibleView());
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = Object.assign(make("a"), { href: url, download: filename });
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function saveViewResult(m) {
    const total = (performance.now() - job.started) / 1000;
    endJob();
    const filename = m.filename || "g25-heatmap-view.png";
    downloadBlob(new Blob([m.png], { type: "image/png" }), filename);
    setStatus("done", `The zoomed view was saved as ${filename} (drawn in ${fmtSeconds(total)}).`, 1);
    if (!isCurrent(shown.asked)) createMap(true);
  }

  ui.copyMap.hidden = !(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
  ui.copyMap.addEventListener("click", () => { if (shown) copy(shown.png, ui.copyMap); });
  ui.copyNearest.addEventListener("click", () => {
    const rows = [...ui.tableBody.rows].map((row) => `${row.cells[1].textContent}\t${row.cells[2].textContent}`);
    copy([`Closest populations: ${shown.label}`, ...rows].join("\n"), ui.copyNearest);
  });

  ui.saveView.addEventListener("click", () => {
    if (job || !shown) return;
    if (!isZoomed()) return setStatus("ready", "Zoom in on the map first, then download the zoomed view.");
    const view = visibleView();
    if (view) startJob("view", shown.label, { ...shown.request, view });
    else if (!shown.mapBox || !shown.extent) setStatus("ready", "This map cannot be redrawn as a view. Use 'Download map' for the whole map.");
    else setStatus("ready", "Too little of the map is visible for a zoomed view. Zoom out or move the map, then try again.");
  });

  const MAX_ZOOM = 8;
  const STEP = 1.5;
  const zoom = { s: 1, cx: 0.5, cy: 0.5 };
  let sourcesOn = false;
  const isZoomed = () => zoom.s > 1;

  function geometry() {
    const r = ui.frame.getBoundingClientRect();
    const fw = Math.max(0, r.width - 2 * ui.frame.clientLeft), fh = Math.max(0, r.height - 2 * ui.frame.clientTop);
    const css = getComputedStyle(ui.img);
    const dw = parseFloat(css.width) || fw, dh = parseFloat(css.height) || fh;
    return { fw, fh, dw, dh, tx: fw / 2 - zoom.s * zoom.cx * dw, ty: fh / 2 - zoom.s * zoom.cy * dh };
  }

  function applyZoom(animate) {
    const g = geometry();
    const keep = (c, f, d) => {
      const half = d ? f / (2 * zoom.s * d) : 0.5;
      return half >= 0.5 ? 0.5 : Math.min(1 - half, Math.max(half, c));
    };
    zoom.cx = keep(zoom.cx, g.fw, g.dw);
    zoom.cy = keep(zoom.cy, g.fh, g.dh);
    const { tx, ty } = geometry();
    ui.img.classList.toggle("is-animated", Boolean(animate));
    ui.img.style.transform = isZoomed() ? `translate(${tx}px, ${ty}px) scale(${zoom.s})` : "";
    ui.sourcesOverlay.classList.toggle("is-animated", Boolean(animate));
    ui.sourcesOverlay.style.transform = ui.img.style.transform; 
    syncSources(animate);
    ui.frame.classList.toggle("is-zoomed", isZoomed());
    setDisabled(ui.zoomIn, zoom.s >= MAX_ZOOM);
    setDisabled(ui.zoomOut, !isZoomed());
    if (!isZoomed() && document.activeElement === ui.zoomReset) ui.zoomIn.focus({ preventScroll: true });
    ui.zoomReset.hidden = !isZoomed();
    syncResultHint();
    updateSaveView();
  }

  function zoomBy(factor, fx, fy, animate) {
    const g = geometry();
    let s = Math.min(MAX_ZOOM, Math.max(1, zoom.s * factor));
    if (s < 1.001) s = 1;
    if (s === zoom.s || !g.dw || !g.dh) return;
    const x = fx == null ? g.fw / 2 : fx, y = fy == null ? g.fh / 2 : fy;
    const u = (x - g.tx) / (zoom.s * g.dw), v = (y - g.ty) / (zoom.s * g.dh);
    zoom.cx = u + (g.fw / 2 - x) / (s * g.dw);
    zoom.cy = v + (g.fh / 2 - y) / (s * g.dh);
    zoom.s = s;
    applyZoom(animate);
  }

  function panBy(dx, dy, animate) {
    const g = geometry();
    if (!isZoomed() || !g.dw || !g.dh) return;
    zoom.cx -= dx / (zoom.s * g.dw);
    zoom.cy -= dy / (zoom.s * g.dh);
    applyZoom(animate);
  }

  function resetZoom(animate) {
    Object.assign(zoom, { s: 1, cx: 0.5, cy: 0.5 });
    applyZoom(animate);
  }

  function syncResultHint() {
    const parts = [isZoomed() ? "Drag to move the map." : "Zoom in with + to look closer or to download only a part of the map."];
    if (sourcesOn) parts.push("Select a dot to see its name and coordinates.");
    ui.resultHint.textContent = parts.join(" ");
  }

  const framePoint = (x, y) => {
    const r = ui.frame.getBoundingClientRect();
    return [x - r.left - ui.frame.clientLeft, y - r.top - ui.frame.clientTop];
  };

  ui.zoomIn.addEventListener("click", () => zoomBy(STEP, null, null, true));
  ui.zoomOut.addEventListener("click", () => zoomBy(1 / STEP, null, null, true));
  ui.zoomReset.addEventListener("click", () => resetZoom(true));
  window.addEventListener("resize", () => applyZoom());

  const SVG_NS = "http://www.w3.org/2000/svg";
  const DOT_RADIUS = 2.6; 
  let cardIndex = -1; 

  const card = {
    box: $("source-card"), name: $("source-card-name"), meta: $("source-card-meta"), g25: $("source-card-g25"),
    copy: $("source-card-copy"), close: $("source-card-close"),
  };
  const prettyLabel = (label) => String(label).replace(/_\(n=\d+\)$/, "").replace(/_/g, " ");
  const fmtCoord = (v, pos, neg) => `${Math.abs(v).toFixed(2)}° ${v >= 0 ? pos : neg}`;
  const peopleText = (n) => `${n} ${n === 1 ? "person" : "people"}`;
  const svgEl = (tag, attrs) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  };

  function pngPerScreen() {
    const g = geometry();
    const w = (shown && shown.width) || ui.img.naturalWidth || 0;
    return g.dw && w ? w / g.dw / zoom.s : 4;
  }

  function projector() {
    const g = geometry();
    const kx = g.dw / ((shown && shown.width) || g.dw || 1);
    const ky = g.dh / ((shown && shown.height) || g.dh || 1);
    return (x, y) => [g.tx + zoom.s * x * kx, g.ty + zoom.s * y * ky];
  }

  function drawSources() {
    const svg = ui.sourcesOverlay;
    svg.replaceChildren();
    const on = sourcesOn && shown && shown.width && shown.height;
    svg.toggleAttribute("hidden", !on); 
    if (!on) return;
    svg.setAttribute("viewBox", `0 0 ${shown.width} ${shown.height}`);
    const dots = svgEl("g", { class: "sources-dots" });
    shown.sources.forEach(([label, x, y, n]) => {
      const dot = svgEl("circle", { cx: x, cy: y, r: 1 });
      const title = svgEl("title");
      title.textContent = n ? `${prettyLabel(label)} (${peopleText(n)})` : prettyLabel(label);
      dot.append(title);
      dots.append(dot);
    });
    svg.append(dots);
    sizeSources();
  }

  function sizeSources() {
    const svg = ui.sourcesOverlay;
    if (svg.hasAttribute("hidden")) return;
    const k = pngPerScreen();
    const px = (v) => (v * k).toFixed(2);
    const dots = svg.querySelector(".sources-dots");
    if (dots) dots.setAttribute("stroke-width", px(1.2));
    svg.querySelectorAll("circle").forEach((c) => c.setAttribute("r", px(DOT_RADIUS)));
  }

  let settleTimer = 0;
  function syncSources(animate) {
    clearTimeout(settleTimer);
    const settle = (on) => [ui.sourcesOverlay, card.box].forEach((n) => n.classList.toggle("is-settling", on));
    if (!animate) {
      settle(false);
      sizeSources();
      placeCard();
      return;
    }
    settle(true);
    settleTimer = setTimeout(() => {
      sizeSources();
      placeCard();
      settle(false);
    }, 200);
  }

  function closeCard() {
    cardIndex = -1;
    card.box.hidden = true;
  }

  function placeCard() {
    if (cardIndex < 0 || !shown || !shown.sources[cardIndex]) return;
    const [, x, y] = shown.sources[cardIndex];
    const [fx, fy] = projector()(x, y);
    const fw = ui.frame.clientWidth;
    const fh = ui.frame.clientHeight;
    if (fx < 0 || fy < 0 || fx > fw || fy > fh) {
      card.box.hidden = true;
      return;
    }
    card.box.hidden = false;
    const cw = card.box.offsetWidth;
    const ch = card.box.offsetHeight;
    let left = fx + 14;
    let top = fy + 14;
    if (left + cw > fw - 6) left = fx - cw - 14;
    if (top + ch > fh - 6) top = fy - ch - 14;
    card.box.style.left = `${ui.frame.offsetLeft + ui.frame.clientLeft + Math.max(6, left)}px`;
    card.box.style.top = `${ui.frame.offsetTop + ui.frame.clientTop + Math.max(6, top)}px`;
  }

  function openCard(i) {
    const s = shown && shown.sources[i];
    if (!s) return;
    const [label, , , n, lat, lon, pcs] = s;
    cardIndex = i;
    card.name.textContent = prettyLabel(label);
    const where = `${fmtCoord(Number(lat), "N", "S")}, ${fmtCoord(Number(lon), "E", "W")}`;
    card.meta.textContent = n ? `${peopleText(n)}, placed at ${where}` : `Placed at ${where}`;
    const hasPcs = Array.isArray(pcs) && pcs.length === N_DIMS;
    card.g25.textContent = hasPcs ? [label, ...pcs.map((v) => Number(v).toFixed(6))].join(",") : "";
    card.g25.hidden = !hasPcs;
    card.copy.hidden = !hasPcs;
    card.box.hidden = false;
    placeCard();
  }

  function dotAt(fx, fy) {
    if (!sourcesOn || !shown || !shown.sources.length) return -1;
    const at = projector();
    let best = -1;
    let bestD = DOT_RADIUS + 10;
    shown.sources.forEach(([, x, y], i) => {
      const [px, py] = at(x, y);
      const d = Math.hypot(px - fx, py - fy);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    return best;
  }

  let press = null;
  const down = new Set(); 
  ui.frame.addEventListener("pointerdown", (e) => {
    if (e.isPrimary) down.clear();
    down.add(e.pointerId);
    press = down.size === 1 && (e.pointerType !== "mouse" || e.button === 0) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  });
  ui.frame.addEventListener("pointerup", (e) => {
    down.delete(e.pointerId);
    if (!press || press.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6;
    press = null;
    if (moved || !sourcesOn) return;
    const i = dotAt(...framePoint(e.clientX, e.clientY));
    if (i >= 0) openCard(i);
    else closeCard();
  });
  ui.frame.addEventListener("pointercancel", (e) => {
    down.delete(e.pointerId);
    press = null;
  });
  ui.frame.addEventListener("lostpointercapture", (e) => down.delete(e.pointerId));

  card.close.addEventListener("click", closeCard);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cardIndex >= 0) closeCard();
  });
  card.copy.addEventListener("click", () => copy(card.g25.textContent, card.copy));

  ui.sourcesToggle.addEventListener("click", () => {
    sourcesOn = !sourcesOn;
    ui.sourcesToggle.classList.toggle("is-on", sourcesOn); 
    ui.sourcesToggle.textContent = sourcesOn ? "Hide populations" : "Show populations";
    if (!sourcesOn) closeCard();
    drawSources();
    syncResultHint();
  });

  // A page scroll that happens to pass over the map does not start a zoom.
  let lastScroll = -1e9;
  window.addEventListener("scroll", () => { lastScroll = performance.now(); }, { passive: true });
  ui.frame.addEventListener("wheel", (e) => {
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? ui.frame.clientHeight : 1);
    if (!dy || (!isZoomed() && !e.ctrlKey && (dy > 0 || performance.now() - lastScroll < 400))) return;
    e.preventDefault();
    const factor = Math.min(2, Math.max(0.5, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.002))));
    zoomBy(factor, ...framePoint(e.clientX, e.clientY));
  }, { passive: false });

  ui.frame.addEventListener("dblclick", (e) => zoomBy(e.shiftKey ? 0.5 : 2, ...framePoint(e.clientX, e.clientY), true));

  const pointers = new Map(); 
  ui.frame.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    try {
      ui.frame.setPointerCapture(e.pointerId);
    } catch (err) {
    }
  });
  ui.frame.addEventListener("pointermove", (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const before = [...pointers.values()];
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (before.length >= 2) {
      const after = [...pointers.values()];
      const dist = (p) => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
      const mid = (p) => [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
      const [m0, m1] = [mid(before), mid(after)];
      if (dist(before) > 0) zoomBy(dist(after) / dist(before), ...framePoint(m0[0], m0[1]));
      panBy(m1[0] - m0[0], m1[1] - m0[1]);
    } else if (isZoomed()) {
      ui.frame.classList.add("is-dragging");
      panBy(e.clientX - last[0], e.clientY - last[1]);
    }
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) ui.frame.classList.remove("is-dragging");
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => ui.frame.addEventListener(type, release));

  const ARROWS = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  ui.frame.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") zoomBy(STEP, null, null, true);
    else if (e.key === "-" || e.key === "_") zoomBy(1 / STEP, null, null, true);
    else if (e.key === "0") resetZoom(true);
    else if (ARROWS[e.key] && isZoomed()) panBy(ARROWS[e.key][0] * ui.frame.clientWidth * 0.1, ARROWS[e.key][1] * ui.frame.clientHeight * 0.1, true);
    else return;
    e.preventDefault();
  });
  resetZoom();

  function syncOptions() {
    const parts = [];
    if (THEMES.length > 1) parts.push(`${THEMES.find((t) => t.key === theme).label} colours`);
    if (SAMPLE_SETS.length > 1) parts.push(sampleSetLabel(sampleSet));
    parts.push(`max distance ${(Number(ui.maxDistance.value) || 0.1).toFixed(2)}`);
    if (ui.name.value.trim()) parts.push(`name "${clip(ui.name.value.trim())}"`);
    ui.optionsSummary.textContent = parts.join(", ");
    ui.regionHint.textContent = region === SLOW_REGION ? SLOW_HINT : "";
    ui.sampleSetButtons.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.samples === sampleSet)));
    ui.themeButtons.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === theme)));
  }

  REGIONS.forEach((r) => ui.regionButtons.append(new Option(r.label, r.key)));
  ui.regionButtons.value = region;
  ui.regionButtons.addEventListener("change", () => {
    region = ui.regionButtons.value;
    if (!scaleTouched) ui.maxDistance.value = autoScale(region);
    optionChanged();
  });
  ui.regionField.hidden = !REGIONS.length;
  ui.maxDistance.value = autoScale(region);
  ui.maxDistance.addEventListener("change", () => {
    scaleTouched = true;
    optionChanged();
  });
  ui.name.addEventListener("input", syncOptions);
  ui.name.addEventListener("change", optionChanged);

  SAMPLE_SETS.forEach((s) => {
    const button = make("button", "choice", s.label);
    button.type = "button";
    button.dataset.samples = s.key;
    button.addEventListener("click", () => {
      sampleSet = s.key;
      optionChanged();
    });
    ui.sampleSetButtons.append(button);
  });
  ui.sampleSetField.hidden = SAMPLE_SETS.length < 2;

  THEMES.forEach((t) => {
    const button = make("button", "choice", t.label);
    button.type = "button";
    button.dataset.theme = t.key;
    button.addEventListener("click", () => {
      theme = t.key;
      optionChanged();
    });
    ui.themeButtons.append(button);
  });
  ui.themeField.hidden = THEMES.length < 2;

  LAYERS.forEach((l) => {
    const label = make("label", "check"), box = make("input");
    box.type = "checkbox";
    box.autocomplete = "off";
    box.dataset.layer = l.key;
    box.checked = activeLayers.has(l.key);
    box.addEventListener("change", () => {
      if (box.checked) activeLayers.add(l.key);
      else activeLayers.delete(l.key);
      optionChanged();
    });
    label.append(box, l.label);
    ui.layerButtons.append(label);
  });
  ui.layerField.hidden = !LAYERS.length;
  syncOptions();

  (cfg.samples || []).forEach((sample) => {
    if (!sample || !sample.coords) return;
    const button = make("button", "button-secondary", sample.label || "Example");
    button.type = "button";
    button.addEventListener("click", () => {
      if (job) return; 
      ui.coords.value = sample.coords;
      ui.name.value = "";
      setInputError("");
      updateHint();
      syncOptions();
      syncClear();
      createMap();
    });
    ui.sampleButtons.append(button);
  });
  ui.samples.hidden = !ui.sampleButtons.children.length;

  // As in site.js: your own coordinates are filled in on the other tools too. They stay in this tab until it is closed.
  if (!ui.coords.value) ui.coords.value = recall();
  const clear = make("button", "clear-btn", "Clear");
  clear.type = "button";
  function syncClear() { clear.hidden = !ui.coords.value; }
  clear.addEventListener("click", () => {
    ui.coords.value = "";
    remember("");
    setInputError("");
    updateHint();
    syncClear();
    ui.coords.focus();
  });
  ui.coords.previousElementSibling.querySelector("a").before(clear);
  syncClear();

  let hintTimer = 0;
  ui.coords.addEventListener("input", () => {
    syncClear();
    setInputError("");
    clearTimeout(hintTimer);
    hintTimer = setTimeout(updateHint, 120);
  });
  ui.coords.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && typeof ui.form.requestSubmit === "function") ui.form.requestSubmit();
  });
  updateHint(); 

  if (!canRun) {
    setStatus("error", NO_SUPPORT);
  } else if (fromFile) {
    setStatus("error", NO_FILE);
    ui.fileNotice.hidden = false;
  } else if (navigator.connection && navigator.connection.saveData) {
    setStatus("idle", "The map engine (a one-time download) loads when you start.");
    ui.form.addEventListener("focusin", startEngine, { once: true });
  } else {
    const boot = () => (window.requestIdleCallback ? window.requestIdleCallback(startEngine, { timeout: 2000 }) : setTimeout(startEngine, 300));
    if (document.readyState === "complete") boot();
    else window.addEventListener("load", boot, { once: true });
  }

  const gallery = $("gallery");
  (cfg.examples || []).filter((x) => x && x.file).forEach((x) => {
    const src = String(x.file);
    const title = String(x.title || src);
    const link = Object.assign(make("a", "example"), { href: src, target: "_blank", rel: "noopener" });
    link.setAttribute("aria-label", `${title}, ${x.note}: open the full-size map`);
    const thumb = x.thumb ? String(x.thumb) : src.replace(/\.png$/i, ".webp");
    const img = Object.assign(make("img"), { alt: "", loading: "lazy", decoding: "async", width: x.width || 900, height: x.height || 920 });
    img.addEventListener("error", () => { if (img.src !== new URL(src, location.href).href) img.src = src; }, { once: true });
    img.src = thumb;
    const frame = make("span", "example-thumb");
    frame.append(img);
    const caption = make("figcaption");
    caption.append(make("span", "example-title", title));
    if (x.note) caption.append(make("span", "example-note", x.note));
    const figure = make("figure");
    figure.append(frame, caption);
    link.append(figure);
    gallery.append(link);
  });
})();
