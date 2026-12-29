// The heartbeat filter, and parts with memory
{
const $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HUE = { blue:'#5f8ce0', red:'#e0566a', green:'#3fb890', yellow:'#e6b24c', violet:'#9a7fd6', orange:'#d97b3f' };
// Runs draw(ctx, w, h, dt) only while the canvas is on screen. draw returns true to keep going.
const live = (cv, draw) => {
  const x = cv.getContext('2d'); let raf = 0, on = false, prev = 0;
  const frame = (t) => { raf = 0; const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); const dt = Math.min(.05, (t - (prev || t)) / 1000); prev = t; if (draw(x, w, h, dt)) wake(); else prev = 0; };
  const wake = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; prev = 0; wake(); }); io.observe(cv);
  const ro = new ResizeObserver(wake); ro.observe(cv); document.fonts && document.fonts.ready.then(wake);
  return wake;
};
const FONT = '15px Archivo, Arial, sans-serif';

/* ---------- heartbeat through a fourth-order 100 Hz low-pass ---------- */
{
  const FS = 4000, SPAN = 2.6, N = Math.round(FS * SPAN), raw = new Float32Array(N), out = new Float32Array(N); let head = 0, n = 0, filter = true;
  const bump = (t, c, w, a) => a * Math.exp(-(((t - c) / w) ** 2));
  const beat = (s) => { const t = s % .86; return bump(t, .16, .026, .13) + bump(t, .272, .009, -.13) + bump(t, .3, .011, 1) + bump(t, .33, .01, -.24) + bump(t, .53, .05, .28); };
  const biquad = (Q) => { const w = 2 * Math.PI * 100 / FS, c = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al, b = (1 - c) / 2 / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = b * (x + 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const A = biquad(.5412), B = biquad(1.3066);
  const push = (k) => { const g = $('#hiss').value / 100; for (let i = 0; i < k; i++) { const s = n++ / FS; const v = beat(s) + g * (.34 * Math.sin(2 * Math.PI * 610 * s) + .26 * Math.sin(2 * Math.PI * 1130 * s + 1) + .5 * (Math.random() - .5)); raw[head] = v; out[head] = B(A(v)); head = (head + 1) % N; } };
  push(N + 2000);
  const trace = (x, buf, w, y0, amp, color, label) => {
    x.strokeStyle = color; x.lineWidth = 1.6; x.lineJoin = 'round'; x.beginPath();
    for (let c = 0; c < w; c++) { let lo = 9, hi = -9; for (let i = Math.floor(c / w * N), e = Math.max(i + 1, Math.floor((c + 1) / w * N)); i < e; i++) { const v = buf[(head + i) % N]; if (v < lo) lo = v; if (v > hi) hi = v; } x.lineTo(c, y0 - hi * amp); x.lineTo(c, y0 - lo * amp); }
    x.stroke(); x.font = FONT; const tw = x.measureText(label).width; x.fillStyle = '#000'; x.fillRect(0, y0 + 26, tw + 10, 24); x.fillStyle = color; x.fillText(label, 0, y0 + 43);
  };
  const wake = live($('#beat'), (x, w, h, dt) => { if (!calm) push(Math.round(dt * FS)); trace(x, raw, w, h * .34, h * .2, HUE.red, 'What the sensor hears'); trace(x, filter ? out : raw, w, h * .82, h * .2, filter ? HUE.green : HUE.red, filter ? 'After the filter' : 'Filter off'); return !calm; });
  $('#filt').onclick = () => { filter = !filter; $('#filt').setAttribute('aria-pressed', filter); $('#filt').textContent = filter ? 'Filter is on' : 'Filter is off'; wake(); };
  $('#hiss').oninput = () => { if (calm) push(N); wake(); };
}

/* ---------- parts with memory ---------- */
{
  // out = (bias + k * state) * in, where state is the running total of the input.
  // With no bias the loop is a butterfly; a positive or negative bias folds the wings to one side.
  const PARTS = {
    T: { name: 'Memtranstor', c: HUE.yellow, x: 'flux', s: 'total flux', y: 'charge', a: [330, 260], b: [110, 260], twice: 1, text: 'It links charge and flux, the pair the other three leave open. Real ones need special materials, so researchers build circuits that imitate them. I reviewed 13 of those circuits.' },
    R: { name: 'Memristor', c: HUE.red, x: 'voltage', s: 'flux', y: 'current', a: [110, 60], b: [330, 60], twice: 0, text: 'It links voltage and current, like a resistor whose value depends on its past. I have a model of one for LTspice on GitHub.' },
    C: { name: 'Memcapacitor', c: HUE.green, x: 'voltage', s: 'flux', y: 'charge', a: [110, 60], b: [110, 260], twice: 0, text: 'It links voltage and charge, like a capacitor whose size depends on its past.' },
    L: { name: 'Meminductor', c: HUE.blue, x: 'flux', s: 'total flux', y: 'current', a: [330, 60], b: [330, 260], twice: 1, text: 'It links current and flux, like an inductor whose size depends on its past.' }
  };
  const WINGS = [[1, 1], [.84, 1], [.68, 1], [.52, 1], [.36, 1]], MIX = { T: [HUE.yellow, HUE.orange, HUE.red, HUE.violet, HUE.blue], R: [HUE.red, HUE.orange, HUE.yellow, HUE.red, HUE.orange], C: [HUE.green, HUE.blue, HUE.violet, HUE.green, HUE.blue], L: [HUE.blue, HUE.violet, HUE.red, HUE.blue, HUE.violet] };
  let cur = 'T', ph = .4, scopes = null; const lab = { T: [220, 260], R: [220, 60], C: [110, 160], L: [330, 160] };
  const state = () => { const f = 3.2 ** ($('#mf').value / 100); return { f, B: $('#mb').value / 100, k: 1.25 / f ** (PARTS[cur].twice ? 2 : 1) }; };
  const quad = () => {
    $('#quad').innerHTML = Object.entries(PARTS).map(([k, p]) => { const on = k === cur, [x, y] = lab[k]; return `<g class="edge" data-k="${k}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${p.name}"><path d="M${p.a}L${p.b}" stroke="transparent" stroke-width="44"/><path d="M${p.a}L${p.b}" stroke="${p.c}" stroke-width="${on ? 9 : 2}"/><rect class="lab" x="${x - 66}" y="${y - 20}" width="132" height="40" fill="${on ? p.c : '#000'}" stroke="${p.c}" stroke-width="1.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" fill="${on ? '#000' : '#ece7dc'}">${p.name}</text></g>`; }).join('')
      + [[110, 60, 'v', 'voltage', 24], [330, 60, 'i', 'current', 24], [110, 260, 'q', 'charge', 308], [330, 260, 'φ', 'flux', 308]].map(([x, y, s, n, ty]) => `<circle cx="${x}" cy="${y}" r="22" fill="#ece7dc"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="22" fill="#000">${s}</text><text x="${x}" y="${ty}" text-anchor="middle" font-size="16" fill="#ece7dc">${n}</text>`).join('');
    const p = PARTS[cur]; $('#memText').textContent = p.text; $('#memory').style.setProperty('--mc', p.c); circuit();
  };
  /* the emulator: input, integrator, integrator, adder with bias, multiplier */
  const circuit = () => {
    const p = PARTS[cur], W = 'fill="none" stroke="#ece7dc" stroke-width="2"', on = p.twice;
    const amp = (x) => `<path d="M${x} 95V165L${x + 62} 130Z" fill="#000" stroke="#ece7dc" stroke-width="2"/><text x="${x + 9}" y="119" font-size="18">−</text><text x="${x + 9}" y="155" font-size="17">+</text><path d="M${x} 148H${x - 14}V172M${x - 24} 172H${x - 4}M${x - 20} 178H${x - 8}M${x - 16} 184H${x - 12}" ${W}/>`;
    const integ = (x) => `<path d="M${x - 62} 112l5-8 9 16 9-16 9 16 9-16 4 8H${x}M${x - 14} 112V74H${x + 25}M${x + 25} 62V86M${x + 33} 62V86M${x + 33} 74H${x + 78}V130M${x + 62} 130H${x + 78}" ${W}/>${amp(x)}`;
    const scope = (id, x, c, n) => `<rect x="${x - 52}" y="2" width="104" height="46" fill="#000" stroke="${c}" stroke-width="1.5"/><path id="sc${id}" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M${x} 48V${id === 'v' ? 104 : 126}" stroke="${c}" stroke-width="1.5" stroke-dasharray="2 5"/><text x="${x}" y="-9" text-anchor="middle" font-size="17" fill="${c}">${n}</text>`;
    $('#ckt').innerHTML = `<g fill="#ece7dc">
      <circle cx="70" cy="130" r="26" ${W}/><path d="M55 130q7.500-16 15 0t15 0" ${W}/><path d="M70 156V176M58 176H82M63 182H77M67 188H73" ${W}/>
      <path d="M70 104V${on ? '96H112V112H118' : '60H330V130'}" fill="none" stroke="#ece7dc" stroke-width="2" ${on ? '' : 'visibility="hidden"'}/>
      <g opacity="${on ? 1 : .25}">${integ(180)}<path d="M258 130H330" ${W}/></g>
      ${on ? '' : `<path d="M96 130H112V200H300V130H330" fill="none" stroke="${p.c}" stroke-width="3"/>`}
      <path d="M330 130H352V112H368" ${W}/>${integ(430)}<path d="M508 130H646" ${W}/>
      <circle cx="668" cy="130" r="22" ${W}/><text x="668" y="138" text-anchor="middle" font-size="24">+</text>
      <path d="M668 152V206M652 206H684M660 214H676M668 214V232M656 232H680M661 238H675" ${W}/><text x="694" y="216" font-size="17">bias</text>
      <path d="M690 130H806" ${W}/><rect x="806" y="104" width="52" height="52" ${W}/><text x="832" y="139" text-anchor="middle" font-size="28">×</text>
      <path d="M330 130V290H832V156" fill="none" stroke="${p.c}" stroke-width="3"/><circle cx="330" cy="130" r="5" fill="${p.c}"/>
      <path d="M858 130H960" ${W}/><circle cx="966" cy="130" r="6" ${W}/>
      ${scope('v', 70, '#ece7dc', 'voltage in')}${scope('x', 330, p.c, p.x)}${scope('s', 580, HUE.violet, p.s)}${scope('m', 748, HUE.green, 'its memory')}${scope('y', 915, HUE.orange, p.y)}
      <text x="581" y="316" text-anchor="middle" font-size="17" fill="${p.c}">${p.x}, fed straight to the multiplier</text>
      <text x="211" y="${on ? 218 : 224}" text-anchor="middle" font-size="16" opacity="${on ? 1 : 0}">integrator</text><text x="461" y="218" text-anchor="middle" font-size="16">integrator</text></g>`;
    $('#cktText').textContent = on ? `In simplified form, two integrators turn the voltage into ${p.x} and then into a running total. The bias is added, and the multiplier combines that memory with the ${p.x}. Each small screen shows the live signal at that point.` : `The voltage skips the first integrator here. The second one keeps the running total, the bias is added, and the multiplier combines that memory with the voltage.`;
    scopes = Object.fromEntries(['v', 'x', 's', 'm', 'y'].map(k => [k, $('#sc' + k)]));
  };
  const wake = live($('#loop'), (x, w, h, dt) => {
    const p = PARTS[cur], { f, B, k } = state(), cx = w / 2, cy = h / 2, peak = Math.max(.62, Math.abs(B) + k * .52), sx = w * .43, sy = h * .455 / peak, out = (a, th) => a * Math.cos(th) * (B - k * a * Math.sin(th));
    const at = (a, th) => [cx + a * Math.cos(th) * sx, cy - out(a, th) * sy];
    ph += dt * (.9 + f * .5);
    x.strokeStyle = '#ece7dc'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, cy + .5); x.lineTo(w, cy + .5); x.moveTo(cx + .5, 0); x.lineTo(cx + .5, h); x.stroke();
    WINGS.forEach(([a], i) => { x.beginPath(); for (let q = 0; q <= 160; q++) x.lineTo(...at(a, q / 160 * 2 * Math.PI)); x.closePath(); x.fillStyle = i % 2 ? '#000' : MIX[cur][i]; x.globalAlpha = i % 2 ? 1 : .22; x.fill('evenodd'); x.globalAlpha = 1; x.strokeStyle = MIX[cur][i]; x.lineWidth = i ? 2 : 2.5; x.stroke(); });
    x.strokeStyle = '#ece7dc'; x.lineCap = 'round'; for (let i = 0; i < 50; i++) { x.lineWidth = .5 + 6 * i / 50; x.beginPath(); x.moveTo(...at(1, ph - 1.5 * (1 - i / 50))); x.lineTo(...at(1, ph - 1.5 * (1 - (i + 1) / 50))); x.stroke(); }
    const [u, v] = at(1, ph); x.fillStyle = '#ece7dc'; x.beginPath(); x.arc(u, v, 9, 0, 7); x.fill();
    x.font = FONT; x.textAlign = 'right'; x.fillText(p.x, w, cy - 10); x.textAlign = 'left'; x.fillText(p.y, cx + 10, 14);
    if (scopes) { const box = { v: 70, x: 330, s: 580, m: 748, y: 915 }, on = p.twice, m = { v: th => on ? Math.sin(th) : Math.cos(th), x: th => Math.cos(th), s: th => -Math.sin(th), m: th => (B - k * Math.sin(th)) / 2.25, y: th => out(1, th) / 1.7 }; for (const q in m) { let d = ''; for (let i = 0; i <= 48; i++) d += (i ? 'L' : 'M') + (box[q] - 48 + i * 2) + ' ' + (25 - 18 * m[q](ph - (48 - i) / 48 * 9)).toFixed(1); scopes[q].setAttribute('d', d); } }
    return !calm;
  });
  const choose = e => { const g = e.target.closest('[data-k]'); if (!g) return; cur = g.dataset.k; quad(); wake(); return cur; };
  $('#quad').addEventListener('click', choose); $('#quad').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const k = choose(e); k && $(`#quad [data-k=${k}]`).focus(); } });
  $('#mf').oninput = $('#mb').oninput = wake; quad();
}
}
