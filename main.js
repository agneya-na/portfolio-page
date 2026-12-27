{
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

/* ---------- dithered bands between black and white ---------- */
const BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
const bands = () => document.querySelectorAll('.fade').forEach(c => {
  const px = 3, w = c.width = Math.ceil(c.clientWidth / px), h = c.height = 32, x = c.getContext('2d');
  x.fillStyle = c.dataset.from; x.fillRect(0, 0, w, h); x.fillStyle = c.dataset.to;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((j + .5) / h * 64 > BAYER[(j % 8) * 8 + i % 8]) x.fillRect(i, j, 1, 1);
});
bands(); addEventListener('resize', bands);

const HUE = { blue:'#4b8bff', red:'#ff4d5e', green:'#1fd18b', yellow:'#ffd23f', violet:'#a77bff', orange:'#ff8a3d', white:'#ffffff', cell:'#c4cbe0' };
const pressed = (box, on) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', on(b)));

/* ---------- menu follows the page ---------- */
{ const links = [...document.querySelectorAll('nav a')], hues = ['green','yellow','blue','red','violet','green','yellow']; links.forEach((a, i) => a.style.setProperty('--c', HUE[hues[i]]));
  const secs = links.map(a => $(a.getAttribute('href'))); let at = -1;
  const mark = () => { let i = -1; secs.forEach((q, k) => { if (q.getBoundingClientRect().top < innerHeight * .45) i = k; }); if (i === at) return; at = i; links.forEach((a, k) => a.setAttribute('aria-current', k === i)); const n = $('nav'); if (i >= 0 && n.scrollWidth > n.clientWidth) n.scrollTo({ left: links[i].offsetLeft - 40, behavior: 'smooth' }); };
  addEventListener('scroll', mark, { passive: true }); mark(); }

/* ---------- lists ---------- */
const CIRCUITS = [
  ['Fourth-order low-pass filter', 'Bulk-driven CMOS in 180 nm, running from a 0.3 V supply. Checked across process, voltage and temperature.', ['2.4 nW','power'], ['100 Hz','cutoff'], ['51.6 dB','dynamic range']],
  ['4-bit ALU', 'Ten operations in 45 nm, taken from Verilog to GDSII at NSUT with no design-rule violations.', ['11.7 µW','power after layout'], ['200 MHz','clock'], ['154','cells']],
  ['Tunable band-pass filter', 'DTMOS MOSFET-C filter in 180 nm at 1.5 V. Passed a 200-run Monte Carlo, DRC and LVS.', ['16 µW','power'], ['31–100 MHz','tuning range'], ['4.57%','worst distortion']],
  ['16-bit ALU', 'Fourteen operations in 45 nm, with a multiplier built from smaller Vedic multipliers. Equivalence and design-rule checks pass.', ['184.8 µW','power at synthesis'], ['14','operations'], ['1,564','cells']],
  ['Reconfigurable 16-bit Vedic multiplier', 'Four multiplier structures in one 45 nm block. Two bits pick which one runs, and the others stay quiet. Provisionally accepted at NICEDT 2027.', ['309 µW','power after layout'], ['2.50 ns','critical path'], ['3,074','cells']]
];
const DOTS = [[2.4e-9,'blue','Low-pass filter'],[11.7e-6,'green','4-bit ALU'],[16e-6,'orange','Band-pass filter'],[184.8e-6,'red','16-bit ALU'],[309e-6,'violet','Vedic multiplier']];
$('#circList').innerHTML = CIRCUITS.map(([t, d, ...f], i) => `<article class="circ" data-i="${i}" style="--c:${HUE[DOTS[i][1]]}"><div><h3>${t}</h3><p>${d}</p></div><dl>${f.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl></article>`).join('');
// Power on a log scale, 1 nW to 1 mW
$('#scale').innerHTML = '<div class="ax"></div>' + ['1 nW','10 nW','100 nW','1 µW','10 µW','100 µW','1 mW'].map((n, i) => `<div class="tick" style="left:${i / 6 * 100}%">${i % 3 ? '' : `<span style="transform:translateX(${-i / 6 * 100}%)">${n}</span>`}</div>`).join('') + DOTS.map(([p, c, n], i) => `<section class="pt ${i === 2 || i === 4 ? 'lo' : ''}" data-i="${i}" style="left:${(Math.log10(p) + 9) / 6 * 100}%;--c:${HUE[c]}"><i></i><b>${CIRCUITS[i][2][0]}<em>${n}</em></b></section>`).join('');
{ const lit = (i) => document.querySelectorAll('#scale .pt,.circ').forEach(q => q.classList.toggle('on', q.dataset.i === i)); document.querySelectorAll('#scale,#circList').forEach(b => { b.addEventListener('pointerover', e => { const q = e.target.closest('[data-i]'); lit(q ? q.dataset.i : null); }); b.addEventListener('pointerleave', () => lit(null)); }); }
const MORE = [
  ['PixelRevive','Cleans up noisy semiconductor images and doubles their resolution. Built for a KLA hackathon.'],
  ['memristor','A memristor symbol and test circuit for LTspice, built around the Biolek model.'],
  ['Assembly-codes','Short Intel 8085 programs, each with a worked walkthrough.']
];
$('#more').innerHTML = MORE.map(([n, d]) => `<li><a href="https://github.com/agneya-na/${n}"><b>${n[0].toUpperCase() + n.slice(1).replace('-', ' ')}</b>${d}</a></li>`).join('');

/* ---------- equivalence toy ---------- */
{
  const bad = new Set(), sig = { a: 1, b: 0 }, GATES = [['g1',85,95,'a','b'],['g2',190,45,'a','g1'],['g3',190,145,'g1','b'],['g4',300,95,'g2','g3']];
  const nand = 'M0-22H20A22 22 0 0 1 20 22H0Z', nor = 'M-4-22Q10 0-4 22Q28 22 44 0Q28-22-4-22Z';
  const calc = (a, b) => { const v = { a, b }; for (const [id,,, p, q] of GATES) v[id] = bad.has(id) ? +!(v[p] || v[q]) : +!(v[p] && v[q]); return v; };
  const wire = (d, on) => `<path d="${d}" fill="none" stroke="${on ? '#00a86b' : '#000'}" stroke-width="${on ? 4 : 1.5}"/>`;
  const pin = (x, y, n) => `<g class="pin" data-p="${n}" tabindex="0" role="button" aria-label="Input ${n} is ${sig[n]}. Flip it."><circle cx="${x}" cy="${y}" r="13" fill="${sig[n] ? '#1fd18b' : '#fff'}" stroke="#000" stroke-width="1.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15">${n}</text></g>`;
  const lamp = (x, y, on) => `<circle cx="${x}" cy="${y}" r="13" fill="${on ? '#1fd18b' : '#fff'}" stroke="#000" stroke-width="1.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15">y</text>`;
  const lec = () => {
    const v = calc(sig.a, sig.b), y = sig.a ^ sig.b;
    $('#spec').innerHTML = wire('M18 81H50', sig.a) + wire('M18 109H50', sig.b) + wire('M92 95H126', y) + `<g transform="translate(48 95)"><path d="M-10-22Q4 0-10 22" fill="none" stroke="#000" stroke-width="1.5"/><path d="${nor}" fill="#fff" stroke="#000" stroke-width="1.5"/></g>` + pin(6, 78, 'a') + pin(6, 112, 'b') + lamp(137, 95, y) + '<text x="68" y="145" text-anchor="middle" font-size="15">XOR</text>';
    $('#impl').innerHTML = wire('M22 35H190M50 35V84H85', v.a) + wire('M22 155H190M50 155V106H85', v.b) + wire('M134 95H160M160 55V135M160 55H190M160 135H190', v.g1) + wire('M239 45H270V84H300', v.g2) + wire('M239 145H270V106H300', v.g3) + wire('M349 95H378', v.g4)
      + [[50,35,'a'],[50,155,'b'],[160,95,'g1']].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${v[n] ? '#00a86b' : '#000'}"/>`).join('') + pin(10, 35, 'a') + pin(10, 155, 'b') + lamp(389, 95, v.g4)
      + GATES.map(([id, x, y]) => { const n = bad.has(id); return `<g class="g" tabindex="0" role="button" aria-pressed="${n}" data-g="${id}" aria-label="Gate ${id.slice(1)}, now ${n ? 'NOR' : 'NAND'}. Swap it." transform="translate(${x} ${y})"><rect x="-8" y="-30" width="68" height="60" fill="transparent"/><path class="body" d="${n ? nor : nand}" fill="${n ? '#ff4d5e' : '#fff'}" stroke="#000" stroke-width="1.5"/><circle cx="46" cy="0" r="4" fill="#fff" stroke="#000" stroke-width="1.5"/><text x="${n ? 18 : 20}" y="5" text-anchor="middle" font-size="12">${n ? 'NOR' : 'NAND'}</text></g>`; }).join('');
    const rows = [[0,0],[0,1],[1,0],[1,1]].map(([a, b]) => [a, b, a ^ b, calc(a, b).g4]), miss = rows.filter(r => r[2] !== r[3]);
    $('#truth').innerHTML = rows.map(r => `<tr data-r="${r[0]}${r[1]}" class="${r[2] !== r[3] ? 'bad ' : ''}${r[0] === sig.a && r[1] === sig.b ? 'sel' : ''}">${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('');
    $('#verdict').textContent = miss.length ? `Not equivalent. Try a = ${miss[0][0]}, b = ${miss[0][1]}.` : bad.size ? 'Still equivalent, even with that change' : 'Equivalent for every input';
    $('#verdict').parentNode.classList.toggle('no', miss.length > 0);
    $('#fix').style.visibility = bad.size ? '' : 'hidden';
  };
  const act = (e) => { const g = e.target.closest('[data-g]'), p = e.target.closest('[data-p]'); if (g) { const id = g.dataset.g; bad.has(id) ? bad.delete(id) : bad.add(id); lec(); return `[data-g=${id}]`; } if (p) { sig[p.dataset.p] ^= 1; lec(); return `[data-p=${p.dataset.p}]`; } };
  document.querySelectorAll('#impl,#spec').forEach(s => { s.addEventListener('click', act); s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const q = act(e); q && s.querySelector(q).focus(); } }); });
  $('#truth').onclick = e => { const r = e.target.closest('tr'); if (r) { sig.a = +r.dataset.r[0]; sig.b = +r.dataset.r[1]; lec(); } };
  $('#fix').onclick = () => { bad.clear(); lec(); };
  lec();
}

/* ---------- 16-bit ALU ---------- */
{
// The 14 operations, bit for bit as in alu_16bit.v
const ALU = (op, A, B) => {
  const M = 0xFFFF, s = B & 15, top = v => v >> 15 & 1, sx = v => v << 16 >> 16; let r = 0, c = 0, v = 0;
  const add = (x, y, k) => { const t = x + y + k; return [t & M, t >> 16 & 1]; };
  if (op === 0) { [r, c] = add(A, B, 0); v = +(top(A) === top(B) && top(r) !== top(A)); }
  else if (op === 1) { const [q, k] = add(A, ~B & M, 1); r = q; c = 1 - k; v = +(top(A) !== top(B) && top(r) !== top(A)); }
  else if (op === 2) r = A * B;
  else if (op === 3) r = A & B; else if (op === 4) r = A | B; else if (op === 5) r = ~A & M;
  else if (op === 6) r = A ^ B; else if (op === 7) r = ~(A ^ B) & M;
  else if (op === 8 || op === 10) { r = A << s & M; c = s ? A >> 16 - s & 1 : 0; v = op === 10 && s ? +(top(A) !== top(r)) : 0; }
  else if (op === 9) { r = A >> s; c = s ? A >> s - 1 & 1 : 0; }
  else if (op === 11) { r = ((sx(A) >> s) & M) + (top(A) ? 0xFFFF0000 : 0); c = s ? A >> s - 1 & 1 : 0; }
  else if (op === 12) { [r, c] = add(A, 1, 0); v = +(!top(A) && top(r)); }
  else if (op === 13) { const [q, k] = add(A, M, 0); r = q; c = 1 - k; v = +(top(A) && !top(r)); }
  const mul = op === 2;
  return { r, c, v, z: +(mul ? r === 0 : (r & M) === 0), n: mul ? (r >= 0x80000000 ? 1 : 0) : r >> 15 & 1 };
};

  const OPS = [['ADD','Adds A and B.'],['SUB','Takes B away from A.'],['MUL','Multiplies A and B into a 32-bit answer.'],['AND','Keeps the bits that are 1 in both.'],['OR','Keeps the bits that are 1 in either.'],['NOT','Flips every bit of A.'],['XOR','Marks the bits where A and B differ.'],['XNOR','Marks the bits where A and B agree.'],['LSL','Shifts A left by the lowest four bits of B.'],['LSR','Shifts A right by the lowest four bits of B.'],['ASL','Shifts A left and watches for a sign change.'],['ASR','Shifts A right and keeps the sign.'],['INC','Adds one to A.'],['DEC','Takes one away from A.']];
  let A = 0b0000001100111001, B = 0b0000000000101010, op = 2;
  const hex = (v, n) => v.toString(16).toUpperCase().padStart(n, '0');
  const bits = (v, tag, w) => Array.from({ length: 16 }, (_, i) => { const n = 15 - i, on = v >> n & 1; return tag ? `<button data-b="${n}" class="${on ? 'on' : ''}" aria-pressed="${!!on}" aria-label="${w} bit ${n}">${on}</button>` : `<i class="${on ? 'on' : ''}">${on}</i>`; }).join('');
  const draw = () => {
    const q = ALU(op, A, B);
    $('#bitsA').innerHTML = bits(A, 1, 'A'); $('#bitsB').innerHTML = bits(B, 1, 'B');
    $('#bitsH').innerHTML = bits(Math.floor(q.r / 65536) & 0xFFFF); $('#bitsL').innerHTML = bits(q.r % 65536);
    $('#valA').textContent = A.toLocaleString('en-US'); $('#valB').textContent = B.toLocaleString('en-US'); $('#valR').innerHTML = `${q.r.toLocaleString('en-US')}<br>0x${hex(q.r, 8)}`;
    $('#flags').innerHTML = [['Carry', q.c], ['Zero', q.z], ['Overflow', q.v], ['Sign', q.n]].map(([n, v]) => `<span class="${v ? 'on' : ''}"><i></i>${n} ${v}</span>`).join('');
    $('#opText').textContent = OPS[op][1]; pressed($('#ops'), b => +b.dataset.o === op);
  };
  $('#ops').innerHTML = OPS.map(([n], i) => `<button data-o="${i}">${n}</button>`).join('');
  $('#ops').onclick = e => { const b = e.target.closest('button'); if (b) { op = +b.dataset.o; draw(); } };
  const tog = (id, f) => $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; f(1 << +b.dataset.b); draw(); $(`${id} [data-b="${b.dataset.b}"]`).focus({ preventScroll: true }); };
  tog('#bitsA', m => A ^= m); tog('#bitsB', m => B ^= m); draw();
}

const night = { on: false, tell: null };
/* ---------- lamp hours, with the equations from the Rev 30 firmware ---------- */
{
  const LAT = 28.61, LON = 77.04, TZ = 330, BIAS = [10,5,0,0,0,0,5,5,0,0,10,10], rad = Math.PI / 180;
  const event = (doy, eve) => {
    const g = 2 * Math.PI / 365 * (doy - 1 + (eve ? .25 : -.25)), { cos, sin } = Math;
    const eq = 229.18 * (.000075 + .001868 * cos(g) - .032077 * sin(g) - .014615 * cos(2 * g) - .040849 * sin(2 * g));
    const dec = .006918 - .399912 * cos(g) + .070257 * sin(g) - .006758 * cos(2 * g) + .000907 * sin(2 * g) - .002697 * cos(3 * g) + .00148 * sin(3 * g);
    const c = (cos(96 * rad) - sin(LAT * rad) * sin(dec)) / (cos(LAT * rad) * cos(dec)), noon = 720 - 4 * LON - eq + TZ, half = 4 * Math.acos(c) / rad;
    return Math.round(eve ? noon + half : noon - half);
  };
  const day = (n) => { const d = new Date(2026, 0, n), b = BIAS[d.getMonth()]; return { d, off: event(n, false) + b, on: event(n, true) - b }; };
  const ALL = Array.from({ length: 365 }, (_, i) => day(i + 1));
  const clock = (m) => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
  const now = new Date(); let sel = Math.min(365, Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(now.getFullYear(), 0, 1)) / 864e5) + 1);
  const svg = $('#sunMap'); let tm = Math.floor((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
  const draw = () => {
    const W = svg.clientWidth, H = 210, L = 50, T = 6, B = 24, h = H - T - B, x = n => L + (n - 1) / 364 * (W - L - 2), y = m => T + ((m + 720) % 1440) / 1440 * h; const q = ALL[sel - 1];
    night.on = tm >= q.on || tm < q.off; $('#sunText').textContent = `${q.d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${clock(tm)}, New Delhi: the lamp is ${night.on ? 'on' : 'off'}. Today it turns on at ${clock(q.on)} and off at ${clock(q.off)}.`.replace('Today it', 'That day it');
    $('#sunDay').value = sel; $('#sunTime').value = tm; night.tell && night.tell(); if (W < 80) return;
    const up = ALL.map((q, i) => `${x(i + 1).toFixed(1)} ${y(q.on).toFixed(1)}`).join('L'), dn = ALL.map((q, i) => `${x(i + 1).toFixed(1)} ${y(q.off).toFixed(1)}`).reverse().join('L');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#ff8a3d"/><rect width="2" height="2" fill="#000"/></pattern></defs><path d="M${up}L${dn}Z" fill="url(#dots)"/>`
      + [[1080,'6 pm'],[0,'12 am'],[360,'6 am']].map(([m, t]) => `<path d="M${L} ${y(m)}H${W}" stroke="#fff" stroke-dasharray="1 7"/><text x="0" y="${y(m) + 5}">${t}</text>`).join('')
      + ['Jan','Apr','Jul','Oct'].map((n, i) => `<text x="${x([1, 91, 182, 274][i])}" y="${H - 4}">${n}</text>`).join('')
      + `<path d="M${x(sel)} ${T}V${T + h}M${L} ${y(tm)}H${W}" stroke="#fff"/><circle cx="${x(sel)}" cy="${y(tm)}" r="8" fill="${night.on ? '#ffd23f' : '#fff'}" stroke="#000" stroke-width="2"/>`;
  };
  const at = e => { const b = svg.getBoundingClientRect(); sel = Math.max(1, Math.min(365, Math.round((e.clientX - b.left - 50) / (b.width - 52) * 364) + 1)); const f = Math.max(0, Math.min(.999, (e.clientY - b.top - 6) / 180)); tm = (Math.round(f * 288) * 5 + 720) % 1440; draw(); };
  svg.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') at(e); }); svg.addEventListener('pointerdown', at);
  $('#sunDay').oninput = e => { sel = +e.target.value; draw(); }; $('#sunTime').oninput = e => { tm = +e.target.value; draw(); };
  const sunRO = new ResizeObserver(draw); sunRO.observe(svg); draw();
}

$('#copy').onclick = async () => { const b = $('#copy'); try { await navigator.clipboard.writeText($('#mail').textContent); b.textContent = 'Email address copied'; } catch { getSelection().selectAllChildren($('#mail')); b.textContent = 'Selected. Press copy.'; } setTimeout(() => b.textContent = 'Copy email address', 2500); };

/* ---------- chip layouts ---------- */
const CUSTOM = [['nwell','N-well',3,HUE.violet],['active','Active',5,HUE.green],['poly','Poly',1,HUE.red],['m1','Metal 1',2,HUE.blue],['m2','Metal 2',6,HUE.yellow]];
const METALS = [[1,'Cells',HUE.cell],[2,'Metal 1',HUE.blue],[3,'Metal 2',HUE.red],[4,'Metal 3',HUE.green],[5,'Metal 4',HUE.yellow],[6,'Metal 5',HUE.violet],[7,'Metal 6',HUE.orange]];
const CHIP = {
  alu16: ['16-bit ALU', 'My 16-bit ALU after place and route in 45 nm CMOS, wired with six layers of metal.'],
  ota: ['OTA and DVCCTA', 'Two current-mode amplifier blocks side by side, a full-custom layout in 180 nm CMOS. 65.79 by 49.04 µm.'],
  chaos: ['Chaotic oscillator', 'An oscillator that never settles into a repeating pattern. Full-custom layout, 180 nm CMOS.'],
  bpf1: ['Band-pass filter 1', 'A filter built from dynamic-threshold transistors, which switch on at low voltage. 180 nm CMOS.'],
  bpf2: ['Band-pass filter 2', 'A second version of the dynamic-threshold filter. 180 nm CMOS.']
};
const hidden = new Set();
const customModel = (key) => {
  const L = LAYOUTS[key], S = 10 / Math.max(L.w, L.h), turn = L.h > L.w, group = new THREE.Group(), T = .1, used = [];
  const pt = (x, y) => { const u = (x - L.w / 2) * S, v = (L.h / 2 - y) * S; return turn ? new THREE.Vector2(-v, u) : new THREE.Vector2(u, v); };
  const ring = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(pt(a[i], a[i + 1])); return o; };
  CUSTOM.forEach(([id,, k, c]) => {
    const polys = L.layers[id]; if (!polys.length) return;
    const g = Viewer.solid(polys.map(([o, ...h]) => { const s = new THREE.Shape(ring(o)); s.holes = h.map(q => new THREE.Path(ring(q))); return new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }); }), Viewer.fill({ k, fg: c, bg: '#000' }), c, 20);
    g.userData.id = id; group.add(g); used.push(g);
  });
  const gap = (s) => T * 1.02 + s * 1.25;
  return { group, x: (turn ? L.h : L.w) * S / 2, y: (turn ? L.w : L.h) * S / 2, height: s => gap(s) * (used.length - 1) + T, spread: s => used.forEach((g, i) => { g.position.z = i * gap(s); g.visible = !hidden.has(g.userData.id); }) };
};
// A screenshot becomes one see-through sheet per metal layer
const cache = {};
const sheets = (key) => cache[key] || (cache[key] = new Promise(ok => {
  const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), w = c.width = im.width, h = c.height = im.height; x.drawImage(im, 0, 0);
    const px = x.getImageData(0, 0, w, h).data, out = {};
    for (let i = 0; i < w * h; i++) { const n = Math.round(px[i * 4] / 30); if (n) { (out[n] || (out[n] = new Uint8Array(w * h * 4))); const j = ((h - 1 - (i / w | 0)) * w + i % w) * 4; out[n][j] = out[n][j + 1] = out[n][j + 2] = out[n][j + 3] = 255; } }
    ok({ w, h, out });
  }; im.src = CHIPS[key].src;
}));
const sheetModel = async (key, { step = .62, hide = null } = {}) => {
  const { w, h, out } = await sheets(key), S = 10 / Math.max(w, h), group = new THREE.Group(), used = [];
  METALS.forEach(([n,, c]) => {
    if (!out[n]) return;
    const t = new THREE.DataTexture(out[n], w, h, THREE.RGBAFormat); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w * S, h * S);
    [[Viewer.dark(c, .4), 0], [new THREE.Color(c), .05]].forEach(([col, z], i) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { map: { value: t }, col: { value: new THREE.Color(col) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D map; uniform vec3 col; varying vec2 u; void main(){ float a=min(1.,texture2D(map,u).a*2.6); if(a<.02) discard; gl_FragColor=vec4(col,a); }' })); m.position.z = z; m.renderOrder = n * 2 + i; g.add(m); });
    g.userData.id = 'x' + n; group.add(g); used.push(g);
  });
  return { group, x: w * S / 2, y: h * S / 2, height: s => .05 + s * step * (used.length - 1), spread: (s, rise = 1) => used.forEach((g, i) => { // rise 0 to 1 drops the layers in, bottom first
      const p = Math.max(0, Math.min(1, rise * (used.length + .6) - i)); g.position.z = i * s * step + (1 - p) ** 2 * 5; g.visible = p > 0 && !(hide && hide.has(g.userData.id)); }) };
};

/* ---------- boards ---------- */
const C = { board:'#e0bd3a', copper:'#e07a3c', solder:'#cfd6e4', black:'#2b2d36', cream:'#f3e6c4', red:'#ff4d5e', dull:'#a8323f', blue:'#4b8bff', navy:'#3a4fc4', green:'#1fd18b', tan:'#e8c58f', orange:'#ff8a3d', steel:'#d6dbe6', white:'#ffffff' };
const NAMES = [[/^CP_/, 'electrolytic capacitor'], [/^C_/, 'ceramic capacitor'], [/^R_/, 'resistor'], [/^D_/, 'diode'], [/^Crystal/, 'crystal'], [/^Battery/, 'backup battery'], [/^Relay/, 'relay'], [/^Terminal/, 'screw terminal'], [/^TO-92/, 'transistor'], [/^TO-220/, '5 V regulator'], [/^Arduino/, 'microcontroller board'], [/^DIP/, 'real-time clock']];
const BOARD = {
  lamp: ['Twilight lamp', 'A lamp that knows when it gets dark. The board inside works out dusk and dawn from the date, so it needs no light sensor and no internet. The stand is three 3D-printed parts designed around that board. Move over the chart to pick a day and time. A team project of three.', 'Twilight-Based-Street-Light-Control', [.74, 1.2]],
  twilight: ['Twilight board', 'The 120 by 100 mm controller inside the lamp: an Arduino Nano, a clock with its own battery, and a relay, on single-sided copper.', 'Twilight-Based-Street-Light-Control', [-.45, .95]],
  cpo: ['Morse practice oscillator', 'A 555 timer board made by hand in the lab at NSUT: etched, drilled and soldered. It sounds a buzzer while you hold the key. Press the red button on the board, or the one below.', null, [.62, .98]]
};
const shapeOf = (p) => {
  const [x0, y0, x1, y1] = p.box, w = x1 - x0, d = y1 - y0, cx = (x0 + x1) / 2, cy = -(y0 + y1) / 2, out = [], f = p.fp, P = p.pads; let ink = C.white;
  const add = (g) => out.push([ink, g]), use = (c) => { ink = c; };
  const box = (w, d, h, x, y, z) => add(new THREE.BoxGeometry(w, d, h).translate(x, y, z + h / 2));
  const cyl = (r, h, x, y, z, n = 36) => add(new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2).translate(x, y, z + h / 2));
  const lying = (r, len, x, y, z) => add(new THREE.CylinderGeometry(r, r, len, 24).rotateZ(Math.PI / 2).translate(x, y, z));
  if (/^(R_|D_)/.test(f)) { const L = P[1][0], dio = /^D_/.test(f); use(C.steel); box(L, .5, .5, L / 2, 0, 1.25); use(dio ? C.black : C.tan); lying(dio ? 1.35 : 1.15, dio ? 5.2 : 4.4, L / 2, 0, 1.5); if (dio) { use(C.white); lying(1.45, .8, L / 2 - 1.7, 0, 1.5); } else [[-1.3, C.orange], [-.4, C.black], [.5, C.red], [1.5, '#c99a1e']].forEach(([q, c]) => { use(c); lying(1.27, .4, L / 2 + q, 0, 1.5); }); }
  else if (/^CP_/.test(f)) { const h = w > 8 ? 16 : 9; use(w > 8 ? C.navy : C.orange); cyl(w / 2, h, cx, cy, .3); use(C.steel); cyl(w / 2 - .6, .2, cx, cy, h + .3); }
  else if (/^C_/.test(f)) { const L = P[1][0]; use(C.steel); P.forEach(([x]) => box(.5, .5, 2.5, x, 0, 0)); use(C.orange); add(new THREE.CylinderGeometry(2.3, 2.3, 1.8, 28).translate(L / 2, 0, 4)); }
  else if (/^LED/.test(f)) { const q = P[1][0] / 2; use(p.lit ? C.red : C.dull); cyl(2.9, 1, q, 0, 1); cyl(2.5, 4.6, q, 0, 1); add(new THREE.SphereGeometry(2.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(q, 0, 5.6)); }
  else if (/^Buzzer/.test(f)) { use(C.black); cyl(6.1, 9, cx, cy, 0, 48); use('#000'); cyl(1.3, .3, cx, cy, 9, 24); }
  else if (/^KEY/.test(f)) { use(C.black); box(12, 12, 4, 0, 0, 0); use(C.red); cyl(5.4, 4.5, 0, 0, 4.6, 48); }
  else if (/^JST/.test(f)) { const L = P[1][0]; use(C.cream); box(L + 4.6, 1.2, 6.5, L / 2, 2.4, 0); box(L + 4.6, 5.8, 2, L / 2, 0, 0); box(1, 5.8, 6.5, -1.8, 0, 0); box(1, 5.8, 6.5, L + 1.8, 0, 0); use(C.steel); P.forEach(([x]) => box(.7, .7, 5.5, x, 0, 0)); }
  else if (/^DIP/.test(f)) { const xs = P.map(q => q[0]), a = (Math.min(...xs) + Math.max(...xs)) / 2; use(C.black); box(6.4, 9.8, 4, a, -3.81, .6); use(C.white); cyl(.6, .1, a - 2, -.2, 4.6, 16); use(C.steel); P.forEach(([x, y]) => box(1, 1.1, 2.4, x + (x < 3 ? .3 : -.3), -y, 0)); }
  else if (/^TO-220/.test(f)) { use(C.black); box(10, 3.2, 9, 2.54, 0, 3); use(C.steel); box(10, 1.2, 15.5, 2.54, 2.2, 3); P.forEach(([x]) => box(.9, .6, 3, x, 0, 0)); }
  else if (/^Arduino/.test(f)) { use(C.black); [0, 15.24].forEach(x => box(2.5, 38, 8.5, x, -17.78, 0)); use(C.blue); box(18, 45.7, 1.6, 7.62, -19.05, 8.5); use(C.steel); box(3, 5, 1.6, 7.62, -9, 10.1); [-2.54, 0, 2.54].forEach(a => [-.3, 2.24].forEach(b => box(.7, .7, 6, 7.62 + a, b, 10.1)));
    real('TQFP-32_7x7mm_P0.8mm').forEach(([c, g]) => out.push([c, g.rotateZ(Math.PI / 4).translate(7.62, -23, 10.1)])); real('USB_Mini-B_Lumberg_2486_01_Horizontal').forEach(([c, g]) => out.push([c, g.translate(7.62, -37.5, 10.1)])); }
  else if (/^Battery/.test(f)) { use(C.black); box(w - 4, d, 2.2, cx, cy, 0); use(C.steel); cyl(Math.min(10, d * .64), 3.2, cx, cy, 2.2, 56); }
  else if (/^Crystal/.test(f)) { use(C.steel); cyl(1.05, 6.5, cx, cy, .6, 20); }
  else if (/^Terminal/.test(f)) { use(C.green); box(w, d, 10, cx, cy, 0); use(C.steel); P.forEach(([x, y]) => cyl(1.9, .3, x, -y, 10, 24)); }
  else if (/^TO-92/.test(f)) { use(C.black); cyl(2.3, 4.6, 2.54, .4, 3, 24); use(C.steel); P.forEach(([x, y]) => box(.5, .5, 3, x, -y, 0)); }
  else { use(/^Relay/.test(f) ? C.blue : C.white); box(w, d, /^Relay/.test(f) ? 15 : 4, cx, cy, .3); }
  return out;
};
const REAL = { 'CP_Radial_D10.0mm_P5.00mm': 1, 'CP_Radial_D5.0mm_P2.00mm': 1, 'C_Disc_D5.0mm_W2.5mm_P5.00mm': 1, 'D_DO-41_SOD81_P10.16mm_Horizontal': 1, 'BatteryHolder_Keystone_103_1x20mm': 1, 'Crystal_C26-LF_D2.1mm_L6.5mm_Vertical': 1, 'TO-220-3_Vertical': 1, 'TO-92_Inline_Wide': 1, 'DIP-8_W7.62mm_Socket': 'DIP-8_W7.62mm', 'Relay_SPDT_Hongfa_JQC-3FF_0XX-1Z': 'Relay_SPDT_SANYOU_SRD_Series_Form_C' };
const TINT = { '#262525': C.black, '#d2d1c7': C.steel, '#b0a998': C.steel, '#2367b9': C.blue, '#ce6d26': C.orange, '#57ad71': C.green, '#e4e3cf': C.white };
const real = (name) => PARTS3D[name].map(([c, d]) => { const b = atob(d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const q = new Int16Array(u.buffer), a = new Float32Array(q.length); for (let i = 0; i < q.length; i++) a[i] = q[i] / 200; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return [TINT[c] || c, g]; });
const realShape = (p) => {
  const key = Object.keys(PARTS3D).find(k => k === (REAL[p.fp] === 1 ? p.fp : REAL[p.fp])) || (/^Terminal/.test(p.fp) && Object.keys(PARTS3D).find(k => k === p.fp)); if (!key) return null;
  const g = real(key); if (/^Relay/.test(p.fp)) g.forEach(([, q]) => q.translate((p.box[0] + p.box[2]) / 2 - 8.5, -(p.box[1] + p.box[3]) / 2, 0));
  if (/^Battery/.test(p.fp)) g.push([C.steel, new THREE.CylinderGeometry(10, 10, 3.2, 48).rotateX(Math.PI / 2).translate(10.25, 0, 5.4)]);
  return g;
};
const glow = (tone = '#ff4d5e', n = 64) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = tone; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.hypot(i - n / 2 + .5, j - n / 2 + .5) / (n / 2); if ((1 - r) * 64 > BAYER[(j % 8) * 8 + i % 8]) x.fillRect(i, j, 1, 1); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(17, 17, 1); return s; };
const boardModel = (key) => {
  const B = BOARDS[key], S = 10 / Math.max(B.w, B.h), group = new THREE.Group(), inner = new THREE.Group(), targets = [], lifts = [], ref = {};
  const X = x => x - B.w / 2, Y = y => B.h / 2 - y, T = 1.6; inner.scale.setScalar(S); group.add(inner);
  const s = new THREE.Shape([[0,0],[B.w,0],[B.w,B.h],[0,B.h]].map(([x, y]) => new THREE.Vector2(X(x), Y(y))));
  s.holes = B.holes.map(([x, y, d]) => { const p = new THREE.Path(); p.absarc(X(x), Y(y), d / 2, 0, Math.PI * 2, true); return p; });
  inner.add(Viewer.solid([new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 20 })], new THREE.MeshBasicMaterial({ color: C.board, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), '#8a6d10', 40));
  const flat = (geos, color, z) => { if (!geos.length) return; const m = new THREE.Mesh(Viewer.merge(geos), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.position.z = z; inner.add(m); };
  const copper = (B.copper || []).map(([o, ...h]) => { const ring = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2(X(a[i]), Y(a[i + 1]))); return r; }; const q = new THREE.Shape(ring(o)); q.holes = h.map(a => new THREE.Path(ring(a))); return new THREE.ShapeGeometry(q); });
  B.tracks.forEach(([x, y, u, v, w]) => { const L = Math.hypot(u - x, v - y); if (L) copper.push(new THREE.PlaneGeometry(L + w, w).rotateZ(Math.atan2(y - v, u - x)).translate(X((x + u) / 2), Y((y + v) / 2), 0)); });
  flat(copper, C.copper, -.08); flat(copper, '#c79f27', T + .05);
  const pads = [], drills = [];
  B.pads.forEach(([x, y, d, sq]) => { pads.push((sq ? new THREE.PlaneGeometry(d, d) : new THREE.CircleGeometry(d / 2, 20)).translate(X(x), Y(y), 0)); drills.push(new THREE.CircleGeometry(d * .24, 14).translate(X(x), Y(y), 0)); });
  flat(pads, C.solder, -.13); flat(drills, '#000', -.18); flat(drills, '#5c4708', T + .1);
  let tall = 0;
  B.parts.forEach(p => {
    const g = new THREE.Group(), by = {}; p.meshes = [];
    ((key === 'twilight' && realShape(p)) || shapeOf(p)).forEach(([c, q]) => (by[c] || (by[c] = [])).push(q));
    Object.entries(by).forEach(([c, q]) => { const o = Viewer.solid(q, Viewer.fill({ mode: 1, fg: c }), '#000', 28), m = o.children[0]; o.userData.color = c; m.userData.part = p; p.meshes.push(m); targets.push(m); g.add(o); m.geometry.computeBoundingBox(); tall = Math.max(tall, m.geometry.boundingBox.max.z); g.userData.h = Math.max(g.userData.h || 0, m.geometry.boundingBox.max.z); });
    if (/^LED/.test(p.fp)) { const h = glow(); h.position.set(1.27, 0, 6); h.visible = !!p.lit; g.add(h); p.halo = h; }
    if (B.copper && p.pads) { const c = Math.cos(p.at[2] * Math.PI / 180), n = Math.sin(p.at[2] * Math.PI / 180); const b = p.pads.map(([u, v]) => new THREE.SphereGeometry(.75, 10, 6).translate(X(p.at[0] + u * c + v * n), Y(p.at[1] - u * n + v * c), -.1)); inner.add(new THREE.Mesh(Viewer.merge(b), Viewer.fill({ mode: 1, fg: C.solder }))); }
    g.position.set(X(p.at[0]), Y(p.at[1]), T); g.rotation.z = p.at[2] * Math.PI / 180; ref[p.ref] = { p, g }; lifts.push([g, g.userData.h]); inner.add(g);
  });
  const lift = B.w * .34;
  return { group, inner, targets, ref, x: B.w * S / 2, y: B.h * S / 2, height: q => (T + tall + q * lift) * S, spread: q => lifts.forEach(([g, h]) => { g.position.z = T + q * (lift * .45 + (h / tall) * lift * .55); }) };
};

