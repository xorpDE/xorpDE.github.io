import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/pyodide.mjs";

const PYODIDE_BASE = "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/";
const BUNDLE_URL = new URL("heatmap-engine.zip?v=20261222zd", self.location.href).href;
const ENGINE_DIR = "/home/pyodide/engine";
const PACKAGE_DIR = `${ENGINE_DIR}/g25heatmap`;

const LAYER_FILES = {
  countries: "heatmap-countries.geojson",
  regions: "heatmap-regions.geojson",
  landscape: "heatmap-relief.jpg",
};
const loadedLayers = new Set();

let engine = null;
let python = null;
let queue = Promise.resolve();

function status(stage, text, progress = null) {
  self.postMessage({ type: "status", stage, text, progress });
}

async function init() {
  status("boot", "Downloading the map engine (only the first time)...", 0.02);
  const pyodide = await loadPyodide({ indexURL: PYODIDE_BASE });
  status("packages", "Loading numpy, scipy and matplotlib...", 0.08);
  await pyodide.loadPackage(["numpy", "scipy", "matplotlib", "pillow"]);
  status("engine", "Loading the reference populations and map data...", 0.24);
  const response = await fetch(BUNDLE_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error(`could not download ${BUNDLE_URL} (HTTP ${response.status})`);
  pyodide.unpackArchive(await response.arrayBuffer(), "zip", { extractDir: PACKAGE_DIR });
  pyodide.runPython([
    "import os, sys",
    `pkg = "${PACKAGE_DIR}"`,
    'os.makedirs(pkg + "/data", exist_ok=True)',
    "for name in os.listdir(pkg):",
    '    if name.endswith((".geojson", ".csv")):',
    '        os.replace(pkg + "/" + name, pkg + "/data/" + name)',
    `if "${ENGINE_DIR}" not in sys.path: sys.path.insert(0, "${ENGINE_DIR}")`,
  ].join("\n"));
  python = pyodide;
  engine = pyodide.pyimport("g25heatmap.webapp");
  engine.warmup();
  status("ready", "Map engine ready.", null);
  self.postMessage({ type: "ready" });
}

const ready = init().catch((err) => {
  self.postMessage({
    type: "error",
    id: null,
    kind: "internal",
    message: "The map engine could not be loaded: " + (err && err.message ? err.message : String(err)),
  });
  throw err;
});

async function loadLayers(layers) {
  for (const key of layers) {
    if (loadedLayers.has(key)) continue;
    status("layers", "Loading the map layers...", 0.28);
    const response = await fetch(new URL(LAYER_FILES[key], self.location.href).href);
    if (!response.ok) throw new Error(`${LAYER_FILES[key]}: HTTP ${response.status}`);
    python.FS.writeFile(`${PACKAGE_DIR}/data/${LAYER_FILES[key]}`, new Uint8Array(await response.arrayBuffer()));
    loadedLayers.add(key);
  }
}

async function render(msg) {
  const layers = (Array.isArray(msg.layers) ? msg.layers : []).filter((key) => Object.hasOwn(LAYER_FILES, key));
  try {
    await loadLayers(layers);
  } catch (err) {
    self.postMessage({ type: "error", id: msg.id, kind: "internal", message: "a map layer could not be loaded: " + String(err && err.message || err) });
    return;
  }
  status("distances", "Reading your coordinates...", 0.3);
  const progress = (stage, text, fraction) => status(stage, text, fraction);
  let out;
  try {
    out = engine.render(String(msg.coords || ""), msg.name ? String(msg.name) : undefined,
      Number(msg.maxDistance) || 0.1, String(msg.brand || ""), String(msg.region || "europe"), progress,
      Array.isArray(msg.view) && msg.view.length === 4 ? msg.view.map(Number) : undefined,
      msg.samples ? String(msg.samples) : undefined, msg.theme ? String(msg.theme) : undefined, layers.join(","));
  } catch (err) {
    self.postMessage({ type: "error", id: msg.id, kind: "internal", message: String(err && err.message || err) });
    return;
  }
  try {
    const meta = JSON.parse(out.get(1));
    const pngProxy = out.get(0);
    if (!pngProxy) {
      self.postMessage({ type: "error", id: msg.id, kind: meta.kind || "internal", message: meta.error || "Unknown error" });
      return;
    }
    const bytes = pngProxy.toJs();
    pngProxy.destroy();
    const png = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    status("done", "Done.", 1);
    self.postMessage({ type: "result", id: msg.id, png, ...meta }, [png]);
  } finally {
    out.destroy();
  }
}

self.onmessage = (event) => {
  const msg = event.data || {};
  if (msg.type !== "render") return;
  queue = queue
    .then(() => ready)
    .then(() => render(msg))
    .catch(() => {
    });
};
