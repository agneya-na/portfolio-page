// The heartbeat filter, and parts with memory
{
const $ = (s) => document.querySelector(s), calm = document.documentElement.classList.contains('calm');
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

/* ---------- heartbeat through a low-pass filter you can retune ---------- */
{
  const FS = 8000, SPAN = 2.6, N = FS * SPAN, raw = new Float32Array(N), out = new Float32Array(N), MINE = { fc: 100, order: 4 };
  const now = { ...MINE, tone: 610, level: .55, on: true }; let head = 0, phase = 0, turn = 0, shake = 0, auto = !calm, clock = 0, tick = 0;
  const bump = (t, c, w, a) => a * Math.exp(-(((t - c) / w) ** 2));
  const beat = (t) => bump(t, .16, .026, .13) + bump(t, .272, .009, -.13) + bump(t, .3, .011, 1) + bump(t, .33, .01, -.24) + bump(t, .53, .05, .28);
  // Each stage keeps its memory while its numbers change, so the trace never jumps
  const stage = () => { const k = { b0: 1, b1: 0, b2: 0, a1: 0, a2: 0 }; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return { k, run: x => { const y = k.b0 * x + k.b1 * x1 + k.b2 * x2 - k.a1 * y1 - k.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; } }; };
  const S = [stage(), stage()], tune = () => {
    const w = 2 * Math.PI * now.fc / FS, two = (Q) => { const c = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al, b = (1 - c) / 2 / a0; return { b0: b, b1: 2 * b, b2: b, a1: -2 * c / a0, a2: (1 - al) / a0 }; }, t = Math.tan(w / 2), one = { b0: t / (1 + t), b1: t / (1 + t), b2: 0, a1: (t - 1) / (t + 1), a2: 0 }, none = { b0: 1, b1: 0, b2: 0, a1: 0, a2: 0 };
    const set = now.order === 1 ? [one, none] : now.order === 2 ? [two(Math.SQRT1_2), none] : [two(.5412), two(1.3066)]; S.forEach((q, i) => Object.assign(q.k, set[i]));
  };
  const gain = (f) => now.on ? 1 / Math.sqrt(1 + (f / now.fc) ** (2 * now.order)) : 1;
  const push = (k) => { for (let i = 0; i < k; i++) { phase += 1 / FS; if (phase > .86) phase -= .86; turn += 2 * Math.PI * now.tone / FS; if (turn > 6.2831853) turn -= 6.2831853; const v = beat(phase) + now.level * (.62 * Math.sin(turn) + .22 * (Math.random() - .5)) + shake * 1.5 * (Math.random() - .5); raw[head] = v; out[head] = S[1].run(S[0].run(v)); head = (head + 1) % N; } };
  tune(); push(N + 2000);
  const trace = (x, buf, w, y0, amp, color, label) => {
    // One filled outline from the highest to the lowest value in each column. A stroked zigzag takes many times longer to paint.
    const M = Math.floor(w), low = trace.low || (trace.low = new Float32Array(4096)); x.fillStyle = color; x.beginPath(); let i = 0, j = head;
    for (let c = 0; c < M; c++) { let lo = 9, hi = -9; const e = Math.floor((c + 1) / M * N); for (; i < e; i++) { const v = buf[j]; if (v < lo) lo = v; if (v > hi) hi = v; if (++j === N) j = 0; } low[c] = y0 - lo * amp + .9; x.lineTo(c, y0 - hi * amp - .9); }
    for (let c = M - 1; c >= 0; c--) x.lineTo(c, low[c]);
    x.fill(); x.font = FONT; const tw = x.measureText(label).width; x.fillStyle = '#000'; x.fillRect(0, y0 + 26, tw + 10, 24); x.fillStyle = color; x.fillText(label, 0, y0 + 43);
  };
  const wake = live($('#beat'), (x, w, h, dt) => {
    if (!calm) { push(Math.round(dt * FS)); shake *= Math.exp(-dt * 3.5); }
    if (auto) { clock += dt; now.tone = 210 * (4.4 ** Math.cos(clock * .55)); if ((tick += dt) > .12) { tick = 0; show(); } }
    trace(x, raw, w, h * .34, h * .2, HUE.red, 'What the sensor hears'); trace(x, now.on ? out : raw, w, h * .82, h * .2, now.on ? HUE.green : HUE.red, now.on ? 'After the filter' : 'Filter off'); return !calm;
  });

  /* what gets through at each frequency, with two markers to drag */
  const LO = 5, HI = 2000, at = (f) => Math.log(f / LO) / Math.log(HI / LO), hz = (q) => LO * (HI / LO) ** Math.max(0, Math.min(1, q)), P = { l: 8, r: 8, t: 44, b: 30 }; let held = null, near = null;
  const wake2 = live($('#resp'), (x, w, h) => {
    const X = f => P.l + at(f) * (w - P.l - P.r), base = h - P.b, tall = base - P.t, Y = g => base - g * tall; x.font = '14px Archivo, Arial, sans-serif'; x.lineJoin = 'round';
    x.fillStyle = '#e0566a26'; x.fillRect(X(LO), P.t, X(40) - X(LO), tall); x.fillStyle = '#ece7dc'; x.textAlign = 'left'; x.fillText('Heartbeat', X(LO) + 8, P.t + 20);
    x.strokeStyle = '#ece7dc3d'; x.lineWidth = 1; x.beginPath(); x.moveTo(P.l, base + .5); x.lineTo(w - P.r, base + .5); x.stroke(); x.fillStyle = '#a49dae';
    [[10, '10 Hz'], [100, '100 Hz'], [1000, '1 kHz']].forEach(([f, t]) => { x.fillRect(X(f), base, 1, 6); x.textAlign = f === 1000 && w < 420 ? 'right' : 'center'; x.fillText(t, X(f), base + 22); });
    const line = () => { x.beginPath(); for (let c = 0; c <= 160; c++) x.lineTo(X(hz(c / 160)), Y(gain(hz(c / 160)))); }; line(); x.lineTo(X(HI), base); x.lineTo(X(LO), base); x.closePath(); x.fillStyle = '#3fb89030'; x.fill(); line(); x.strokeStyle = HUE.green; x.lineWidth = 2.5; x.stroke();
    // the noise: an outline for what comes in, solid for what is left
    const g = gain(now.tone), nx = X(now.tone), tallN = tall * (.25 + .75 * now.level); x.strokeStyle = HUE.red; x.lineWidth = 1.5; x.setLineDash([3, 4]); x.strokeRect(nx - 7, base - tallN, 14, tallN); x.setLineDash([]); x.fillStyle = HUE.red; x.fillRect(nx - 7, base - tallN * g, 14, tallN * g);
    const knob = (px, color, text, on, y) => { x.fillStyle = color; x.beginPath(); x.arc(px, y, on ? 12 : 9, 0, 7); x.fill(); x.textAlign = px > w - 90 ? 'right' : px < 90 ? 'left' : 'center'; x.fillStyle = color; x.fillText(text, px + (px > w - 90 ? 14 : px < 90 ? -10 : 0), y - 17); };
    if (now.on) { const cx = X(now.fc); x.strokeStyle = HUE.yellow; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, P.t - 24); x.lineTo(cx, base); x.stroke(); knob(cx, HUE.yellow, '', held === 'fc' || near === 'fc', Y(.7071)); const end = cx > w - 80; x.textAlign = end ? 'right' : 'left'; x.fillText('Cutoff', cx + (end ? -10 : 10), P.t - 10); }
    knob(nx, HUE.red, 'Noise', held === 'tone' || near === 'tone', base - tallN); return !calm && auto;
  });

  const say = () => { const f = Math.round(now.tone), weak = 1 / gain(now.tone), few = (v) => { const k = 10 ** (Math.floor(Math.log10(v)) - 1); return (Math.round(v / k) * k).toLocaleString('en-US', { maximumFractionDigits: 1 }); };
    if (!now.on) return 'The filter is off, so all of the noise gets through.'; if (now.level < .02) return 'There is no noise to remove right now.';
    const noise = f <= now.fc ? `The noise at ${f} Hz is below the cutoff, so it gets through.` : weak > 1e5 ? `At ${f} Hz, the noise comes out more than 100,000 times weaker.` : `At ${f} Hz, the noise comes out about ${few(weak)} times weaker.`;
    return noise + (now.fc < 30 ? ' But this cutoff is so low that it flattens the heartbeat too.' : ''); };
  let last = ''; const show = () => { const t = say(); if (t !== last) $('#filtSay').textContent = last = t; const c = $('#cut'), k = $('#tone'); c.value = at(now.fc) * 1000; k.value = at(now.tone) * 1000; c.setAttribute('aria-valuetext', `${Math.round(now.fc)} Hz`); k.setAttribute('aria-valuetext', `${Math.round(now.tone)} Hz`); $('#cutVal').textContent = `${Math.round(now.fc)} Hz`; $('#toneVal').textContent = `${Math.round(now.tone)} Hz`; $('#mine').disabled = Math.round(now.fc) === MINE.fc && now.order === MINE.order; $('#order').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.o === now.order)); };
  const set = (o) => { if (auto && ('tone' in o || 'fc' in o || 'order' in o)) auto = false; $('#filtSay').setAttribute('aria-live', auto ? 'off' : 'polite'); Object.assign(now, o); tune(); show(); if (calm) push(N); wake(); wake2(); };
  const snap = (f) => Math.abs(f - 100) < 4 ? 100 : f;
  $('#cut').oninput = e => set({ fc: snap(Math.max(12, hz(e.target.value / 1000))) }); $('#tone').oninput = e => set({ tone: Math.max(12, hz(e.target.value / 1000)) }); $('#hiss').oninput = e => set({ level: e.target.value / 100 });
  $('#order').onclick = e => { const b = e.target.closest('button'); if (b) set({ order: +b.dataset.o }); }; $('#mine').onclick = () => set({ ...MINE, on: true }) || flip();
  const flip = () => { $('#filt').setAttribute('aria-pressed', now.on); $('#filt').textContent = now.on ? 'Filter is on' : 'Filter is off'; }; $('#filt').onclick = () => { set({ on: !now.on }); flip(); };
  { const cv = $('#resp'), where = (e) => { const b = cv.getBoundingClientRect(), q = (e.clientX - b.left - P.l) / (b.width - P.l - P.r); return [q, now.on && Math.abs(q - at(now.fc)) < Math.abs(q - at(now.tone)) ? 'fc' : 'tone']; };
    const move = (q) => { const f = Math.max(12, hz(q)); set(held === 'fc' ? { fc: snap(f) } : { tone: f }); };
    cv.addEventListener('pointerdown', e => { const [q, k] = where(e); held = k; cv.setPointerCapture(e.pointerId); move(q); });
    cv.addEventListener('pointermove', e => { const [q, k] = where(e); if (held) move(q); else if (e.pointerType !== 'touch' && k !== near) { near = k; wake2(); } });
    ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { held = null; wake2(); })); cv.addEventListener('pointerleave', () => { near = null; wake2(); }); }
  { const cv = $('#beat'); let px = null; cv.addEventListener('pointermove', e => { if (px) shake = Math.min(1, shake + Math.hypot(e.clientX - px[0], e.clientY - px[1]) / 900); px = [e.clientX, e.clientY]; }); cv.addEventListener('pointerleave', () => { px = null; }); cv.addEventListener('click', () => { phase = .1; }); }
  show();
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