/* ---------- the Twilight lamp: three printed parts, rebuilt from the dimensions in the project report ---------- */
const lampModel = () => {
  const S = 10 / 389, group = new THREE.Group(), mm = new THREE.Group(), targets = []; mm.scale.setScalar(S); group.add(mm);
  const slab = (w, r, hole) => { const mk = (K, w, r) => { const a = w / 2, s = new K(); s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.absarc(a - r, -a + r, r, -Math.PI / 2, 0); s.lineTo(a, a - r); s.absarc(a - r, a - r, r, 0, Math.PI / 2); s.lineTo(-a + r, a); s.absarc(-a + r, a - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -a + r); s.absarc(-a + r, -a + r, r, Math.PI, Math.PI * 1.5); return s; }; const s = mk(THREE.Shape, w, r); if (hole) s.holes = [mk(THREE.Path, hole, r - 2)]; return s; };
  const up = (s, h, z = 0) => new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, z);
  const box = (w, d, h, x, y, z) => new THREE.BoxGeometry(w, d, h).translate(x, y, z + h / 2), cyl = (r, h, x, y, z) => new THREE.CylinderGeometry(r, r, h, 24).rotateX(Math.PI / 2).translate(x, y, z + h / 2);
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 48).rotateX(Math.PI / 2);
  const piece = (ref, val, list) => { const g = new THREE.Group(), p = { ref, val, fp: 'PRINT', meshes: [] }; list.forEach(([c, geos, b]) => { const o = Viewer.solid(geos, Viewer.fill({ mode: 1, fg: c, bg: b }), '#000', 32), m = o.children[0]; m.userData.part = p; p.meshes.push(m); targets.push(m); g.add(o); const h = new THREE.Mesh(m.geometry, rim); g.add(h); }); mm.add(g); return g; };
  const rim = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.9,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.,0.,0.,1.); }' });
  const W = '#ffffff', K = '#000000', sx = -44.2, sy = 52.5, turn = -Math.PI / 4;
  const base = piece('Base', '138 × 138 × 42 mm. Holds the board on four posts.', [[W, [up(slab(138, 9, 133), 42), up(slab(133, 7), 2.4), box(133, 2, 33, 0, 40, 2), ...[-55, 55].flatMap(x => [-57, 33].map(y => cyl(3.6, 10.2, x, y, 0))), ...[-63, 63].flatMap(x => [-45, 46].map(y => cyl(3.4, 39, x, y, 2)))], K]]);
  [-69.1, -66.4].forEach(y => { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 17).rotateX(Math.PI / 2).translate(-41, y, 20), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide })); base.add(m); });
  piece('Transformer', 'Steps the mains down to 9 V for the board.', [[HUE.yellow, [box(40, 14, 30, 6.8, 54, 2.4)]], [C.steel, [box(30, 21, 24, 6.8, 54, 5)]]]);
  const b = boardModel('twilight'), pcb = b.inner; b.group.remove(pcb); pcb.scale.setScalar(1); pcb.position.set(0, -12, 10.2); mm.add(pcb); targets.push(...b.targets); b.spread(0);
  const lid = piece('Lid and shaft', '138 × 138 × 196 mm. The cable runs up through the shaft.', [[W, [up(slab(138, 9), 3), lathe([[0, 3], [15, 3], [14, 7], [10.5, 14], [10, 60], [10, 150], [12.4, 160], [12.4, 196], [6, 196]]).translate(sx, sy, 0)], K]]);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(37, 40).translate(30, -21.7, 3.2), Viewer.fill({ k: 2, fg: HUE.yellow, bg: W })); lid.add(pool);
  const path = new THREE.CatmullRomCurve3([[0, 36], [0, 46], [3, 84], [16, 118], [39, 149], [66, 167.5], [92, 159], [104, 138], [105, 118]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const place = (g) => g.rotateZ(turn).translate(sx, sy, 0), hang = (pts) => place(lathe([...pts].reverse()).translate(105, 0, 0));
  const arm = piece('Curved holder', '151.5 × 63 × 176.8 mm. Its sleeve carries the bulb.', [[W, [place(new THREE.TubeGeometry(path, 70, 9.2, 20)), place(lathe([[0, 0], [15, 0], [15, 28], [13, 34], [9.4, 44]])), hang([[9.4, 124], [12, 117], [20, 109], [24.5, 101], [25, 84], [27, 66], [31.5, 47], [30, 47], [25.500, 66], [23, 95], [0, 97]])], K]]);
  const bulb = piece('Bulb', 'An ordinary LED bulb, switched by the relay.', [[W, [hang([[0, 88], [14, 88], [14, 32], [17, 30], [17, 21], [13, 19], [0, 19]])], K], [W, [hang([[13, 19], [16, 9], [26, -13], [30, -31], [28.5, -44], [20, -57], [10, -61], [0, -62]])], K]]);
  const halo = glow(HUE.yellow, 112); halo.scale.set(230, 230, 1); const c = new THREE.Vector3(105, 0, -26).applyAxisAngle(new THREE.Vector3(0, 0, 1), turn); halo.position.set(c.x + sx, c.y + sy, c.z); bulb.add(halo); const glass = targets[targets.length - 1].material.uniforms;
  return { group, targets, ref: {}, x: 69 * S, y: 69 * S, height: q => (389 + q * 190) * S,
    lit: v => { halo.visible = pool.visible = v; glass.fg.value.set(v ? HUE.yellow : W); glass.bg.value.set(v ? HUE.orange : K); },
    spread: q => { pcb.position.z = 10.2 + q * 70; lid.position.z = 42 + q * 130; arm.position.z = bulb.position.z = 212 + q * 190; } };
};

/* ---------- tin disulfide sheet ---------- */
const sheetOfTin = () => {
  const a = 3.65, hx = a * Math.sqrt(3) / 2, W = 13.5, D = 9.2, S = 10 / (2 * W), group = new THREE.Group(), inner = new THREE.Group(), sn = [], su = [], bonds = []; inner.scale.setScalar(S); group.add(inner);
  const ball = (r, x, y, z) => new THREE.SphereGeometry(r, 20, 14).translate(x, y, z), inside = (x, y) => Math.abs(x) < W && Math.abs(y) < D;
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const x = a * (i + j / 2), y = hx * j; if (inside(x, y)) sn.push([x, y, 0]);
    const p = [x + a / 2, y + hx / 3, 1.47], q = [x, y + hx * 2 / 3, -1.47]; if (inside(p[0], p[1])) su.push(p); if (inside(q[0], q[1])) su.push(q);
  }
  sn.forEach(A => su.forEach(B => { if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < 2.8) bonds.push(...A, ...B); }));
  const mat = (c) => Viewer.fill({ mode: 1, fg: c });
  const add = (g, l, r, c) => g.add(Viewer.solid(l.map(p => ball(r, ...p)), mat(c)));
  add(inner, sn, .95, HUE.violet); add(inner, su, .78, HUE.yellow);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(bonds, 3)); inner.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#fff' })));
  const nh3 = new THREE.Group(); add(nh3, [[0, 0, 0]], 1.05, HUE.blue); add(nh3, [0, 1, 2].map(k => [1.25 * Math.cos(k * 2.094), 1.25 * Math.sin(k * 2.094), .65]), .62, '#ffffff'); nh3.position.set(a / 2, hx / 3, 12); inner.add(nh3);
  const m = { group, x: W * S, y: D * S, height: () => 9 * S, spread: () => {}, z: 12, want: 12 };
  m.tick = () => { m.z += (m.want - m.z) * (Viewer.still ? 1 : .06); nh3.position.z = m.z; nh3.rotation.z += .004; return Math.abs(m.want - m.z) > .01; };
  return m;
};

