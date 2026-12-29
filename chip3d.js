// Unpacks the wires of a layout. trace.html made wires.js from the layout pictures: every wire is a rectangle, stored as
// small steps from the one before it. Layers count from 1, the cells, up to the top metal.
window.Chip3D = (() => {
  const cache = {}, open = (t) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); let p = 0; const next = () => { let x = 0, k = 0, b; do { b = a[p++]; x |= (b & 127) << k; k += 7; } while (b & 128); return x; }; return { next, at: () => p, go: q => { p = q; }, end: a.length }; };
  const rects = (t) => { const r = open(t), out = []; let p = 0; const cols = []; for (let c = 0; c < 4; c++) { r.go(p); const n = r.next(), from = r.at(), v = []; while (r.at() < from + n) v.push(r.next()); p = from + n; cols.push(v); }
    let x = 0, y = 0; for (let i = 0; i < cols[0].length; i++) { if (cols[0][i]) { y += cols[0][i]; x = 0; } x += cols[1][i]; out.push(x, y, cols[2][i], cols[3][i]); } return out; };
  const points = (t) => { const r = open(t), out = []; let q = 0; while (r.at() < r.end) out.push(q += r.next()); return out; };
  const load = async (key) => cache[key] || (cache[key] = { w: WIRES[key].w, h: WIRES[key].h, layers: Object.fromEntries(Object.entries(WIRES[key].l).map(([n, t]) => [n, { list: rects(t) }])), vias: Object.fromEntries(Object.entries(WIRES[key].v || {}).map(([n, t]) => [n, points(t)])) });
  return { load };
})();
