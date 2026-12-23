"use strict";

const groups = hunterGroups;
const samples = groups.flatMap((g, i) => g.sites.flatMap((s) => s.samples.map((coords) => ({ group: i, coords }))));
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const gram = samples.map((a) => Float64Array.from(samples, (b) => dot(a.coords, b.coords)));

// The mix of samples closest to the target: nonnegative weights with sum 1. It starts with the nearest sample
// and moves weight between the two samples that improve the mix most, with an exact line search.
// "closed" holds the groups that are left out. Returns the share of every group and the distance.
function fit(target, closed) {
  const use = samples.map((_, i) => i).filter((i) => !closed.has(samples[i].group));
  const toTarget = samples.map((s) => dot(s.coords, target));
  const start = use.reduce((a, i) => (gram[i][i] - 2 * toTarget[i] < gram[a][a] - 2 * toTarget[a] ? i : a), use[0]);
  const weights = new Float64Array(samples.length), slope = gram[start].map((x, i) => x - toTarget[i]);
  weights[start] = 1;
  for (let step = 0; step < 100000; step++) {
    let to = start, from = -1;
    for (const i of use) {
      if (slope[i] < slope[to]) to = i;
      if (weights[i] > 0 && (from < 0 || slope[i] > slope[from])) from = i;
    }
    const gap = slope[from] - slope[to];
    if (gap < 1e-12) break;
    const amount = Math.min(weights[from], gap / (gram[to][to] + gram[from][from] - 2 * gram[to][from]));
    weights[from] -= amount;
    weights[to] += amount;
    for (const i of use) slope[i] += amount * (gram[to][i] - gram[from][i]);
  }
  const shares = groups.map(() => 0), rest = target.map((x) => -x);
  samples.forEach((s, i) => {
    if (!weights[i]) return;
    shares[s.group] += weights[i];
    s.coords.forEach((x, j) => { rest[j] += weights[i] * x; });
  });
  return { weights: shares, distance: Math.sqrt(dot(rest, rest)) };
}

// Shares this small of a far group are mostly noise, so the group is left out and the rest fitted again.
const SMALLEST = 0.015;
function estimate(target) {
  const closed = new Set();
  for (;;) {
    const result = fit(target, closed);
    const small = groups.map((_, i) => i).filter((i) => groups[i].far && result.weights[i] > 0 && result.weights[i] < SMALLEST).sort((a, b) => result.weights[a] - result.weights[b])[0];
    if (small === undefined) return result;
    closed.add(small);
  }
}
// Allocate tenths so the rows sum to 100.0.
function apportion(weights, total = 1000) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum) return weights.map(() => 0);
  const exact = weights.map((w) => w * total / sum);
  const units = exact.map(Math.floor);
  const remaining = total - units.reduce((a, b) => a + b, 0);
  const order = exact.map((w, i) => ({ i, f: w - units[i] })).sort((a, b) => b.f - a.f);
  for (const { i } of order.slice(0, remaining)) units[i]++;
  return units;
}

const el = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const pct = (units) => (units / 10).toFixed(1) + "%";

function row(label, color, units) {
  const node = make("div", "share");
  node.style.setProperty("--c", color);
  node.style.setProperty("--w", `${units / 10}%`);
  const track = make("div", "share-track");
  track.append(make("span"));
  node.append(make("span", "share-name", label), make("span", "share-value", pct(units)), track);
  return node;
}

const isLight = (color) => {
  const [red, green, blue] = color.match(/\w\w/g).map((h) => parseInt(h, 16));
  return red * 0.3 + green * 0.6 + blue * 0.1 > 112;
};
// Shares below 0.3% are left out and the others scaled to 100%.
const SMALLEST_SHOWN = 0.003;
function summarize(weights) {
  const all = groups.map((r, i) => ({ key: r.key, label: r.label, color: r.color, weight: weights[i] < SMALLEST_SHOWN ? 0 : weights[i] }));
  apportion(all.map((g) => g.weight)).forEach((u, i) => { all[i].units = u; });
  return all;
}
function segments(present) {
  return present.map((g) => {
    const bar = make("div", isLight(g.color) ? "dark-ink" : null, g.units >= 80 ? pct(g.units) : "");
    bar.style.cssText = `width:${g.units / 10}%;background:${g.color}`;
    bar.title = `${g.label} ${pct(g.units)}`;
    return bar;
  });
}

