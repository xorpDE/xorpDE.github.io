"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  if (typeof COMPARE_DATA === "undefined") { $("summary").textContent = "The map data could not be loaded. Please reload the page."; return; }
  const D = COMPARE_DATA, { W, H } = D;
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  // In this order so that colour-blind visitors can tell them apart, above all the first three.
  const COLORS = ["#e0315c", "#1c86ee", "#f59e0b", "#0d9aa8", "#5b3fc4", "#7a4a1e"];
  const pretty = (s) => s.replace(/_o(\d*)(?=_|$)/, (m, i) => " outlier" + (i ? " " + i : "")).replace(/_/g, " ");
  const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const words = (s) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const distance = (a, b) => { let s = 0; for (let k = 0; k < 25; k++) s += (a[k] - b[k]) ** 2; return Math.sqrt(s); };

  // ---- populations that can be chosen
  const moriopoulos = D.pops.map((p) => ({ raw: p[0], name: pretty(p[0]), v: p.slice(2), id: `m:${p[0]}`, from: `Moriopoulos, ${p[1]} ${p[1] === 1 ? "person" : "people"}` }));
  const makedonas = D.makedonas.map((p) => ({ raw: p[0], name: pretty(p[0]), v: p.slice(1), id: p[0], from: "Makedonas G25" }));
  const choices = [...makedonas, ...moriopoulos].map((p) => ({ ...p, key: ` ${words(p.name).join(" ")}` }));

  // ---- regions: each is a blend of one or more populations
  const specs = D.specs.map((s) => {
    const v = new Float64Array(25);
    for (let i = 1; i < s.length; i += 2) moriopoulos[s[i]].v.forEach((x, k) => { v[k] += x * s[i + 1]; });
    return { v, estimated: Boolean(s[0]) };
  });
  const { scale: [kx, ky], translate: [tx, ty] } = D.geo.t;
  const arcs = D.geo.arcs.map((a) => {
    const out = new Float32Array(a.length);
    let x = 0, y = 0;
    for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; out[i] = x * kx + tx; out[i + 1] = y * ky + ty; }
    return out;
  });
  function trace(polygons) {
    const path = new Path2D(), box = [1e9, 1e9, -1e9, -1e9];
    for (const polygon of polygons) for (const ring of polygon) {
      let first = true;
      for (const id of ring) {
        const a = arcs[id < 0 ? ~id : id], n = a.length / 2;
        for (let j = first ? 0 : 1; j < n; j++) {
          const i = (id < 0 ? n - 1 - j : j) * 2, x = a[i], y = a[i + 1];
          if (first) { path.moveTo(x, y); first = false; } else path.lineTo(x, y);
          if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (x > box[2]) box[2] = x; if (y > box[3]) box[3] = y;
        }
      }
      path.closePath();
    }
    return { path, box };
  }
  const regions = [], countries = new Map();
  D.props.forEach(([name, country, spec, weight, owner], i) => {
    if (D.countries[country] === "Antarctica") return;
    const region = { id: i, name, country: D.countries[country], owner, weight, ...trace(D.geo.r[i]), v: null, estimated: false };
    if (spec >= 0) Object.assign(region, specs[spec]);
    regions.push(region);
    if (!countries.has(owner)) countries.set(owner, { name: D.countries[owner], v: new Float64Array(25), total: 0 });
    if (region.v) { const c = countries.get(owner); c.total += weight; region.v.forEach((x, k) => { c.v[k] += x * weight; }); }
  });
  for (const c of countries.values()) if (c.total) c.v = c.v.map((x) => x / c.total); else c.v = null;
  const lakes = new Path2D();
  for (const l of D.geo.l) lakes.addPath(trace(l).path);
  // A line shared by two regions is a regional border, or a country border when the countries differ.
  const inner = new Path2D(), outer = new Path2D(), seen = new Map();
  for (const r of regions) for (const polygon of D.geo.r[r.id]) for (const ring of polygon) for (const id of ring) {
    const j = id < 0 ? ~id : id;
    if (!seen.has(j)) { seen.set(j, r); continue; }
    if (seen.get(j) === r) continue;
    const path = seen.get(j).owner === r.owner ? inner : outer, a = arcs[j];
    path.moveTo(a[0], a[1]);
    for (let q = 2; q < a.length; q += 2) path.lineTo(a[q], a[q + 1]);
  }

  // The border of a whole country, for highlighting it: every line that only one of its regions has.
  const borders = new Map();
  function border(owner) {
    if (!borders.has(owner)) {
      const uses = new Map(), path = new Path2D();
      for (const r of regions) if (r.owner === owner) for (const polygon of D.geo.r[r.id]) for (const ring of polygon) for (const id of ring) { const j = id < 0 ? ~id : id; uses.set(j, (uses.get(j) || 0) + 1); }
      for (const [j, n] of uses) if (n === 1) { const a = arcs[j]; path.moveTo(a[0], a[1]); for (let q = 2; q < a.length; q += 2) path.lineTo(a[q], a[q + 1]); }
      borders.set(owner, path);
    }
    return borders.get(owner);
  }

  // ---- state
  const byId = new Map(choices.map((p) => [p.id, p]));
  const EXAMPLES = [
    ["Albanian or Greek", ["Albanian_Kosovo", "Greek_Thessaly"]],
    ["Serb, Bulgarian or Romanian", ["Serb", "Bulgarian", "Romanian"]],
    ["German, Italian or Russian", ["German", "Italian", "Russian"]],
    ["Around the world", ["English", "Yoruba_Nigeria", "Japanese", "Lebanese_Arab_Muslim", "Tamil_Sri_Lanka", "Karitiana"], "world"]
  ];
  const state = { items: [], unit: "country", fade: false };
  const choose = (ids) => state.items.splice(0, 99, ...ids.map((id) => byId.get(id)).filter(Boolean).map((p, i) => ({ ...p, color: COLORS[i] })));
  choose(EXAMPLES[0][1]);
  let results = [], groups = [], counts = [];
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (c, d, t) => { const a = hex(c), b = hex(d); return `rgb(${a.map((x, i) => Math.round(x * t + b[i] * (1 - t))).join()})`; };
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function classify() {
    const { items } = state, ready = items.length >= 2;
    counts = items.map(() => 0);
    const none = css("--map-none"), paper = css("--surface"), byColor = new Map(), decided = new Map();
    let span = Infinity;
    items.forEach((a, i) => items.slice(i + 1).forEach((b) => { span = Math.min(span, distance(a.v, b.v)); }));
    results = regions.map((r) => {
      const unit = state.unit === "country" ? countries.get(r.owner) : r;
      let res = decided.get(unit);
      if (!res) {
        res = { best: -1, d: [], color: none };
        if (unit.v && ready) {
          res.d = items.map((p) => distance(unit.v, p.v));
          res.best = res.d.indexOf(Math.min.apply(null, res.d));
          counts[res.best]++;
          res.color = items[res.best].color;
          if (state.fade) {
            const [first, second] = [...res.d].sort((a, b) => a - b);
            const strength = [0.3, 0.5, 0.7, 0.85, 1][Math.min(4, Math.floor((second - first) / (span || 1) * 12))];
            if (strength < 1) res.color = mix(res.color, paper, strength);
          }
        }
        decided.set(unit, res);
      }
      if (!byColor.has(res.color)) byColor.set(res.color, new Path2D());
      byColor.get(res.color).addPath(r.path);
      return res;
    });
    groups = [...byColor];
  }

  // ---- drawing
  function scene(g, w, h, k, x, y, lk = k) {
    const sea = css("--map-sea"), line = css("--map-line");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = sea;
    g.fillRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, x, y);
    g.lineJoin = g.lineCap = "round";
    for (const [color, path] of groups) {
      g.fillStyle = g.strokeStyle = color;
      g.lineWidth = 0.7 / k; // closes the hairline gaps between neighbours
      g.fill(path);
      g.stroke(path);
    }
    g.fillStyle = sea;
    g.fill(lakes);
    if (state.unit === "region") { g.strokeStyle = `rgb(${line} / 0.3)`; g.lineWidth = Math.min(0.25, 0.9 / lk); g.stroke(inner); }
    g.strokeStyle = `rgb(${line} / 0.85)`;
    g.lineWidth = Math.min(0.7, 1.7 / lk);
    g.stroke(outer);
  }
  const canvas = $("map"), ctx = canvas.getContext("2d"), cache = document.createElement("canvas");
  let view = { k: 1, x: 0, y: 0 }, drawn = view, dpr = 1, hot = -1, timer = 0, frame = 0, width = 0, height = 0;
  const cw = () => canvas.clientWidth, ch = () => canvas.clientHeight;
  function sharp() {
    clearTimeout(timer);
    cache.width = canvas.width; cache.height = canvas.height;
    scene(cache.getContext("2d"), cache.width, cache.height, view.k * dpr, view.x * dpr, view.y * dpr);
    drawn = { ...view };
    blit();
  }
  function blit() {
    frame = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = css("--map-sea");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = view.k / drawn.k;
    ctx.setTransform(s, 0, 0, s, (view.x - drawn.x * s) * dpr, (view.y - drawn.y * s) * dpr);
    ctx.drawImage(cache, 0, 0);
    if (hot >= 0) {
      ctx.setTransform(view.k * dpr, 0, 0, view.k * dpr, view.x * dpr, view.y * dpr);
      ctx.strokeStyle = css("--text");
      ctx.lineWidth = 2 / view.k;
      ctx.lineJoin = "round";
      ctx.stroke(state.unit === "country" ? border(regions[hot].owner) : regions[hot].path);
    }
  }
  const touch = () => { if (!frame) frame = requestAnimationFrame(blit); };
  // While moving, the last picture is shifted; the sharp one follows when the map rests.
  function moved() {
    clamp(); touch(); clearTimeout(timer); timer = setTimeout(sharp, 140);
    if (quick && Math.abs(view.x - home.x) + Math.abs(view.y - home.y) + Math.abs(view.k / home.k - 1) * 999 > 1) setQuick("");
  }
  const minK = () => Math.min(cw() / W, ch() / (H * 0.86));
  function clamp() {
    view.k = Math.min(60, Math.max(minK(), view.k));
    const w = W * view.k, h = H * 0.86 * view.k;
    view.x = w <= cw() ? (cw() - w) / 2 : Math.min(0, Math.max(cw() - w, view.x));
    view.y = h <= ch() ? (ch() - h) / 2 : Math.min(0, Math.max(ch() - h, view.y));
  }
  function zoom(f, px = cw() / 2, py = ch() / 2) {
    const k = Math.min(60, Math.max(minK(), view.k * f)), s = k / view.k;
    view = { k, x: px - (px - view.x) * s, y: py - (py - view.y) * s };
    moved();
  }
  // Robinson projection table, one entry per 5 degrees of latitude
  const RX = [1, .9986, .9954, .99, .9822, .973, .96, .9427, .9216, .8962, .8679, .835, .7986, .7597, .7186, .6732, .6213, .5722, .5322];
  const RY = [0, .062, .124, .186, .248, .31, .372, .434, .4958, .5571, .6176, .6769, .7346, .7903, .8435, .8936, .9394, .9761, 1];
  function project(lon, lat) {
    const a = Math.min(17.999, Math.abs(lat) / 5), i = Math.floor(a), t = a - i, at = (T) => T[i] + (T[i + 1] - T[i]) * t;
    return [W / 2 + W / 2 * at(RX) * lon / 180, H / 2 - Math.sign(lat) * H / 2 * at(RY)];
  }
  const VIEWS = { world: null, europe: [-12, 34, 45, 66], balkans: [12, 34.5, 31, 48] };
  let quick = "", home = view;
  // While one of the ready views is shown, a finger moving up or down scrolls the page. After zooming, it moves the map.
  function setQuick(key) {
    quick = key;
    canvas.style.touchAction = key ? "pan-y" : "none";
    document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === key)));
  }
  function goTo(key) {
    view = { k: 0, x: 0, y: 0 };
    if (VIEWS[key]) {
      const [l, b, r, t] = VIEWS[key];
      const [x0] = project(l, (b + t) / 2), [x1] = project(r, (b + t) / 2), y0 = project(0, t)[1], y1 = project(0, b)[1];
      const k = Math.min(cw() / (x1 - x0), ch() / (y1 - y0));
      view = { k, x: cw() / 2 - k * (x0 + x1) / 2, y: ch() / 2 - k * (y0 + y1) / 2 };
    }
    clamp();
    home = { ...view };
    setQuick(key);
    hideTip();
    sharp();
  }

  // ---- page
  const regionWord = (n) => (state.unit === "country" ? (n === 1 ? "country" : "countries") : n === 1 ? "region" : "regions");
  const hideTip = () => { $("tip").hidden = true; hot = -1; };
  const own = (p) => !p.id;
  // What a colour change needs; update() also rebuilds the list of populations.
  function recolour() {
    classify();
    hideTip();
    const { items } = state, ready = items.length >= 2;
    $("summary").replaceChildren(...(ready ? [el("span", "Worldwide:"), ...items.map((p, i) => {
      const s = el("span"), swatch = el("i");
      swatch.style.setProperty("--c", p.color);
      s.append(swatch, `${p.name}: ${counts[i].toLocaleString("en")} ${regionWord(counts[i])}`, el("span", ". ", "visually-hidden"));
      return s;
    })] : [el("span", "Choose at least two populations.")]));
    if (canvas.width && width) sharp();
  }
  function update() {
    const { items } = state, ready = items.length >= 2;
    $("picks").replaceChildren(...items.map((p, i) => {
      const li = el("li"), color = el("input"), name = el("strong", p.name), remove = el("button", "\u00d7", "act-btn");
      Object.assign(color, { type: "color", value: p.color, title: "Change the colour" });
      color.setAttribute("aria-label", `Colour of ${p.name}`);
      color.addEventListener("change", () => { p.color = color.value; recolour(); });
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove ${p.name}`);
      remove.addEventListener("click", () => {
        items.splice(i, 1);
        setError("");
        changed();
        const next = $("picks").querySelectorAll(".act-btn");
        if (next.length) next[Math.min(i, next.length - 1)].focus(); else $("search").focus();
      });
      name.append(el("small", p.from));
      li.append(color, name, remove);
      return li;
    }));
    // Coordinates used in another tool in this tab
    const mine = XORPDE.parseCoordinates(XORPDE.recall()).samples.filter((s) => !items.some((p) => distance(p.v, s.coords) < 1e-9)).slice(0, 3);
    $("mine").hidden = !mine.length;
    $("mineButtons").replaceChildren(...mine.map((s) => {
      const b = el("button", `Add ${ownName(s)}`, "chip");
      b.type = "button";
      b.addEventListener("click", () => add(ownItem(s)));
      return b;
    }));
    canvas.setAttribute("aria-label", `World map coloured by the closest of ${items.map((p) => p.name).join(", ")}. Arrow keys move it, plus and minus zoom, Enter shows the distances in the middle.`);
    $("save").disabled = !ready;
    $("copyLink").disabled = items.every(own);
    $("note").textContent = items.some(own) ? "Your own coordinates are never part of the link." : "";
    $("fade").checked = state.fade;
    document.querySelectorAll("[data-unit]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.unit === state.unit)));
    recolour();
  }

  // ---- the address keeps the chosen populations, so it can be shared. Own coordinates are left out.
  let place = "";
  function link() {
    const q = new URLSearchParams();
    state.items.forEach((p) => { if (!own(p)) q.append("p", p.id); });
    if (!q.has("p")) return "";
    if (state.unit === "region") q.set("by", "region");
    if (state.fade) q.set("fade", "1");
    if (place) q.set("view", place);
    return `#${q}`;
  }
  function changed() {
    update();
    try { history.replaceState(null, "", link() || location.pathname + location.search); } catch (e) { }
  }
  function readLink() {
    const q = new URLSearchParams(location.hash.slice(1)), ids = [...new Set(q.getAll("p"))].slice(0, COLORS.length);
    if (!ids.length) return false;
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length < ids.length) choose(ids);
    setError(missing.length ? `Not found: ${missing.map((id) => pretty(id.replace(/^m:/, ""))).join(", ")}. The link may be old or incomplete.` : "");
    state.unit = q.get("by") === "region" ? "region" : "country";
    state.fade = q.get("fade") === "1";
    place = Object.keys(VIEWS).includes(q.get("view")) ? q.get("view") : "";
    return true;
  }
  // The whole world is too small to read on a phone, so narrow screens start with Europe.
  const firstView = () => place || (cw() < 600 ? "europe" : "world");

  // ---- choosing populations
  const setError = (t) => { $("error").textContent = t || ""; $("error").hidden = !t; };
  const ownName = (s) => pretty(s.name) || "my sample";
  const ownItem = (s) => ({ name: pretty(s.name) || "My sample", v: s.coords, from: "Your coordinates" });
  function clearSearch() { $("search").value = ""; $("found").replaceChildren(); setError(""); }
  function add(...list) {
    let problem = "";
    for (const p of list) {
      if (state.items.length >= COLORS.length) { problem = `At most ${COLORS.length} populations fit on one map. Remove one first.`; break; }
      if (state.items.some((x) => distance(x.v, p.v) < 1e-9)) { problem = `${p.name} is already on the map.`; continue; }
      state.items.push({ ...p, color: COLORS.find((c) => !state.items.some((x) => x.color === c)) || COLORS[0] });
    }
    clearSearch();
    changed();
    setError(problem);
    if (!matchMedia("(pointer: coarse)").matches) $("search").focus({ preventScroll: true });
  }
  const isCoordinates = (t) => (t.match(/\d\.\d/g) || []).length > 2 || /(?:[,;\t][^,;\t]*){20}/.test(t);
  function addCoordinates(text) {
    const { samples, errors } = XORPDE.parseCoordinates(text);
    if (!samples.length) return setError(errors[0] || "No G25 coordinates found in the text.");
    const known = XORPDE.parseCoordinates(XORPDE.recall()).samples;
    if (!samples.every((s) => known.some((k) => distance(k.coords, s.coords) < 1e-9))) XORPDE.remember(text);
    add(...samples.map(ownItem));
    if (errors.length) setError(errors[0]);
  }
  // Names of countries and languages that are not in the names of the populations
  const ALSO = new Map(Object.entries({
    serb: "serbia serbian", croat: "croatia croatian", greek: "greece", turkish: "turkey", italian: "italy", german: "germany", spanish: "spain", french: "france",
    english: "england british", polish: "poland", swedish: "sweden", finnish: "finland", danish: "denmark", dutch: "netherlands holland", slovene: "slovenia slovenian",
    bosniak: "bosnia bosnian", swiss: "switzerland", hungarian: "hungary", irish: "ireland", scottish: "scotland", welsh: "wales", czech: "czechia", ukrainian: "ukraine",
    norwegian: "norway", portuguese: "portugal", persian: "iran iranian", han: "china chinese", kurdish: "kurd kurdistan", roma: "gypsy romani", aromanian: "vlach"
  }).flatMap(([name, others]) => others.split(" ").map((o) => [o, name])));
  function search() {
    const text = $("search").value.trim(), box = $("found");
    setError("");
    box.replaceChildren();
    if (isCoordinates(text)) return addCoordinates(text);
    const wanted = words(text).map((w) => (ALSO.has(w) ? [w, ALSO.get(w)] : [w]));
    if (!wanted.length) return;
    const say = (t) => { const p = el("p", t); p.setAttribute("role", "status"); box.append(p); };
    // Most words found first, then whole words and beginnings of words, then short names
    const hits = choices.map((p) => {
      const n = wanted.filter((w) => w.some((x) => p.key.includes(x))).length;
      return { p, n, s: n && wanted.filter((w) => w.some((x) => p.key.includes(` ${x}`))).length + wanted[0].some((x) => p.key.startsWith(` ${x}`)) + wanted.filter((w) => w.some((x) => `${p.key} `.includes(` ${x} `))).length };
    }).filter((h) => h.n).sort((a, b) => b.n - a.n || b.s - a.s || a.p.key.length - b.p.key.length);
    const best = hits.filter((h) => h.n === hits[0].n);
    if (!best.length) return say(`No population found for \u201c${text.slice(0, 40)}\u201d. Try the English name of a people, such as Serb or Turkish.`);
    best.slice(0, 12).forEach(({ p }) => {
      const b = el("button", p.name);
      b.type = "button";
      b.append(el("small", p.from));
      b.addEventListener("click", () => add(p));
      box.append(b);
    });
    if (best.length > 12) say(`Showing 12 of ${best.length}. Type more to narrow it down.`);
  }
  $("search").addEventListener("input", search);
  // A search field drops line breaks, so several pasted lines are read before that happens.
  $("search").addEventListener("paste", (e) => {
    const text = e.clipboardData ? e.clipboardData.getData("text").trim() : "";
    if (/[\r\n]/.test(text) && isCoordinates(text)) { e.preventDefault(); clearSearch(); addCoordinates(text); }
  });
  $("search").addEventListener("keydown", (e) => {
    const b = $("found").querySelector("button");
    if (e.key === "Escape") { e.preventDefault(); clearSearch(); }
    else if (b && (e.key === "Enter" || e.key === "ArrowDown")) { e.preventDefault(); if (e.key === "Enter") b.click(); else b.focus(); }
  });
  $("found").addEventListener("keydown", (e) => {
    const all = [...$("found").querySelectorAll("button")], i = all.indexOf(e.target);
    if (e.key === "Escape") { clearSearch(); $("search").focus(); }
    else if (e.key === "ArrowDown") all[Math.min(all.length - 1, i + 1)].focus();
    else if (e.key === "ArrowUp") (all[i - 1] || $("search")).focus();
    else return;
    e.preventDefault();
  });
  EXAMPLES.forEach(([label, ids, key]) => {
    const b = el("button", label, "chip");
    b.type = "button";
    b.addEventListener("click", () => { choose(ids); clearSearch(); if (key) { place = key; goTo(key); } changed(); });
    $("examples").append(b);
  });
  document.querySelectorAll("[data-unit]").forEach((b) => b.addEventListener("click", () => { state.unit = b.dataset.unit; changed(); }));
  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => { place = b.dataset.view; goTo(place); changed(); }));
  $("fade").addEventListener("change", () => { state.fade = $("fade").checked; changed(); });
  $("copyLink").addEventListener("click", () => XORPDE.copy(location.href.split("#")[0] + link(), $("copyLink")));
  $("zoomIn").addEventListener("click", () => { hideTip(); zoom(1.6); });
  $("zoomOut").addEventListener("click", () => { hideTip(); zoom(1 / 1.6); });
  // ---- pointing, dragging, pinching
  const point = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function find(px, py) {
    const x = (px - view.x) / view.k, y = (py - view.y) / view.k;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return regions.findIndex((r) => x >= r.box[0] && x <= r.box[2] && y >= r.box[1] && y <= r.box[3] && ctx.isPointInPath(r.path, x, y));
  }
  function showTip(px, py) {
    const i = find(px, py), tip = $("tip");
    if (i !== hot) { hot = i; touch(); }
    tip.hidden = i < 0;
    if (i < 0) return;
    const r = regions[i], res = results[i], whole = state.unit === "country";
    const country = countries.get(r.owner).name;
    tip.replaceChildren(el("strong", whole ? country : r.name || r.country), el("small", whole ? "Country average" : r.country + (r.estimated ? ", estimated" : "")));
    if (!res.d.length) tip.append(el("small", "No data"));
    state.items.forEach((p, k) => {
      if (!res.d.length) return;
      const row = el("div", null, k === res.best ? "is-best" : "");
      row.style.setProperty("--c", p.color);
      row.append(el("span", p.name), el("b", res.d[k].toFixed(4)));
      tip.append(row);
    });
    tip.style.left = `${Math.max(6, px + 16 + tip.offsetWidth > cw() ? px - 16 - tip.offsetWidth : px + 16)}px`;
    tip.style.top = `${Math.max(6, py + 16 + tip.offsetHeight > ch() ? py - 16 - tip.offsetHeight : py + 16)}px`;
  }
  const pointers = new Map();
  let travelled = 0, before = null;
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, point(e)); if (pointers.size === 1) { travelled = 0; before = { quick, view: { ...view } }; } });
  canvas.addEventListener("pointermove", (e) => {
    const now = point(e), last = pointers.get(e.pointerId);
    if (!last) { if (e.pointerType === "mouse") showTip(...now); return; }
    const others = [...pointers].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    travelled += Math.hypot(now[0] - last[0], now[1] - last[1]);
    pointers.set(e.pointerId, now);
    if (travelled > 4) { $("tip").hidden = true; hot = -1; canvas.classList.add("is-dragging"); }
    if (others.length) {
      const o = others[0], was = Math.hypot(last[0] - o[0], last[1] - o[1]), is = Math.hypot(now[0] - o[0], now[1] - o[1]);
      view.x += (now[0] - last[0]) / 2; view.y += (now[1] - last[1]) / 2;
      if (was > 0) zoom(is / was, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2);
    } else { view.x += now[0] - last[0]; view.y += now[1] - last[1]; moved(); }
  });
  const up = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) canvas.classList.remove("is-dragging");
    if (e.type === "pointerup" && travelled <= 4) showTip(...point(e));
    // The browser took the finger over to scroll the page: undo the small shift.
    if (e.type === "pointercancel" && before && before.quick) { view = before.view; setQuick(before.quick); moved(); }
  };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { $("tip").hidden = true; hot = -1; touch(); } });
  // Scrolling that began elsewhere on the page goes on over the map instead of zooming it.
  let pageScroll = -1e9;
  window.addEventListener("wheel", (e) => { if (e.target !== canvas) pageScroll = e.timeStamp; }, { passive: true });
  canvas.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && e.timeStamp - pageScroll < 250) { pageScroll = e.timeStamp; hideTip(); touch(); return; }
    if (e.deltaY > 0 && view.k <= minK() * 1.001) return;
    e.preventDefault();
    hideTip();
    zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), ...point(e));
  }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") showTip(cw() / 2, ch() / 2); else hideTip();
    if (move) { view.x += move[0]; view.y += move[1]; moved(); } else if (e.key === "+" || e.key === "=") zoom(1.6); else if (e.key === "-") zoom(1 / 1.6); else if (e.key === "0") goTo("world"); else if (e.key !== "Enter") return touch();
    e.preventDefault();
  });

  // ---- picture: always the whole world, large enough to zoom into, with a title and a legend
  function picture(w = 12000) {
    const out = document.createElement("canvas"), g = out.getContext("2d");
    const u = w / 2400, k = w / W, mapH = Math.round(H * 0.86 * k), font = getComputedStyle(document.body).fontFamily;
    const rows = Math.ceil(state.items.length / 2), top = Math.round(130 * u), bottom = Math.round((60 + rows * 58) * u);
    out.width = w; out.height = top + mapH + bottom;
    scene(g, w, out.height, k, 0, top, k / 3);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = css("--surface"); g.fillRect(0, 0, w, top); g.fillRect(0, top + mapH, w, bottom);
    g.setTransform(u, 0, 0, u, 0, 0);
    g.fillStyle = css("--text"); g.textBaseline = "middle";
    const title = "Is it closer to\u2026";
    g.font = `700 58px ${font}`; g.fillText(title, 50, 69);
    const after = 80 + g.measureText(title).width;
    if (state.fade) { g.font = `400 34px ${font}`; g.fillStyle = css("--muted"); g.fillText("Faded colours: nearly a tie", after, 72); }
    g.font = `400 34px ${font}`; g.fillStyle = css("--muted"); g.textAlign = "right"; g.fillText("xorpde.github.io", 2350, 69); g.textAlign = "left";
    state.items.forEach((p, i) => {
      const x = 50 + (i % 2) * 1175, y = (top + mapH) / u + 58 + Math.floor(i / 2) * 58;
      g.fillStyle = p.color; g.beginPath(); g.roundRect(x, y - 19, 38, 38, 8); g.fill();
      g.fillStyle = css("--text"); g.font = `600 36px ${font}`; g.fillText(p.name, x + 58, y + 2, 1060);
    });
    return out;
  }
  // Phones limit the size of a canvas: one that is too large stays empty, so try a smaller one.
  async function save() {
    const button = $("save"), label = button.textContent, note = $("note").textContent;
    button.disabled = true;
    button.textContent = "Preparing\u2026";
    await new Promise((r) => setTimeout(r, 50));
    let blob = null;
    for (const w of matchMedia("(pointer: coarse)").matches ? [8000, 5400, 3600] : [12000, 8000, 5400]) {
      let out = null;
      try {
        out = picture(w);
        if (out.getContext("2d").getImageData(2, 2, 1, 1).data[3] === 255) blob = await new Promise((r) => out.toBlob(r));
      } catch (e) { blob = null; }
      if (out) out.width = out.height = 0;
      if (blob) break;
    }
    button.textContent = label;
    button.disabled = state.items.length < 2;
    $("note").textContent = blob ? note : "The picture could not be created in this browser.";
    if (!blob) return;
    const a = el("a");
    a.href = URL.createObjectURL(blob);
    a.download = `closer-to-${state.items.map((p) => p.name.replace(/[^\w]+/g, "-")).join("-vs-")}`.slice(0, 116) + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  $("save").addEventListener("click", save);
  window.XORPDE_COMPARE = { picture, search, state, update, goTo };

  function resize() {
    if (cw() === width) return;
    const mid = [(width / 2 - view.x) / view.k, (height / 2 - view.y) / view.k], grown = cw() / width, first = !width;
    width = cw(); height = ch();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    if (first || quick) return goTo(first ? firstView() : quick);
    view.k *= grown; view.x = width / 2 - mid[0] * view.k; view.y = height / 2 - mid[1] * view.k;
    clamp();
    hideTip();
    sharp();
  }
  readLink();
  update();
  resize();
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener("xorpde:theme", update);
  window.addEventListener("hashchange", () => { if (readLink()) { update(); goTo(firstView()); } });
})();