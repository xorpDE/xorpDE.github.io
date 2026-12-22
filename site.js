(function () {
  "use strict";
  var KEY = "xorpde-heatmap-theme";
  var root = document.documentElement;
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  var BAR = { light: "#f6f7f9", dark: "#0f1114" };

  function isDark() {
    var t = root.getAttribute("data-theme");
    return t ? t === "dark" : darkQuery.matches;
  }

  function sync() {
    var active = isDark() ? "dark" : "light";
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      var own = /dark/.test(m.media) ? BAR.dark : BAR.light;
      m.setAttribute("content", root.getAttribute("data-theme") ? BAR[active] : own);
    });
    document.dispatchEvent(new CustomEvent("xorpde:theme", { detail: { dark: active === "dark" } }));
  }

  function applySaved() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { sync(); return; } 
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
    else root.removeAttribute("data-theme");
    sync();
  }

  document.querySelector("[data-theme-toggle]").addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem(KEY, next); } catch (e) {   }
    sync();
  });
  darkQuery.addEventListener("change", function () { if (!root.getAttribute("data-theme")) sync(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) applySaved(); });
  window.addEventListener("storage", function (e) { if (e.key === KEY) applySaved(); });

  var NUMBER = /^[+-]?(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:e[+-]?\d+)?$/i;
  var NON_FINITE = /^[+-]?(?:inf(?:inity)?|nan)$/i;
  function toFloat(p) { return NUMBER.test(p) ? Number(p.replace(/_/g, "")) : NON_FINITE.test(p) ? NaN : null; }
  function clip(s) { return s.length > 24 ? s.slice(0, 23) + "..." : s; }

  function parseLine(raw, n) {
    var line = raw.replace(/[\ufeff\u200b]/g, "").replace(/\u2212/g, "-").trim();
    if (!line || line.charAt(0) === "#") return null;
    var parts;
    if (/[,;\t]/.test(line)) {
      if (/[;\t]/.test(line) && !/\d\.\d/.test(line)) line = line.replace(/(\d),(?=\d)/g, "$1.");
      parts = line.split(/[,;\t]/).map(function (p) { return p.trim().replace(/^["']+|["']+$/g, "").trim(); });
    } else {
      parts = line.split(/\s+/);
    }
    parts = parts.filter(Boolean);
    if (!parts.length) return null;
    var vals = parts.map(toFloat);
    var first = vals.findIndex(function (v) { return v !== null; });
    if (first < 0) return null; 
    if (vals.length - first > 25 && vals.slice(first).every(function (v) { return v !== null; })) first = vals.length - 25;
    var bad = vals.findIndex(function (v, i) { return i >= first && v === null; });
    if (bad >= 0) return { error: "Line " + n + ": '" + clip(parts[bad]) + "' is not a number. After the name, a G25 line contains only numbers." };
    var nums = vals.slice(first);
    if (nums.length !== 25) return { error: "Line " + n + " has " + nums.length + " number" + (nums.length === 1 ? "" : "s") + ", but a G25 line needs exactly 25 (Name,PC1,...,PC25)." };
    if (!nums.every(isFinite)) return { error: "Line " + n + ": the coordinates must be ordinary numbers." };
    return { name: parts.slice(0, first).join(" ").trim(), coords: nums };
  }

  function parseCoordinates(text) {
    var samples = [], errors = [];
    String(text || "").split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/).forEach(function (line, i) {
      var r = parseLine(line, i + 1);
      if (!r) return;
      if (r.error) errors.push(r.error);
      else samples.push(r);
    });
    return { samples: samples, errors: errors };
  }

  // Coordinates pasted in one tool are filled in on the others. They stay in this tab and are gone when it is closed.
  var COORDS = "xorpde-coordinates";
  function recall() { try { return sessionStorage.getItem(COORDS) || ""; } catch (e) { return ""; } }
  function remember(text) { try { if (text && text.length < 100000) sessionStorage.setItem(COORDS, text); else sessionStorage.removeItem(COORDS); } catch (e) { } }
  // Fills the field and adds a Clear button to its label row, shown while there is text.
  function coordinateField(field) {
    var clear = document.createElement("button");
    clear.type = "button"; clear.className = "clear-btn"; clear.textContent = "Clear";
    function show() { clear.hidden = !field.value; }
    clear.addEventListener("click", function () {
      field.value = ""; remember("");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    });
    field.addEventListener("input", show);
    if (!field.value) field.value = recall();
    var row = field.previousElementSibling, link = row && row.querySelector("a");
    if (link) row.insertBefore(clear, link);
    show();
    return { refresh: show, filled: Boolean(field.value) };
  }
  // Copies text and shows "Copied" on the button for a moment. Resolves to true or false.
  function copy(text, button) {
    function fallback() {
      var ta = document.createElement("textarea"), ok = false;
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.append(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e) { }
      ta.remove();
      return ok;
    }
    var done = navigator.clipboard ? navigator.clipboard.writeText(text).then(function () { return true; }, fallback) : Promise.resolve(fallback());
    return done.then(function (ok) {
      if (!button) return ok;
      var label = button.dataset.label || (button.dataset.label = button.textContent);
      clearTimeout(button.copyTimer);
      button.textContent = ok ? "Copied" : "Copy failed";
      button.copyTimer = setTimeout(function () { button.textContent = label; }, 1500);
      return ok;
    });
  }

  window.XORPDE = { isDark: isDark, parseCoordinates: parseCoordinates, recall: recall, remember: remember, coordinateField: coordinateField, copy: copy };
  sync();
  // On narrow screens the menu scrolls; start with the current page in view.
  var nav = document.querySelector(".site-nav"), here = nav && nav.querySelector('[aria-current="page"]');
  if (here) nav.scrollLeft = here.offsetLeft - nav.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;
})();