const MEANINGS = {
  Yamnaya: "Bronze Age herders from the steppe north of the Black and Caspian Seas. Their descendants spread across Europe and much of Asia. They were a mix of hunter-gatherers from Eastern Europe and the Caucasus with some farmers. All of that is counted in this row.",
  Anatolian_Farmer: "the first farmers of what is now Turkey. Their descendants brought farming to Europe.",
  WHG: "the people of Western and Central Europe before farming. The samples are from Luxembourg, Switzerland, England, Spain, Belgium, Germany and Denmark.",
  CHG: "hunter-gatherers from what is now Georgia. In Europe most of this ancestry came with the Yamnaya and is counted in their row. This row is the rest, for example from Anatolia.",
  Iran_N: "early farmers from the Zagros Mountains in western Iran. They are related to the Caucasus hunter-gatherers, so the two can trade a few percent.",
  Levant_N: "early farmers from the southern Levant. This row can trade several percent with the Anatolian farmers.",
  Iberomaurusian: "hunter-gatherers from what is now Morocco.",
  WSHG: "people of northern Kazakhstan and western Siberia with much hunter-gatherer ancestry of that region. Some of the samples are from Botai.",
  Lake_Baikal: "hunter-gatherers from around Lake Baikal in Siberia. Turkic and Mongolic peoples carry much of this ancestry.",
  ESHG: "hunter-gatherers from Yakutia and the Kolyma River in northeastern Siberia.",
  Devils_Cave: "hunter-gatherers from Devil's Gate Cave in the Russian Far East, near the Amur region.",
  Jomon: "hunter-gatherers of Japan before farming.",
  Yellow_River: "early millet farmers of northern China.",
  Fujian_N: "early people of the coast of southeastern China.",
  MSEA_N: "early farmers of Vietnam, Laos and Malaysia.",
  Austronesian_Lapita: "the first settlers of Vanuatu and Tonga, about 3,000 years ago. Their ancestors came from around Taiwan and the Philippines.",
  AASI: "the people of India before farmers and herders arrived from the west. No unmixed ancient sample exists, so the file uses two simulated profiles, the present-day Onge of the Andaman Islands and two ancient hunter-gatherers from Laos and Malaysia. South Asians usually also have Zagros and steppe ancestry, so this is not their whole South Asian share.",
  Amerindian: "the first peoples of the Americas, from Alaska to Brazil. The samples are about 2,200 to 10,400 years old.",
  SSA: "present-day Yoruba, Dinka and Mbuti, and ancient people from Shum Laka in Cameroon.",
};
let shown = null;
function render(name, { weights, distance }) {
  const present = summarize(weights).filter((g) => g.units).sort((a, b) => b.units - a.units);
  const fitLevel = distance > 0.05 ? "rough" : distance <= 0.025 ? "close" : "fair";
  shown = { name, present, distance, fitText: { rough: "Rough fit", close: "Close fit", fair: "Fair fit" }[fitLevel] };
  el("name").textContent = name;
  el("rows").replaceChildren(...present.map((g) => row(g.label, g.color, g.units)));
  el("bar").replaceChildren(...segments(present));
  el("steppeNote").hidden = !present.some((g) => g.key === "Yamnaya" && g.units >= 100);
  el("fit").textContent = shown.fitText;
  el("fit").dataset.fit = fitLevel;
  el("warning").hidden = fitLevel !== "rough";
  el("distance").textContent = distance.toFixed(4);
  el("meaning").replaceChildren(...present.map((g) => {
    const p = make("p");
    p.append(make("strong", null, g.label), ": " + MEANINGS[g.key]);
    return p;
  }));
}
function resultText() {
  const lines = [shown.name, "Hunter-Gatherer & Farmer", ""];
  for (const g of shown.present) lines.push(`${pct(g.units)} ${g.label}`);
  return lines.concat("", `Fit distance ${shown.distance.toFixed(4)} (${shown.fitText.toLowerCase()})`, "Made with xorpde.github.io/hunter.html").join("\n");
}
const picture = () => ({
  file: "hunter-gatherer-farmer", title: shown.name, sub: "Hunter-Gatherer & Farmer",
  rows: shown.present.map((g) => ({ name: g.label, value: pct(g.units), share: g.units / 1000, color: g.color, dark: isLight(g.color) })),
  fit: `Fit distance ${shown.distance.toFixed(4)}`,
});
el("sources").replaceChildren(...groups.map((g) => {
  const li = make("li"), count = g.sites.reduce((n, s) => n + s.samples.length, 0);
  li.append(make("strong", null, g.label), ` (${count}): ` + g.sites.map((s) => `${s.name.replace(/_/g, " ")} ${s.samples.length}${s.present ? " (present-day)" : ""}`).join(", "));
  return li;
}));
el("count").textContent = samples.length;const form = document.querySelector("form"), target = el("target");
const field = window.XORPDE.coordinateField(target);
let exampleText = ""; // the last example put into the field; it is not kept for the other tools
function setError(message) {
  el("error").textContent = message;
  if (message) target.setAttribute("aria-invalid", "true");
  else target.removeAttribute("aria-invalid");
}
target.addEventListener("input", () => {
  el("results").hidden = true;
  setError("");
});
target.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); }
});
form.onsubmit = (e) => {
  e.preventDefault();
  el("results").hidden = true;
  const parsed = window.XORPDE.parseCoordinates(target.value), sample = parsed.samples[0];
  if (!sample) return setError(parsed.errors[0] || "Paste one line with a name and 25 numbers.");
  if (sample.coords.some((x) => Math.abs(x) > 1)) return setError("These numbers are too large for scaled G25 coordinates. Check that you copied the scaled ones.");
  if (sample.coords.every((x) => x === sample.coords[0])) return setError("All 25 numbers are the same. Check the line you pasted.");
  const result = estimate(sample.coords);
  if (result.distance > 0.09) return setError(`The fit distance of ${result.distance.toFixed(4)} is too large, so the shares would be misleading. This happens with ancestry the calculator has no group for, such as Papuan, Polynesian or San. Check also that you used the scaled coordinates.`);
  setError("");
  if (target.value !== exampleText) window.XORPDE.remember(target.value);
  render(sample.name || "Your sample", result);
  const note = window.XORPDE_RESULT.inputNote(parsed);
  el("note").textContent = note;
  el("note").hidden = !note;
  el("results").hidden = false;
  el("status").textContent = `${note ? note + " " : ""}Result: ${shown.present.map((g) => `${g.label} ${pct(g.units)}`).join(", ")}. ${shown.fitText}.`;
  el("results").scrollIntoView({ behavior: "auto", block: "start" });
};
el("copy").onclick = async () => {
  el("status").textContent = await window.XORPDE.copy(resultText(), el("copy")) ? "Results copied." : "Copying is blocked in this browser.";
};
el("save").onclick = async () => {
  el("status").textContent = await window.XORPDE_RESULT.saveImage(picture()) ? "Image saved." : "The image could not be created in this browser.";
};
for (const [name, coords] of Object.entries(hunterExamples)) {
  const button = make("button", "chip", name);
  button.type = "button";
  button.onclick = () => {
    target.value = exampleText = [name].concat(coords).join(",");
    field.refresh();
    form.requestSubmit();
  };
  el("examples").append(button);
}