"use strict";

// Every reference is the average of its sites, weighted by the number of individuals.
const average = (r) => {
  const n = r.sources.reduce((s, x) => s + x.n, 0);
  return { ...r, n, coords: r.sources[0].coords.map((_, j) => r.sources.reduce((s, x) => s + x.n * x.coords[j], 0) / n) };
};
const refs = hunterReferences.map(average), later = hunterNear.map(average), world = hunterWorld.map(average), indus = average(hunterIndus);
// Yamnaya is the one later group with a row of its own.
const groups = refs.concat(hunterWorldGroups, { label: "Steppe Herder (Yamnaya)", color: "#38bdf8" }), STEPPE = groups.length - 1;
const WEST = 1, EAST = 2;
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);

// Nonnegative weights with sum 1 and the smallest distance: move weight between
// the two most improving references, with an exact line search.
function fit(target, vectors = refs.map((r) => r.coords)) {
  const weights = vectors.map(() => 1 / vectors.length);
  const residual = target.map((x, j) => vectors.reduce((s, v, i) => s + weights[i] * v[j], 0) - x);
  for (let step = 0; step < 10000; step++) {
    const grad = vectors.map((v) => dot(v, residual));
    const to = grad.indexOf(Math.min(...grad));
    const active = grad.map((g, i) => (weights[i] > 0 ? g : -Infinity));
    const donor = active.indexOf(Math.max(...active));
    const gap = grad[donor] - grad[to];
    if (gap < 1e-13) break;
    const direction = vectors[to].map((x, j) => x - vectors[donor][j]);
    const amount = Math.min(weights[donor], gap / dot(direction, direction));
    weights[donor] -= amount;
    weights[to] += amount;
    direction.forEach((x, j) => { residual[j] += amount * x; });
  }
  return { weights, distance: Math.sqrt(dot(residual, residual)) };
}

// Present-day people descend from the earliest groups through later ones. Fitting the later groups
// alongside the earliest follows the coordinates much better; each later group is then split into
// the earliest ones by its own fit.
const early = refs.map((r) => r.coords).concat([centralAnatolia.coords]);
const toGroups = (w) => refs.map((_, i) => w[i] + (i === 0 ? w[refs.length] : 0));
const split = (coords) => toGroups(fit(coords, early).weights);
// Yamnaya fits the earliest groups poorly, so it is split through its two published parents, which fit better.
const parents = yamnayaParents.map((p) => ({ ...average(p), makeup: split(average(p).coords) }));
const makeup = later.map((r) => (r.label === "Yamnaya" ? refs.map((_, i) => parents.reduce((s, p) => s + p.share * p.makeup[i], 0)) : split(r.coords)));

// Everything the target is fitted with, and how each source counts towards the groups.
const only = (g) => groups.map((_, i) => (i === g ? 1 : 0));
const mix = (weights, list) => groups.map((_, g) => list.reduce((s, x, i) => s + weights[i] * x.parts[g], 0));
const pure = early.map((coords, i) => ({ coords, parts: only(i === refs.length ? 0 : i) }))
  .concat(world.map((r) => ({ coords: r.coords, parts: only(groups.findIndex((g) => g.label === r.group)) })));
const sources = pure.concat(
  later.map((r, i) => ({ coords: r.coords, parts: r.label === "Yamnaya" ? only(STEPPE) : groups.map((_, g) => makeup[i][g] || 0) })),
  { coords: indus.coords, parts: mix(fit(indus.coords, pure.map((x) => x.coords)).weights, pure) });

// Shares this small of a group from outside West Eurasia are mostly noise, so the group is left out and the rest fitted again.
const SMALLEST = 0.015;
function estimate(target) {
  const dropped = new Set();
  for (;;) {
    const list = sources.filter((x) => ![...dropped].some((g) => x.parts[g] > 0.1));
    const { weights, distance } = fit(target, list.map((x) => x.coords)), shares = mix(weights, list);
    const small = shares.map((_, g) => g).filter((g) => g >= refs.length && g < STEPPE && !dropped.has(g) && shares[g] > 0 && shares[g] < SMALLEST).sort((a, b) => shares[a] - shares[b])[0];
    if (small === undefined) return { weights: shares, distance };
    dropped.add(small);
  }
}
// Allocate tenths so the rows sum to 100.0 and a split matches its parent.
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

function row(label, color, units, className = "") {
  const node = make("div", `share ${className}`.trim());
  node.style.setProperty("--c", color);
  node.style.setProperty("--w", `${units / 10}%`);
  const track = make("div", "share-track");
  track.append(make("span"));
  node.append(make("span", "share-name", label), make("span", "share-value", pct(units)), track);
  return node;
}

