// Turns a traced layout into solid metal. Each colour index in the picture is one layer, and an upper wire hides the ones below it,
// so a wire that stops under a higher layer and goes on behind it is joined up again before it becomes a box.
window.Chip3D = (() => {
  const cache = {};
  const rects = (id, w, h, n) => {
    let m = new Uint8Array(w * h), runs = [0, 0];
    for (let i = 0; i < m.length; i++) m[i] = id[i] === n ? 1 : 0;
    for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x; if (m[i]) { runs[0] += m[i - 1]; runs[1] += m[i - w]; } }
    const join = (count, len, at) => { for (let a = 0; a < count; a++) { let last = -1, clear = false; for (let b = 0; b < len; b++) { const i = at(a, b); if (m[i]) { if (last >= 0 && clear && b - last > 1 && b - last < 46) for (let q = last + 1; q < b; q++) m[at(a, q)] = 2; last = b; clear = true; } else if (id[i] < n) clear = false; } } };
    if (n > 1) { if (runs[0] >= runs[1]) join(h, w, (a, b) => a * w + b); else join(w, h, (a, b) => b * w + a); }
    if (n > 4) { // the wide power rings are drawn as a hatch: close it, then keep only what is wide
      const box = (src, r, need) => { const s = new Int32Array((w + 1) * (h + 1)), out = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s[(y + 1) * (w + 1) + x + 1] = (src[y * w + x] ? 1 : 0) + s[y * (w + 1) + x + 1] + s[(y + 1) * (w + 1) + x] - s[y * (w + 1) + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.max(0, x - r), b = Math.min(w, x + r + 1), c = Math.max(0, y - r), d = Math.min(h, y + r + 1), v = s[d * (w + 1) + b] - s[c * (w + 1) + b] - s[d * (w + 1) + a] + s[c * (w + 1) + a]; out[y * w + x] = need(v, (b - a) * (d - c)) ? 1 : 0; } return out; };
      const hatch = m.slice(); for (let y = 0; y < h; y++) for (let x = 0, a = 0; x <= w; x++) if (x === w || !m[y * w + x]) { if (x - a > 4) hatch.fill(0, y * w + a, y * w + x); a = x + 1; } // straight wires are not hatch
      for (let x = 0; x < w; x++) for (let y = 0, a = 0; y <= h; y++) if (y === h || !m[y * w + x]) { if (y - a > 4) for (let q = a; q < y; q++) hatch[q * w + x] = 0; a = y + 1; }
      const some = v => v > 0, all = (v, a) => v === a, wide = box(box(box(box(hatch, 2, some), 2, all), 3, all), 3, some);
      for (let i = 0; i < m.length; i++) if (wide[i]) m[i] = 1;
    }
    const mask = m.slice(), out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      let x1 = x, y1 = y + 1, yv = y, xv = x + 1; const row = (r, a, b) => { for (let q = a; q < b; q++) if (!m[r * w + q]) return false; return true; }, col = (c, a, b) => { for (let q = a; q < b; q++) if (!m[q * w + c]) return false; return true; };
      while (x1 < w && m[y * w + x1]) x1++; while (y1 < h && row(y1, x, x1)) y1++; while (yv < h && m[yv * w + x]) yv++; while (xv < w && col(xv, y, yv)) xv++;
      if ((yv - y) * (xv - x) > (y1 - y) * (x1 - x)) { x1 = xv; y1 = yv; }
      for (let r = y; r < y1; r++) m.fill(0, r * w + x, r * w + x1);
      out.push(x, y, x1 - x, y1 - y);
    }
    return { mask, list: out };
  };
  const load = (key) => cache[key] || (cache[key] = new Promise(ok => {
    const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), w = c.width = im.width, h = c.height = im.height; x.drawImage(im, 0, 0);
      const px = x.getImageData(0, 0, w, h).data, id = new Uint8Array(w * h), has = new Set(), layers = {}; for (let i = 0; i < id.length; i++) if (id[i] = Math.round(px[i * 4] / 30)) has.add(id[i]);
      [...has].sort().forEach(n => layers[n] = rects(id, w, h, n)); ok({ w, h, id, layers });
    }; im.src = CHIPS[key].src;
  }));
  return { load };
})();