if (!window.THREE || !document.createElement('canvas').getContext('webgl')) {
  document.querySelector('#chip img').hidden = false; ['#board', '#flow', '#sensor'].forEach(s => $(s).textContent = 'This browser cannot show 3D. The files are on GitHub.');
} else {
  /* hero */
  const chip = new Viewer($('#chip'), { bg: '#000', yaw: 0, tilt: 0, sep: 0, pad: .92 });
  const pose = { yaw: -.5, tilt: .98, sep: .62 };
  const PAT = { 1: () => 1, 2: (x, y) => (x + y) % 5 < 2, 3: (x, y) => x % 6 < 2 && y % 6 < 2, 5: (x, y) => x % 5 < 1 || y % 5 < 1, 6: (x, y) => (x - y + 300) % 3 >= 1 };
  let turn = 0;
  const pickChip = async (k) => {
    const mine = ++turn; pressed($('#chipPick'), b => b.dataset.k === k); $('#chipText').textContent = CHIP[k][1]; hidden.clear();
    const m = LAYOUTS[k] ? customModel(k) : await sheetModel(k, { hide: hidden }); if (mine !== turn) return;
    chip.show(m);
    const list = LAYOUTS[k] ? CUSTOM.filter(l => LAYOUTS[k].layers[l[0]].length) : METALS.map(([n, t, c]) => ['x' + n, t, 1, c]);
    $('#layerPick').innerHTML = list.map(([id, n]) => `<button class="layer" data-k="${id}" aria-pressed="true"><canvas width="26" height="26"></canvas>${n}</button>`).join('');
    list.forEach(([id,, q, c]) => { const x = $(`#layerPick [data-k=${id}] canvas`).getContext('2d'); x.fillStyle = c; for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) if (PAT[q](i, j)) x.fillRect(i, j, 1, 1); });
  };
  $('#chipPick').innerHTML = Object.entries(CHIP).map(([k, [n]]) => `<button data-k="${k}">${n}</button>`).join('');
  $('#chipPick').onclick = async e => { const b = e.target.closest('button'); if (!b) return; await pickChip(b.dataset.k); Object.assign(chip, { rise: 1, yaw: 0, tilt: 0, sep: 0, to: {} }); chip.glide({ ...pose, sep: +$('#chipSep').value / 100 }, 1300); };
  $('#layerPick').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; hidden.has(k) ? hidden.delete(k) : hidden.add(k); b.setAttribute('aria-pressed', !hidden.has(k)); chip.wake(); };
  $('#chipSep').oninput = e => { chip.to = {}; chip.rise = 1; chip.sep = e.target.value / 100; chip.wake(); };
  pickChip('alu16').then(() => { Object.assign(chip, pose); if (!Viewer.still) { chip.rise = 0; chip.yaw = pose.yaw - .5; chip.glide({ rise: 1, yaw: pose.yaw }, 2600); } });

  /* flow */
  const FLOW = [
    ['rtl','Verilog','violet','The design starts as code. Ten operations share one output, and a small Vedic multiplier sits beside two adders.',['10','operations'],['4-bit','inputs']],
    ['net','Synthesis','blue','Genus turns the code into real logic gates. Conformal then proves the gates still match the Verilog.',['154','gates'],['233 µm²','cell area']],
    ['floor','Floorplan','white','The outline of the chip, with empty rows waiting for gates.',['70%','target fill']],
    ['power','Power','orange','Rings carry supply and ground around the core. Thin rails run along every row.',['1.08 V','worst-case supply']],
    ['place','Placement','green','Each gate gets a spot in a row, close to the gates it talks to.',['69.6%','of the core filled']],
    ['fill','Routing','yellow','Wires connect every gate on stacked metal layers, and filler cells close the gaps.',['1,012 µm','of wire'],['945','vias']],
    ['sign','Signoff','red','The last checks before a chip can be made: timing, power and design rules, all from the finished layout.',['+1.58 ns','timing slack at 200 MHz'],['11.7 µW','power'],['0','rule violations']]
  ];
  const flow = new Viewer($('#flow'), { bg: '#000', yaw: -.4, tilt: .8, sep: 0, pad: .92 }); let step = 0, timer = 0;
  const go = async (i, auto) => {
    step = i; if (!auto) { clearInterval(timer); timer = 0; $('#stPlay').textContent = 'Play all seven stages'; }
    const [k, n, c, t, ...f] = FLOW[i], art = i < 2; pressed($('#steps'), b => +b.dataset.i === i);
    $('#stTitle').textContent = n; $('#stText').textContent = t; $('#stNums').style.setProperty('--c', HUE[c]); $('#stNums').innerHTML = f.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('');
    const m = await sheetModel(k, { step: art ? .12 : .62 }); if (step !== i) return; flow.sep = 0; flow.show(m); flow.glide(art ? { sep: .6, tilt: .5, yaw: -.22 } : { sep: .62, tilt: .95, yaw: -.5 }, 1100);
  };
  $('#steps').innerHTML = FLOW.map(([, n, c], i) => `<button data-i="${i}" style="--c:${HUE[c]}">${n}</button>`).join('');
  $('#steps').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  $('#stPlay').onclick = () => { if (timer) return go(step); $('#stPlay').textContent = 'Stop'; go(0, true); timer = setInterval(() => { if (step === 6) { go(6); return; } go(step + 1, true); }, 3200); };
  go(5);

  /* boards */
  let on = null, keep = null, down = false, t0 = 0, code = '', textOut = '', quiet = 0, audio = null, osc = null, auto = 0, which = 'cpo';
  const say = (p) => {
    if (on === p) return; const hot = (q, v) => q && q.meshes.forEach(m => m.material.uniforms.hot.value = v); hot(on, 0); on = p; hot(p, 1);
    const kind = p && (NAMES.find(([r]) => r.test(p.fp)) || [])[1], val = p && p.val.replace(/_/g, ' ').replace(/(\d)u/, '$1 µ').replace('/', ', ');
    $('#part').innerHTML = p ? `<b>${esc(p.ref)}</b>${esc(which === 'cpo' || !kind ? p.val : `${val}, ${kind}`)}` : '<b>Pick a part</b>Point at one, or tap it, to see what it is.';
    board.wake();
  };
  const MORSE = { '.-':'A','-...':'B','-.-.':'C','-..':'D','.':'E','..-.':'F','--.':'G','....':'H','..':'I','.---':'J','-.-':'K','.-..':'L','--':'M','-.':'N','---':'O','.--.':'P','--.-':'Q','.-.':'R','...':'S','-':'T','..-':'U','...-':'V','.--':'W','-..-':'X','-.--':'Y','--..':'Z','.----':'1','..---':'2','...--':'3','....-':'4','.....':'5','-....':'6','--...':'7','---..':'8','----.':'9','-----':'0' };
  const tape = () => { $('#tape').textContent = textOut + (code ? ' ' + code.replace(/\./g, '•').replace(/-/g, '–') : '') || 'Short press for a dot, long for a dash'; $('#tape').style.fontSize = textOut || code ? '' : '16px'; };
  const press = (sound = true) => {
    if (down || which !== 'cpo') return; down = true; t0 = performance.now(); clearTimeout(quiet); $('#key').classList.add('down');
    const { ref } = board.model, L = ref.LED1; L.p.halo.visible = true; L.p.meshes[0].material.uniforms.fg.value.set(C.red); L.p.meshes[0].material.uniforms.bg.value.copy(Viewer.dark(C.red));
    ref.S1.g.children[1].position.z = -1.6; board.wake();
    if (sound) try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); osc = audio.createOscillator(); const g = audio.createGain(); g.gain.value = .035; osc.type = 'square'; osc.frequency.value = 2300; osc.connect(g).connect(audio.destination); osc.start(); } catch {}
  };
  const lift = () => {
    if (!down) return; down = false; $('#key').classList.remove('down'); if (osc) { osc.stop(); osc = null; }
    const { ref } = board.model, L = ref.LED1; if (L) { L.p.halo.visible = false; L.p.meshes[0].material.uniforms.fg.value.set(C.dull); L.p.meshes[0].material.uniforms.bg.value.copy(Viewer.dark(C.dull)); ref.S1.g.children[1].position.z = 0; } board.wake();
    code += performance.now() - t0 < 220 ? '.' : '-'; tape();
    quiet = setTimeout(() => { textOut = (textOut + (MORSE[code] || '?')).slice(-14); code = ''; tape(); }, 650);
  };
  const board = new Viewer($('#board'), { bg: '#fff', yaw: .6, tilt: 1, sep: 0, pad: 1.03,
    onPress: p => { if (which === 'cpo' && p.ref === 'S1') { clearTimeout(auto); say(p); keep = p; press(); return true; } }, onRelease: lift,
    onPoint: (p, tap) => { if (tap) keep = p; say(p || keep); $('#board').style.cursor = p ? 'pointer' : ''; } });
  const shade = night.tell = () => { const dark = which === 'lamp' && night.on; board.ground(dark ? '#000' : '#fff'); if (board.model && board.model.lit) board.model.lit(night.on); };
  const pickBoard = (k) => {
    clearTimeout(auto); lift(); on = keep = null; which = k; board.show(k === 'lamp' ? lampModel() : boardModel(k)); board.sep = 0; $('#boardSep').value = 0; $('#sepText').textContent = k === 'lamp' ? 'Take the lamp apart' : 'Lift the parts'; $('#sunBox').hidden = k !== 'lamp'; $('#flip').hidden = k === 'lamp'; $('#credit').hidden = k === 'cpo'; shade(); const [, t, repo, [y, q]] = BOARD[k]; $('#boardText').textContent = t; $('#boardLink').hidden = !repo; $('#morse').hidden = k !== 'cpo';
    Object.assign(board, { yaw: y, tilt: q, flip: 0, want: false }); $('#flip').textContent = 'Turn it over'; pressed($('#boardPick'), b => b.dataset.k === k); on = 0; $('#part').innerHTML = ''; on = undefined; say(null);
  };
  $('#boardPick').innerHTML = Object.entries(BOARD).map(([k, [n]]) => `<button data-k="${k}">${n}</button>`).join('');
  $('#boardPick').onclick = e => { const b = e.target.closest('button'); if (b) pickBoard(b.dataset.k); };
  $('#boardSep').oninput = e => { board.sep = e.target.value / 100; board.wake(); };
  $('#flip').onclick = () => { const over = board.want = !(board.want && board.flip > .01); board.idle = false; board.glide({ flip: over ? 1 : 0 }, 1100); $('#flip').textContent = over ? 'Turn it back' : 'Turn it over'; };
  const K = $('#key'); K.addEventListener('pointerdown', e => { K.setPointerCapture(e.pointerId); clearTimeout(auto); press(); }); K.addEventListener('pointerup', lift); K.addEventListener('pointercancel', lift); K.addEventListener('contextmenu', e => e.preventDefault());
  K.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) press(); } }); K.addEventListener('keyup', lift); K.addEventListener('blur', lift);
  $('#playName').onclick = () => {
    clearTimeout(auto); clearTimeout(quiet); lift(); clearTimeout(quiet); textOut = code = ''; tape();
    const back = Object.fromEntries(Object.entries(MORSE).map(([a, b]) => [b, a])), run = []; for (const ch of 'VANSH') { for (const s of back[ch]) run.push([1, s === '.' ? 110 : 330], [0, 110]); run.push([0, 640]); }
    let i = 0; const next = () => { if (down) lift(); if (i >= run.length) return; const [v, ms] = run[i++]; if (v) press(); auto = setTimeout(next, ms); }; next();
  };
  tape(); pickBoard('lamp');

  /* sensor */
  const sensor = new Viewer($('#sensor'), { bg: '#000', yaw: .35, tilt: 1.12, sep: 0, pad: .95 }), tin = sheetOfTin(); sensor.show(tin); let landed = false;
  $('#sniff').onclick = () => { landed = !landed; tin.want = landed ? 4.6 : 12; $('#sniff').textContent = landed ? 'Blow it away' : 'Land the ammonia'; $('#gapBar').style.setProperty('--g', landed ? '46px' : '95px'); $('#gapVal').textContent = landed ? '0.753 eV' : '1.549 eV'; $('#gapWhen').textContent = landed ? 'with ammonia on it' : 'with a clean sheet'; sensor.wake(); };
  if (location.hash === '#test') window.__v = { chip, flow, board, sensor };
}
}