const isLight = (color) => {
  const [red, green, blue] = color.match(/\w\w/g).map((h) => parseInt(h, 16));
  return red * 0.3 + green * 0.6 + blue * 0.1 > 130;
};
// Western and eastern hunter-gatherers are fitted separately and shown as one group with two parts.
// Yamnaya is shown with the early groups it came from.
const steppeMakeup = makeup[later.findIndex((r) => r.label === "Yamnaya")];
function summarize(weights) {
  const all = groups.map((r, i) => ({ label: r.label, color: r.color, weight: weights[i] }));
  all[WEST] = { label: "European Hunter-Gatherer", color: "#8b5cf6", weight: weights[WEST] + weights[EAST], split: true };
  all.splice(EAST, 1);
  apportion(all.map((g) => g.weight)).forEach((u, i) => { all[i].units = u; });
  const europe = all[WEST], [w, e] = apportion([weights[WEST], weights[EAST]], europe.units);
  europe.parts = [{ label: "Western", color: refs[WEST].color, units: w }, { label: "Eastern", color: refs[EAST].color, units: e }].filter((p) => p.units);
  const steppe = all[all.length - 1];
  steppe.split = true;
  steppe.parts = apportion(steppeMakeup, steppe.units).map((u, i) => ({ label: refs[i].label, color: refs[i].color, units: u })).filter((p) => p.units).sort((a, b) => b.units - a.units);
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
  "Steppe Herder (Yamnaya)": "Bronze Age herders from the steppe north of the Black and Caspian Seas. Their descendants spread across Europe and much of Asia. The smaller rows show the early groups the Yamnaya came from.",
  "Anatolian Neolithic Farmer": "the first farmers of what is now Turkey. Their descendants brought farming to Europe.",
  "European Hunter-Gatherer": "the people of Europe before farming. The western part uses samples from Britain, Ireland, France, Belgium and Luxembourg, the eastern part samples from Russia. What came with the Yamnaya is listed under them.",
  "Caucasus Hunter-Gatherer": "hunter-gatherers from what is now Georgia. In Europe most of this ancestry came with the Yamnaya and is listed under them. This row is the rest, for example from Anatolia.",
  "Zagros Neolithic Farmer": "early farmers from the Zagros Mountains in western Iran. They are related to the Caucasus hunter-gatherers, so the two can trade a few percent.",
  "Levantine Neolithic Farmer": "early farmers from what is now Jordan and Israel.",
  "North African Hunter-Gatherer": "hunter-gatherers from Taforalt in Morocco.",
  "Siberian Hunter-Gatherer": "hunter-gatherers from around Lake Baikal and from Yakutia. Turkic and Mongolic peoples carry much of this ancestry.",
  "Native American": "the first peoples of the Americas, from early hunter-gatherers to people who lived before European contact.",
  "Sub-Saharan African": "West, Central, East and Southern Africans, including early hunter-gatherers from Ethiopia, Kenya, Cameroon and South Africa.",
  "Ancient South Asian": "the people of India before farmers and herders arrived from the west. No unmixed ancient sample exists, so the Irula and Paniya of southern India and an Andaman Islander stand in. South Asians usually also have Zagros and steppe ancestry, so this is not their whole South Asian share.",
  "East Asian": "early farmers from China, Taiwan and Vietnam, and Jomon hunter-gatherers from Japan.",
};

let shown = null;
function render(name, { weights, distance }) {
  const present = summarize(weights).filter((g) => g.units).sort((a, b) => b.units - a.units);
  const fitLevel = distance > 0.05 ? "rough" : distance <= 0.025 ? "close" : "fair";
  shown = { name, present, distance, fitText: { rough: "Rough fit", close: "Close fit", fair: "Fair fit" }[fitLevel] };
  el("name").textContent = name;
  el("rows").replaceChildren(...present.flatMap((g) => [row(g.label, g.color, g.units), ...(g.split ? g.parts.map((p) => row(p.label, p.color, p.units, "is-part")) : [])]));
  el("bar").replaceChildren(...segments(present));
  el("fit").textContent = shown.fitText;
  el("fit").dataset.fit = fitLevel;
  el("warning").hidden = fitLevel !== "rough";
  el("distance").textContent = distance.toFixed(4);
  el("meaning").replaceChildren(...present.map((g) => {
    const p = make("p");
    p.append(make("strong", null, g.label), ": " + MEANINGS[g.label]);
    return p;
  }));
}
function resultText() {
  const lines = [shown.name, "Hunter-Gatherer & Farmer", ""];
  for (const g of shown.present) {
    lines.push(`${pct(g.units)} ${g.label}`);
    if (g.split) g.parts.forEach((p) => lines.push(`  ${pct(p.units)} ${p.label}`));
  }
  return lines.concat("", `Fit distance ${shown.distance.toFixed(4)} (${shown.fitText.toLowerCase()})`, "Made with xorpde.github.io/hunter.html").join("\n");
}
const picture = () => ({
  file: "hunter-gatherer-farmer", title: shown.name, sub: "Hunter-Gatherer & Farmer",
  rows: shown.present.flatMap((g) => [g, ...(g.split ? g.parts.map((p) => ({ ...p, part: true })) : [])])
    .map((g) => ({ name: g.label, value: pct(g.units), share: g.units / 1000, color: g.color, dark: isLight(g.color), part: g.part })),
  fit: `Fit distance ${shown.distance.toFixed(4)}`,
});
const list = (id, groups) => el(id).replaceChildren(...groups.map((r) => {
  const li = make("li");
  li.append(make("strong", null, r.label), `${r.n ? ` (${r.n})` : ""}: ` + r.sources.map((s) => s.name.replace(/_/g, " ")).join(", "));
  return li;
}));
// All sources of a group in one line. Averages of present-day people are named but not counted.
const members = groups.slice(0, STEPPE).map((g, i) => {
  const parts = [refs[i], i === 0 && { ...centralAnatolia, sources: [centralAnatolia] }, ...world.filter((r) => r.group === g.label)].filter(Boolean);
  return { label: g.label, n: parts.reduce((s, r) => s + (r.present ? 0 : r.n), 0), sources: parts.flatMap((r) => r.sources.map((x) => (r.present ? { name: `${x.name} (present-day)` } : x))) };
});
list("sources", members);list("later", later.concat(indus));
list("parents", parents);
el("count").textContent = members.reduce((s, r) => s + r.n, 0);
const form = document.querySelector("form"), target = el("target");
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
  if (result.distance > 0.09) return setError(`The fit distance of ${result.distance.toFixed(4)} is too large, so the shares would be misleading. This happens with ancestry the calculator has no group for, such as Papuan or Polynesian. Check also that you used the scaled coordinates.`);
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