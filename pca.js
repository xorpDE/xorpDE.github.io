(function () {
  "use strict";
  const D = window.BALKAN_DATA;
  const X = window.XORPDE;
  const $ = (id) => document.getElementById(id);
  const PCA = D.pca;

  function project(v) {
    return PCA.evs.map((ev) => {
      let s = 0;
      for (let k = 0; k < 25; k++) s += (v[k] - PCA.mean[k]) * ev[k];
      return s;
    });
  }

  const GROUPS = [
    ["Albanian", "#ef4444"], ["Greek", "#3b82f6"], ["Macedonian", "#a855f7"], ["Bulgarian", "#eab308"],
    ["W. South Slavic", "#06b6d4"], ["Romanian", "#f97316"], ["Aromanian", "#ec4899"], ["Italian", "#22c55e"],
    ["Other", "#a3a3a3"],
  ];
  const GROUP_COLOR = Object.fromEntries(GROUPS);
  const SOURCE_COLOR = { Thracian: "#eab308", Illyrian: "#22c55e", Ancient_Macedonian: "#9333ea", Anatolian: "#dc2626", Slavic: "#2563eb" };
  const SOURCE_LEFT = new Set(["Ancient_Macedonian"]);
  const YOU = "#e07840";
  const AXIS_ENDS = [["Mediterranean", "Slavic"], ["East Mediterranean", "Paleo-Balkan"], null, null];
  const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  const NAMES_FROM = 1.25, NAMES_FROM_NARROW = 1.8;

  const BALKAN = new Set(["Albania", "Kosovo", "North Macedonia", "Greece", "Bulgaria", "Serbia", "Montenegro", "Bosnia", "Croatia", "Slovenia", "Romania", "Moldova"]);
  const shortName = (s) => s.replace(/\s*\([nN]=\d+\)/g, "");
  const points = D.refs.map(([name, display, country, period, date, , group, v]) => ({
    name, display, label: shortName(display), country, period, date, group, v, ancient: group === "Ancient", p: project(v),
    core: group !== "Ancient" && group !== "Other" && group !== "Italian" && BALKAN.has(country),
  }));
  const anchors = Object.entries(D.sources).map(([g, list]) => {
    const avg = new Array(25).fill(0);
    list.forEach(([, v]) => v.forEach((x, k) => { avg[k] += x / list.length; }));
    const display = g.replace(/_/g, " ");
    return { name: g, display, label: display, color: SOURCE_COLOR[g] || "#888888", left: SOURCE_LEFT.has(g), n: list.length, p: project(avg), anchor: true };
  });
  let users = [];

  const canvas = $("pcaCanvas"), wrap = $("plotWrap"), tip = $("tooltip");
  let ctx = canvas.getContext("2d");
  const view = { cx: 0, cy: 0, scale: 1 };
  let home = { cx: 0, cy: 0, scale: 1 }, hits = new Set(), field = null;
  let dimX = 0, dimY = 1, hovered = null, dpr = 1, W = 0, H = 0, fitScale = 1, sized = false;
  let showAncient = true, palette = null, frame = 0;

  const toScreen = (p) => ({ x: W / 2 + (p[dimX] - view.cx) * view.scale, y: H / 2 - (p[dimY] - view.cy) * view.scale });
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }

  // The view that shows all of the given points.
  function fit(list) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    list.forEach(({ p }) => {
      minX = Math.min(minX, p[dimX]); maxX = Math.max(maxX, p[dimX]);
      minY = Math.min(minY, p[dimY]); maxY = Math.max(maxY, p[dimY]);
    });
    return {
      cx: (minX + maxX) / 2, cy: (minY + maxY) / 2,
      scale: Math.min((W - 60) / Math.max(maxX - minX, 1e-6), (H - 70) / Math.max(maxY - minY, 1e-6)) / 1.12,
    };
  }
  const homePoints = () => points.filter((pt) => pt.core).concat(anchors, users);
  function setHome() { home = fit(homePoints()); fitScale = home.scale; }
  function isMoved() {
    return Math.abs(view.scale / home.scale - 1) > 1e-3 || Math.hypot(view.cx - home.cx, view.cy - home.cy) * view.scale > 1;
  }
  function goTo(v) {
    view.cx = v.cx; view.cy = v.cy;
    view.scale = Math.max(fitScale / 6, Math.min(fitScale * 80, v.scale));
    clearHover();
    requestDraw();
  }
  function resetView() { setHome(); goTo(home); }
  function zoomAt(factor, sx, sy) {
    const next = Math.max(fitScale / 6, Math.min(fitScale * 80, view.scale * factor));
    const wx = view.cx + (sx - W / 2) / view.scale, wy = view.cy - (sy - H / 2) / view.scale;
    view.scale = next;
    view.cx = wx - (sx - W / 2) / view.scale;
    view.cy = wy + (sy - H / 2) / view.scale;
    clearHover();
    requestDraw();
  }
  function pan(dx, dy) {
    view.cx += dx / view.scale;
    view.cy -= dy / view.scale;
    clearHover();
    requestDraw();
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scaleBy = W ? w / W : 1, stay = sized && isMoved();
    dpr = window.devicePixelRatio || 1;
    W = w; H = h;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    sized = true;
    if (stay) { setHome(); view.scale *= scaleBy; clearHover(); }
    else resetView();
    draw(); 
  }
  function watchDensity() {
    const q = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    q.addEventListener("change", () => { resize(); watchDensity(); }, { once: true });
  }

  function colors() {
    const dark = X.isDark();
    return {
      dark,
      bg: getComputedStyle(wrap).backgroundColor,
      grid: dark ? "#2a3038" : "#dde1e7",
      tick: dark ? "#949ca7" : "#5f6672",
      axis: dark ? "#3b424c" : "#c3c9d1",
      text: dark ? "#e7eaee" : "#15181d",
      muted: dark ? "#aab2bd" : "#4f5765",
      faint: dark ? "#949ca7" : "#5f6672",
      ancient: dark ? "rgba(231,234,238,0.30)" : "rgba(55,60,70,0.20)",
      ancientEdge: dark ? "rgba(231,234,238,0.62)" : "rgba(55,60,70,0.55)",
      labelBg: dark ? "rgba(30,35,42,0.88)" : "rgba(255,255,255,0.88)",
      ring: dark ? "#ffffff" : "#15181d",
    };
  }
  function gridStep() {
    const t = 90 / view.scale, m = Math.pow(10, Math.floor(Math.log10(t))), n = t / m;
    return n < 2 ? 2 * m : n < 5 ? 5 * m : 10 * m;
  }
  function diamond(x, y, s) { ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); }
  function ink(hex, dark) {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
    return `rgb(${c.map((v) => Math.round(dark ? v + (255 - v) * 0.4 : v * 0.62)).join(",")})`;
  }
  const widths = new Map();
  function textWidth(font, text) {
    const key = font + "|" + text;
    let w = widths.get(key);
    if (w === undefined) { ctx.font = font; w = ctx.measureText(text).width; widths.set(key, w); }
    return w;
  }
  // Finds a free place for a name beside its point. Without one the name is left out, unless it must be shown.
  function placeName(taken, { text, x, y, off, size, weight = 400, color, box, left, must }) {
    const font = `${weight} ${size}px ${FONT}`, w = textWidth(font, text), half = size / 2 + 1;
    const right = [x + off, y], other = [x - off - w, y];
    const spots = (left ? [other, right] : [right, other]).concat([[x - w / 2, y - off - half], [x - w / 2, y + off + half]]);
    if (must) [1.5, 3.5].forEach((n) => [-1, 1].forEach((side) => spots.push([x + 6, y + side * (off + half * n)], [x - 6 - w, y + side * (off + half * n)])));
    const inside = spots.filter(([tx, ty]) => tx >= 26 && tx + w <= W - 4 && ty >= half + 2 && ty <= H - half - 2);
    const free = inside.find(([tx, ty]) => !taken.some((b) => tx < b[2] && tx + w > b[0] && ty - half < b[3] && ty + half > b[1]));
    const spot = free || (must && (inside[0] || spots[0]));
    if (!spot) return null;
    const pad = box ? 3 : 0;
    taken.push([spot[0] - pad, spot[1] - half - pad, spot[0] + w + pad, spot[1] + half + pad]);
    return { text, font, w, size, color, box, tx: spot[0], ty: spot[1] };
  }
  function drawName(C, n) {
    if (n.box) { ctx.fillStyle = C.labelBg; ctx.fillRect(n.tx - 3, n.ty - n.size / 2 - 3, n.w + 6, n.size + 6); }
    ctx.font = n.font;
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.tx, n.ty);
  }

  function draw() {
    if (!W) return;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    const moved = isMoved(), reset = $("resetView");
    wrap.classList.toggle("is-moved", moved);
    if (reset.hidden === moved) {
      if (!moved && document.activeElement === reset) canvas.focus({ preventScroll: true });
      reset.hidden = !moved;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(palette || (palette = colors()));
  }
  function paint(C) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    const step = gridStep(), dec = Math.max(0, -Math.floor(Math.log10(step)));
    const left = view.cx - W / 2 / view.scale, right = view.cx + W / 2 / view.scale;
    const bottom = view.cy - H / 2 / view.scale, top = view.cy + H / 2 / view.scale;
    const ticksX = [], ticksY = [];
    for (let i = Math.ceil(left / step); i * step <= right; i++) ticksX.push(i);
    for (let i = Math.ceil(bottom / step); i * step <= top; i++) ticksY.push(i);
    ctx.lineWidth = 1;
    ctx.strokeStyle = C.grid;
    ticksX.forEach((i) => { const x = Math.round(W / 2 + (i * step - view.cx) * view.scale) + 0.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); });
    ticksY.forEach((i) => { const y = Math.round(H / 2 - (i * step - view.cy) * view.scale) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
    const z = toScreen([0, 0, 0, 0]);
    ctx.strokeStyle = C.axis;
    ctx.beginPath(); ctx.moveTo(Math.round(z.x) + 0.5, 0); ctx.lineTo(Math.round(z.x) + 0.5, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, Math.round(z.y) + 0.5); ctx.lineTo(W, Math.round(z.y) + 0.5); ctx.stroke();

    const r = Math.max(3.5, Math.min(6.5, 3.5 + Math.log2(view.scale / fitScale)));
    const named = view.scale >= fitScale * (W < 600 ? NAMES_FROM_NARROW : NAMES_FROM);
    const visible = (s, m) => s.x > -m && s.x < W + m && s.y > -m && s.y < H + m;
    // After a search the populations that were found stand out and the rest fade.
    const searching = hits.size > 0, faded = 0.22;
    const names = [], found = [], main = [];

    const drawPoint = (pt) => {
      const s = toScreen(pt.p), hit = hits.has(pt), hov = hovered === pt;
      if (!visible(s, 20)) return;
      const size = (pt.ancient ? 0.95 : 1) * r * (hov ? 1.5 : hit ? 1.3 : 1), col = GROUP_COLOR[pt.group];
      ctx.globalAlpha = searching && !hit && !hov ? faded : 1;
      if (pt.ancient) diamond(s.x, s.y, size);
      else { ctx.beginPath(); ctx.arc(s.x, s.y, size, 0, Math.PI * 2); }
      ctx.fillStyle = pt.ancient ? (hit ? C.faint : C.ancient) : col + (hov || hit ? "ee" : "99"); ctx.fill();
      ctx.lineWidth = hov ? 2 : hit ? 1.5 : 1.1;
      ctx.strokeStyle = hov || hit ? C.ring : pt.ancient ? C.ancientEdge : col; ctx.stroke();
      if (hov) return;
      if (hit) found.push({ text: pt.label, x: s.x, y: s.y, off: size + 5, size: 11, weight: 600, color: C.text, box: true, must: hits.size === 1 });
      else if (named && !searching) names.push({ text: pt.label, x: s.x, y: s.y, off: size + 4, size: 9.5, color: pt.ancient ? C.faint : C.muted });
    };
    const order = points.filter((pt) => pt.ancient && showAncient);
    ["Other"].concat(GROUPS.map((g) => g[0]).filter((g) => g !== "Other")).forEach((group) => {
      points.forEach((pt) => { if (!pt.ancient && pt.group === group) order.push(pt); });
    });
    order.forEach((pt) => { if (!hits.has(pt)) drawPoint(pt); });
    points.forEach((pt) => { if (hits.has(pt)) drawPoint(pt); });
    ctx.textAlign = "left"; ctx.textBaseline = "middle";

    const taken = []; // boxes that names must stay clear of
    anchors.forEach((a) => {
      const s = toScreen(a.p);
      if (!visible(s, 120)) return;
      const hov = hovered === a, sz = hov ? 11 : 8.5;
      ctx.globalAlpha = searching && !hits.has(a) && !hov ? faded : 1;
      diamond(s.x, s.y, sz);
      ctx.fillStyle = a.color + "33"; ctx.fill();
      ctx.lineWidth = hov ? 2.6 : 2; ctx.strokeStyle = a.color; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x - sz * 0.5, s.y); ctx.lineTo(s.x + sz * 0.5, s.y); ctx.moveTo(s.x, s.y - sz * 0.5); ctx.lineTo(s.x, s.y + sz * 0.5); ctx.stroke();
      if (visible(s, 0)) taken.push([s.x - sz, s.y - sz, s.x + sz, s.y + sz]);
      if (!searching || hits.has(a) || hov) main.push({ text: a.label, x: s.x, y: s.y, off: sz + 6, size: 11.5, weight: 600, color: ink(a.color, C.dark), box: true, left: a.left, must: true });
    });
    ctx.globalAlpha = 1;
    // Several samples get numbers, the same ones as in the list below the plot.
    const many = users.length > 1, ur = many ? 8.5 : Math.max(5, r * 1.3);
    users.forEach((u, i) => {
      const s = toScreen(u.p);
      if (!visible(s, 120)) return;
      ctx.beginPath(); ctx.arc(s.x, s.y, many ? 14 : r * 2.6, 0, Math.PI * 2); ctx.fillStyle = "rgba(224,120,64,0.16)"; ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y, ur, 0, Math.PI * 2); ctx.fillStyle = YOU; ctx.fill();
      ctx.lineWidth = many ? 1.5 : 2; ctx.strokeStyle = C.ring; ctx.stroke();
      if (many) {
        ctx.font = `700 ${i < 99 ? 10 : 8}px ${FONT}`; ctx.fillStyle = "#15181d"; ctx.textAlign = "center";
        ctx.fillText(i + 1, s.x, s.y + 0.5);
        ctx.textAlign = "left";
      }
      taken.push([s.x - ur, s.y - ur, s.x + ur, s.y + ur]);
      main.unshift({ text: u.label, x: s.x, y: s.y, off: ur + 7, size: 12.5, weight: 600, color: C.text, box: true, must: users.length <= 6 });
    });
    if (hovered && !hovered.anchor && !hovered.user) {
      const s = toScreen(hovered.p);
      main.push({ text: hovered.label, x: s.x, y: s.y, off: r * 1.5 + 5, size: 11.5, weight: 600, color: C.text, box: true, must: true });
    }
    // Where there is not room for every name, the ones closest to your samples come first.
    if (users.length && names.length) {
      const at = users.map((u) => toScreen(u.p));
      names.forEach((n) => { n.d = Math.min(...at.map((s) => Math.hypot(s.x - n.x, s.y - n.y))); });
      names.sort((a, b) => a.d - b.d);
    }
    main.concat(found, names).map((n) => placeName(taken, n)).filter(Boolean).reverse().forEach((n) => drawName(C, n));

    const tickText = (i) => (i === 0 ? 0 : i * step).toFixed(dec);
    const tickFont = `10px ${FONT}`;
    ctx.font = tickFont;
    ticksX.forEach((i) => {
      const x = Math.round(W / 2 + (i * step - view.cx) * view.scale), t = tickText(i), w = textWidth(tickFont, t);
      ctx.fillStyle = C.labelBg; ctx.fillRect(x - w / 2 - 2, H - 33, w + 4, 13);
      ctx.fillStyle = C.tick; ctx.textAlign = "center"; ctx.fillText(t, x, H - 26);
    });
    ticksY.forEach((i) => {
      const y = Math.round(H / 2 - (i * step - view.cy) * view.scale), t = tickText(i), w = textWidth(tickFont, t);
      ctx.fillStyle = C.labelBg; ctx.fillRect(24, y - 11, w + 4, 13);
      ctx.fillStyle = C.tick; ctx.textAlign = "left"; ctx.fillText(t, 26, y - 4);
    });
    ctx.textBaseline = "alphabetic";
    axisTitles(C);
  }
  function axisTitles(C) {
    const titleFont = `600 11px ${FONT}`, endFont = `11px ${FONT}`;
    const put = (text, x, y, align, font) => {
      const w = textWidth(font, text), x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
      ctx.fillStyle = C.labelBg; ctx.fillRect(x0 - 6, y - 13, w + 12, 17);
      ctx.font = font; ctx.fillStyle = C.muted; ctx.textAlign = align; ctx.fillText(text, x, y);
    };
    const axis = (d, length, low, high, y) => {
      const title = `PC${d + 1} (${PCA.var[d]}%)`, ends = AXIS_ENDS[d];
      const half = textWidth(titleFont, title) / 2 + 12;
      if (ends && low + textWidth(endFont, ends[0]) < length / 2 - half && high - textWidth(endFont, ends[1]) > length / 2 + half) {
        put(ends[0], low, y, "left", endFont);
        put(ends[1], high, y, "right", endFont);
      }
      put(title, length / 2, y, "center", titleFont);
    };
    axis(dimX, W, 32, W - 8, H - 6);
    ctx.save(); ctx.translate(13, H); ctx.rotate(-Math.PI / 2);
    axis(dimY, H, 44, H - 8, 2);
    ctx.restore();
  }

  function nearest(sx, sy) {
    let best = null, bestD = Infinity;
    const test = (pt, max) => {
      const s = toScreen(pt.p), d = Math.hypot(s.x - sx, s.y - sy);
      if (d < max && d < bestD) { best = pt; bestD = d; }
    };
    users.forEach((u) => test(u, 16));
    if (best) return best;
    anchors.forEach((a) => test(a, 15));
    if (best) return best;
    points.forEach((pt) => { if (!pt.ancient || showAncient || hits.has(pt)) test(pt, 11); });
    return best;
  }
  function describe(pt) {
    if (pt.anchor) return `<strong>${esc(pt.display)}</strong><small>Calculator source, average of ${pt.n} samples</small>`;
    if (pt.user) return `<strong>${esc(pt.display)}</strong><small>From your input</small>`;
    const date = pt.date && pt.date !== "Various" ? pt.date : "";
    const when = pt.ancient ? [pt.period, date].filter(Boolean).join(", ") : "Modern";
    const group = pt.ancient ? "" : ", " + (pt.group === "Other" ? "other group" : pt.group);
    return `<strong>${esc(pt.display)}</strong><small>${esc([pt.country, when].filter(Boolean).join(", ") + group)}</small>`;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function showTip(pt, cx, cy) {
    if (!pt) { tip.style.display = "none"; return; }
    tip.innerHTML = describe(pt);
    tip.style.display = "block";
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(cx + 14, window.innerWidth - w - 8)) + "px";
    tip.style.top = Math.max(8, cy - h - 10) + "px";
  }
  function clearHover() {
    const had = hovered;
    showTip(null);
    hovered = null;
    return Boolean(had);
  }
  function hover(e) {
    const rect = canvas.getBoundingClientRect();
    const pt = nearest(e.clientX - rect.left, e.clientY - rect.top);
    showTip(pt, e.clientX, e.clientY);
    if (pt !== hovered) { hovered = pt; requestDraw(); }
  }

  const pointers = new Map();
  let drag = null, pinch = null, lastTap = null, lastScroll = 0;
  const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) });
  function endDrag() {
    pointers.clear();
    drag = null; pinch = null;
    canvas.classList.remove("is-dragging");
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return; 
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, moved: false, slop: e.pointerType === "mouse" ? 2 : 6, still: e.pointerType === "touch" && !isMoved() };
    else if (pointers.size === 2) {
      pinch = middle(...pointers.values());
      drag = null; lastTap = null;
    }
  });
  // Until the view is moved, one finger scrolls the page (touch-action in site.css). Two fingers always zoom the plot.
  ["touchstart", "touchmove"].forEach((type) => canvas.addEventListener(type, (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }));
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && drag && e.buttons === 0) endDrag(); 
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const now = middle(...pointers.values()), rect = canvas.getBoundingClientRect();
      pan(pinch.x - now.x, pinch.y - now.y);
      zoomAt(now.d / pinch.d, now.x - rect.left, now.y - rect.top);
      pinch = now;
      return;
    }
    if (drag) {
      let dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) <= drag.slop) return;
        drag.moved = true;
        if (!drag.still) canvas.classList.add("is-dragging");
        clearHover();
        if (drag.slop > 2) { drag.x = e.clientX; drag.y = e.clientY; dx = 0; dy = 0; }
      }
      if (drag.still) return;
      view.cx = drag.cx - dx / view.scale;
      view.cy = drag.cy + dy / view.scale;
      requestDraw();
      return;
    }
    if (e.pointerType === "mouse") hover(e);
  });
  function release(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && !drag.moved && e.type === "pointerup") {
      const again = lastTap && e.timeStamp - lastTap.t < 350 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24;
      lastTap = again ? null : { t: e.timeStamp, x: e.clientX, y: e.clientY };
      if (again) {
        const rect = canvas.getBoundingClientRect();
        zoomAt(2, e.clientX - rect.left, e.clientY - rect.top);
      } else hover(e);
    }
    if (pointers.size === 0) { drag = null; canvas.classList.remove("is-dragging"); }
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !drag && clearHover()) requestDraw(); });
  canvas.addEventListener("wheel", (e) => {
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
    if (!dy || (dy > 0 && !e.ctrlKey && view.scale <= fitScale * 1.0001)) return;
    if (!e.ctrlKey && performance.now() - lastScroll < 250) return; // the page is being scrolled past the plot
    const f = Math.min(2, Math.max(0.5, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015))));
    const next = Math.max(fitScale / 6, Math.min(fitScale * 80, view.scale * f));
    if (Math.abs(next - view.scale) <= view.scale * 1e-9) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    zoomAt(f, e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const stepPx = Math.min(W, H) * 0.12;
    const keys = {
      ArrowLeft: () => pan(-stepPx, 0), ArrowRight: () => pan(stepPx, 0), ArrowUp: () => pan(0, -stepPx), ArrowDown: () => pan(0, stepPx),
      "+": () => zoomAt(1.4, W / 2, H / 2), "=": () => zoomAt(1.4, W / 2, H / 2), "-": () => zoomAt(1 / 1.4, W / 2, H / 2),
      "0": resetView, Escape: () => { if (clearHover()) requestDraw(); },
    };
    if (keys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys[e.key](); }
  });
  window.addEventListener("scroll", () => { lastScroll = performance.now(); if (tip.style.display === "block" && clearHover()) requestDraw(); }, { passive: true });

  function legendItems() {
    const items = GROUPS.filter(([g]) => points.some((pt) => pt.group === g)).map(([g, color]) => ({ text: g === "Other" ? "Other modern" : g, color, kind: "" }));
    items.push({ text: "Ancient population", color: "#8a929d", kind: "diamond" }, { text: "Calculator source (average)", color: "#6b7380", kind: "anchor" });
    return items;
  }
  function legend() {
    let h = legendItems().map((it) => `<span><i class="${it.kind}" style="${it.kind === "anchor" ? "color" : "background"}:${it.color}"></i>${esc(it.text)}</span>`).join("");
    if (users.length) h += `<span><i class="you"></i>${users.length > 1 ? "Your samples, numbered" : "Your sample"}</span>`;
    $("legend").innerHTML = h;
  }

  // ---- finding a population
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const wordsOf = (s) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const searchable = points.map((pt) => ({ pt, words: wordsOf([pt.label, pt.country, pt.ancient ? pt.period : pt.group === "Other" ? "" : pt.group].join(" ")) }))
    .concat(anchors.map((a) => ({ pt: a, words: wordsOf(a.label) })));
  let findTimer = 0;
  function find() {
    const typed = $("findInput").value.trim(), query = typed.length > 1 ? wordsOf(typed) : [];
    hits = new Set(query.length ? searchable.filter(({ words }) => query.every((q) => words.some((w) => w.startsWith(q)))).map((x) => x.pt) : []);
    $("findBox").hidden = !query.length;
    $("findStatus").textContent = !query.length ? "" : hits.size ? `${hits.size} population${hits.size > 1 ? "s" : ""} found.` : "No population found.";
    $("findZoom").hidden = !hits.size;
    $("findZoom").textContent = hits.size > 1 ? "Zoom to them" : "Zoom to it";
    clearHover();
    requestDraw();
    clearTimeout(findTimer);
    if (hits.size) findTimer = setTimeout(() => {
      const seen = [...hits].some((pt) => { const s = toScreen(pt.p); return s.x > 20 && s.x < W - 20 && s.y > 20 && s.y < H - 20; });
      if (!seen) goTo(fit(homePoints().concat([...hits])));
    }, 400);
  }
  function zoomToFound() {
    if (!hits.size) return;
    clearTimeout(findTimer);
    const v = fit([...hits]);
    v.scale = Math.min(v.scale, fitScale * 6);
    goTo(v);
    showPlot();
  }
  // Close enough to read the names around your samples, far enough to keep about 80 other populations in the picture.
  function zoomToUsers() {
    if (!users.length) return;
    const v = fit(users);
    const reach = points.filter((pt) => !pt.ancient || showAncient)
      .map(({ p }) => Math.min((W / 2 - 50) / Math.max(Math.abs(p[dimX] - v.cx), 1e-9), (H / 2 - 50) / Math.max(Math.abs(p[dimY] - v.cy), 1e-9)))
      .sort((a, b) => b - a);
    const near = Math.max(fitScale * (W < 600 ? 2.6 : 1.8), Math.min(fitScale * (W < 600 ? 4 : 3), reach[79]));
    v.scale = Math.min(near, Math.max(fitScale, v.scale * 0.75));
    goTo(v);
    showPlot();
  }
  // Scrolls to the plot when most of it is outside the screen.
  function showPlot() {
    const r = wrap.getBoundingClientRect(), seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (seen < Math.min(r.height, window.innerHeight) * 0.85) wrap.scrollIntoView({ block: r.height < window.innerHeight * 0.85 ? "center" : "start" });
  }

  function setError(msg) {
    $("coordError").textContent = msg;
    $("coordError").hidden = !msg;
    if (msg) $("coordInput").setAttribute("aria-invalid", "true");
    else $("coordInput").removeAttribute("aria-invalid");
  }
  function summarize() {
    $("closest").hidden = $("zoomYou").hidden = !users.length;
    $("zoomYou").textContent = users.length > 1 ? "Zoom to your samples" : "Zoom to your sample";
    if (!users.length) { $("plotStatus").textContent = "No samples on the plot."; return; }
    const shown = points.filter((pt) => !pt.ancient || showAncient);
    const lists = users.map((u) => shown.map((pt) => ({ pt, d: Math.sqrt(pt.v.reduce((t, x, k) => t + (x - u.coords[k]) ** 2, 0)) }))
      .sort((a, b) => a.d - b.d).slice(0, 3));
    $("closestList").innerHTML = users.map((u, i) => `<li>${users.length > 1 ? `<b>${i + 1}</b>` : ""}<div><strong>${esc(u.display)}</strong>`
      + `<span>${lists[i].map(({ pt, d }) => `<span>${esc(pt.label)} <code>${d.toFixed(4)}</code></span>`).join(" ")}</span></div></li>`).join("");
    $("plotStatus").textContent = `${users.length} sample${users.length > 1 ? "s" : ""} on the plot. Closest populations to ${users[0].display}: ${lists[0].map((x) => x.pt.display).join(", ")}.`;
  }
  // Keeps the visitor's own lines for the other tools, without the averages added by the buttons.
  function rememberOwn() {
    const text = $("coordInput").value, own = text.split(/\r?\n/).filter((line) => !exampleLines.has(line.trim())).join("\n").trim();
    if (own ? X.parseCoordinates(own).samples.length : !text.trim()) X.remember(own);
  }
  function run() {
    plot();
    rememberOwn();
    if (users.length && $("coordError").hidden) showPlot();
  }
  function plot() {
    const text = $("coordInput").value;
    const parsed = X.parseCoordinates(text);
    users = parsed.samples.map((s, i) => {
      const display = s.name || (parsed.samples.length > 1 ? `Sample ${i + 1}` : "You");
      return { display, label: display, p: project(s.coords), coords: s.coords, user: true };
    });
    const errors = parsed.errors;
    if (!users.length) setError(text.trim() ? errors[0] || "Could not read 25 G25 coordinates. Paste lines with a name and 25 numbers." : "");
    else setError(errors.length ? `${errors[0]} ${errors.length > 1 ? `This and ${errors.length - 1} more line${errors.length > 2 ? "s" : ""} were skipped.` : "This line was skipped."}` : "");
    $("coordHint").textContent = users.length ? `${users.length} sample${users.length > 1 ? "s" : ""} on the plot.` : "One sample per line: a name and 25 comma-separated numbers. Every line becomes a point.";
    $("coordHint").classList.toggle("is-ok", users.length > 0);
    legend();
    summarize();
    if (sized) resetView();
  }

  const EXAMPLES = ["Albanian", "Greek", "Macedonian", "Bulgarian", "Serb", "Romanian", "Croat"];
  const exampleLines = new Set();
  function renderExamples() {
    const box = $("sampleButtons");
    EXAMPLES.forEach((name) => {
      const r = D.refs.find((x) => x[0] === name);
      if (!r) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = r[1];
      const line = r[1] + " (average)," + r[7].join(",");
      exampleLines.add(line);
      b.addEventListener("click", () => {
        const ta = $("coordInput");
        if (!ta.value.includes(line)) ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + line;
        field.refresh();
        plot();
        if ($("coordError").hidden) showPlot();
      });
      box.append(b);
    });
    $("samples").hidden = !box.children.length;
  }

  // The visible part of the plot, at least 2400 pixels wide, with a title, the legend and the address.
  function picture() {
    const live = ctx, wasHovered = hovered, C = colors();
    const font = `12px ${FONT}`, pad = 14, top = 40, row = 21;
    const items = legendItems().filter((it) => it.kind !== "diamond" || showAncient);
    if (users.length === 1) items.push({ text: users[0].label, color: YOU, kind: "you" });
    else users.slice(0, 40).forEach((u, i) => items.push({ text: u.label, color: YOU, kind: "you", number: i + 1 }));
    if (users.length > 40) items.push({ text: `and ${users.length - 40} more samples`, kind: "none" });
    let x = pad, y = top + H + 20;
    items.forEach((it) => {
      const w = Math.min(textWidth(font, it.text), W - 2 * pad - 20) + 20;
      if (x > pad && x + w > W - pad) { x = pad; y += row; }
      it.x = x; it.y = y; x += w + 14;
    });
    const height = y + 38, k = Math.min(Math.max(dpr, 2400 / W), Math.sqrt(16e6 / (W * height))); // phones refuse larger pictures
    const out = document.createElement("canvas");
    out.width = Math.round(W * k); out.height = Math.round(height * k);
    ctx = out.getContext("2d"); hovered = null;
    try {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.fillStyle = C.dark ? "#161a1f" : "#ffffff"; ctx.fillRect(0, 0, W, height);
      ctx.fillStyle = C.text; ctx.font = `700 16px ${FONT}`; ctx.fillText("PCA of Balkan populations", pad, 26);
      ctx.save();
      ctx.translate(0, top); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      paint(C);
      ctx.restore();
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      items.forEach((it) => {
        const cx = it.x + 7;
        ctx.fillStyle = ctx.strokeStyle = it.color || C.muted; ctx.lineWidth = 1.6;
        if (it.kind === "diamond") { diamond(cx, it.y, 5); ctx.fill(); }
        else if (it.kind === "anchor") { diamond(cx, it.y, 6); ctx.stroke(); }
        else if (it.kind !== "none") { ctx.beginPath(); ctx.arc(cx, it.y, it.number ? 8 : 5, 0, Math.PI * 2); ctx.fill(); }
        if (it.number) { ctx.font = `700 10px ${FONT}`; ctx.fillStyle = "#15181d"; ctx.textAlign = "center"; ctx.fillText(it.number, cx, it.y + 0.5); ctx.textAlign = "left"; }
        ctx.font = font; ctx.fillStyle = C.text; ctx.fillText(it.text, it.x + 20, it.y, W - 2 * pad - 20);
      });
      ctx.font = `600 12px ${FONT}`; ctx.fillStyle = C.muted; ctx.textAlign = "right"; ctx.fillText("xorpde.github.io", W - pad, height - 14);
    } finally { ctx = live; hovered = wasHovered; }
    return out;
  }
  function saveImage() {
    $("saveError").hidden = true;
    picture().toBlob((blob) => {
      if (!blob) { $("saveError").hidden = false; return; }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "balkan-pca-plot.png";
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }, "image/png");
  }

  function init() {
    renderExamples();
    showAncient = $("showAncient").checked;
    const nModern = points.filter((p) => !p.ancient).length, nAncient = points.length - nModern;
    $("plotSub").textContent = `${nModern} modern and ${nAncient} ancient populations, ${anchors.length} calculator sources`;
    $("aboutData").textContent = `The axes are computed from ${PCA.n} modern populations of the Balkan countries. All other populations, the ancient ones, the calculator sources and your own samples are placed on these axes.`;

    $("plotBtn").addEventListener("click", run);
    $("coordInput").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    $("coordInput").addEventListener("input", (e) => { setError(""); if (!e.target.value && users.length) plot(); });
    $("showAncient").addEventListener("change", (e) => { showAncient = e.target.checked; clearHover(); requestDraw(); summarize(); });
    $("findInput").addEventListener("input", find);
    $("findInput").addEventListener("keydown", (e) => { if (e.key === "Enter" && hits.size) { e.preventDefault(); e.target.blur(); zoomToFound(); } });
    $("findZoom").addEventListener("click", zoomToFound);
    $("zoomYou").addEventListener("click", zoomToUsers);
    $("resetView").addEventListener("click", resetView);
    $("zoomIn").addEventListener("click", () => zoomAt(1.4, W / 2, H / 2));
    $("zoomOut").addEventListener("click", () => zoomAt(1 / 1.4, W / 2, H / 2));
    document.querySelectorAll("[data-axes]").forEach((b) => b.addEventListener("click", () => {
      dimX = Number(b.dataset.axes);
      dimY = dimX + 1;
      document.querySelectorAll("[data-axes]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      resetView();
    }));
    $("saveBtn").addEventListener("click", saveImage);
    document.addEventListener("xorpde:theme", () => { palette = null; requestDraw(); });

    field = X.coordinateField($("coordInput"));
    plot();
    find();
    new ResizeObserver(resize).observe(canvas);
    resize();
    watchDensity();
  }
  init();
})();
