// Shared by the two calculators: the note about pasted lines and the picture of a result.
(function () {
  "use strict";
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const paint = (color) => color.replace(/^var\((--[\w-]+)\)$/, (_, name) => css(name));

  // Tells visitors what was left out when they pasted more than one line.
  function inputNote({ samples, errors }) {
    const notes = [];
    if (samples.length > 1) notes.push(`You pasted ${samples.length} samples. Only the first one was used.`);
    if (errors.length) notes.push(errors.length > 1 ? `${errors.length} lines could not be read and were skipped.` : "One line could not be read and was skipped.");
    return notes.join(" ");
  }

  // result: { title, sub, rows: [{ name, value, share, color, dark, part }], fit, listTitle, list: [[name, value]] }
  function draw(result) {
    const W = 1200, PAD = 64, R = W - PAD, S = 2;
    const rows = result.rows, list = result.list || [];
    const rowHeight = (r) => (r.part ? 54 : 82);
    const listTop = 288 + rows.reduce((sum, r) => sum + rowHeight(r), 0) + 16;
    const footTop = listTop + (list.length ? 88 + list.length * 46 : 0);
    const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
    canvas.width = W * S; canvas.height = (footTop + 92) * S;
    g.scale(S, S);
    const family = getComputedStyle(document.body).fontFamily;
    const text = (value, x, y, size, weight, color, align = "left", max = Infinity) => {
      g.font = `${weight} ${size}px ${family}`; g.fillStyle = color; g.textAlign = align;
      let s = String(value);
      if (g.measureText(s).width > max) {
        while (s && g.measureText(s + "\u2026").width > max) s = s.slice(0, -1);
        s += "\u2026";
      }
      g.fillText(s, x, y);
    };
    const line = (y) => { g.fillStyle = css("--rule"); g.fillRect(PAD, y, R - PAD, 2); };
    const ink = css("--text"), muted = css("--muted");
    g.textBaseline = "middle";
    g.fillStyle = css("--surface"); g.fillRect(0, 0, W, canvas.height);
    text(result.title, PAD, 78, 50, 700, ink, "left", R - PAD);
    text(result.sub, PAD, 130, 26, 400, muted, "left", R - PAD);

    const main = rows.filter((r) => !r.part && r.share > 0), total = main.reduce((sum, r) => sum + r.share, 0) || 1;
    g.save();
    g.beginPath(); g.roundRect(PAD, 172, R - PAD, 84, 16); g.clip();
    let x = PAD;
    main.forEach((r, i) => {
      const w = (R - PAD) * r.share / total;
      g.fillStyle = paint(r.color); g.fillRect(x, 172, Math.max(1, w - (i < main.length - 1 ? 3 : 0)), 84);
      if (w > 84) text(r.value, x + w / 2, 215, 25, 700, r.dark ? "#15181d" : "#ffffff", "center");
      x += w;
    });
    g.restore();

    let y = 288;
    rows.forEach((r) => {
      const left = r.part ? PAD + 32 : PAD, thick = r.part ? 7 : 12;
      const nameY = y + (r.part ? 14 : 24), trackY = y + (r.part ? 32 : 50);
      text(r.name, left, nameY, r.part ? 24 : 30, r.part ? 400 : 600, r.part ? muted : ink);
      text(r.value, R, nameY, r.part ? 25 : 34, r.part ? 600 : 700, r.part ? muted : ink, "right");
      g.fillStyle = css("--surface-2"); g.beginPath(); g.roundRect(left, trackY, R - left, thick, thick / 2); g.fill();
      if (r.share > 0) { g.fillStyle = paint(r.color); g.beginPath(); g.roundRect(left, trackY, Math.max(thick, (R - left) * r.share), thick, thick / 2); g.fill(); }
      y += rowHeight(r);
    });
    if (list.length) {
      line(listTop);
      text(result.listTitle, PAD, listTop + 46, 28, 700, ink);
      list.forEach(([name, value], i) => {
        const at = listTop + 96 + i * 46;
        text(`${i + 1}. ${name}`, PAD, at, 26, 400, ink, "left", R - PAD - 160);
        text(value, R, at, 26, 600, muted, "right");
      });
    }
    line(footTop);
    text(result.fit, PAD, footTop + 48, 24, 400, muted);
    text("xorpde.github.io", R, footTop + 48, 24, 600, muted, "right");
    return canvas;
  }

  // Resolves to true when the picture was handed to the browser as a download.
  async function saveImage(result) {
    let blob = null;
    try { blob = await new Promise((done) => draw(result).toBlob(done)); } catch (e) { blob = null; }
    if (!blob) return false;
    const a = document.createElement("a"), name = result.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60);
    a.href = URL.createObjectURL(blob);
    a.download = `${result.file}${name ? "-" + name : ""}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  }

  window.XORPDE_RESULT = { inputNote, draw, saveImage };
})();