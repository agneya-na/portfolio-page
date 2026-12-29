/* The OpenLEC check: examples, the editors, the stages and the result. The work happens in lec-worker.js. */
{
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const counter = (last) => `module counter (
    input            clk,
    input            rst,
    output reg [2:0] count
);
    always @(posedge clk)
        if (rst)
            count <= 3'd0;
        else if (count == 3'd${last})
            count <= 3'd0;
        else
            count <= count + 3'd1;
endmodule
`;
const EXAMPLES = [
  ['A block that switches off', LEC.BLOCK, LEC.BLOCK_NET, 'rst', LEC.INTENT],
  ['One clamp forgotten', LEC.LEAKY, LEC.LEAKY_NET, 'rst', LEC.INTENT],
  ['State not saved', LEC.LOST, LEC.LOST_NET, 'rst', LEC.INTENT],
  ['My Vedic multiplier', LEC.TIMES, LEC.VEDIC, '', ''],
  ['The same, with a lost carry', LEC.TIMES, LEC.CARRY, '', ''],
  ['A counter that wraps late', counter(4), counter(5), 'rst', ''],
];
const A = $('#lecA'), B = $('#lecB'), U = $('#lecU'), out = $('#lecOut'), cex = $('#lecCex'), run = $('#lecRun'), rows = $('#lecStages'), rep = $('#lecRep');
const OK = 'var(--green)', BAD = 'var(--red)', BUSY = 'var(--yellow)';
let worker, busy = false, slow;

const show = (say, more, color, part = 1) => {
  out.hidden = false; out.style.setProperty('--fill', color); out.style.setProperty('--part', `${part * 100}%`);
  if ($('#lecSay').textContent !== say) $('#lecSay').textContent = say;
  $('#lecMore').textContent = more; $('#lecMore').hidden = !more;
};
const clear = () => { out.hidden = cex.hidden = rows.hidden = rep.hidden = true; };
const mark = (i) => $('#lecPick').querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-pressed', k === i));
const load = (i) => {
  const [, a, b, rst, upf] = EXAMPLES[i]; A.value = a; B.value = b; U.value = upf; $('#lecRst').value = rst; $('#lecLow').checked = false;
  mark(i); A.scrollTop = B.scrollTop = U.scrollTop = 0;
};
$('#lecPick').innerHTML = EXAMPLES.map(([n], i) => `<button data-i="${i}">${esc(n)}</button>`).join('');
$('#lecPick').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (busy) stop(); clear(); load(+b.dataset.i); };
for (const t of [A, B, U]) t.addEventListener('input', () => { mark(-1); if (!busy) clear(); });

/* The top module is the one that both sides have and that no other module uses. */
const plain = (v) => v.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ' ');
const modules = (v) => [...plain(v).matchAll(/\bmodule\s+(?:automatic\s+)?([A-Za-z_]\w*)/g)].map(m => m[1]);
const findTop = () => {
  const a = modules(A.value), b = modules(B.value);
  if (!a.length || !b.length) return { why: `The ${a.length ? 'revised' : 'golden'} side has no module yet.` };
  const both = a.filter(n => b.includes(n));
  if (!both.length) return { why: `Both sides need a top module with the same name. The golden side has ${a.join(', ')}, and the revised side has ${b.join(', ')}.` };
  const used = (n, v) => new RegExp(`(?<!\\bmodule\\s+)\\b${n}\\s+(#|\\w+\\s*\\()`).test(plain(v));
  return { top: both.find(n => !used(n, A.value) && !used(n, B.value)) ?? both[0] };
};

/* OpenLEC returns the counterexample as the table that Yosys prints. */
const readCex = (text) => {
  const steps = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*(\d+)\s+\\?(.+?)\s+(\S+)\s+(\S+)\s+([01xz]+)\s*$/); if (!m) continue;
    const t = steps[+m[1]] ??= {}; t[m[2]] = m[5];
  }
  const all = steps.filter(Boolean), at = all.findIndex(s => s.trigger === '1');
  return at < 0 ? null : all.slice(0, at + 1);
};
const val = (bits) => bits === undefined ? '' : /[xz]/.test(bits) ? 'unknown' : String(BigInt('0b' + bits));
const clocks = () => new Set([...plain(A.value + B.value).matchAll(/(?:posedge|negedge)\s+(\w+)/g)].map(m => m[1]));
const list = (a) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

const differs = (steps, r, tail) => {
  const last = steps.at(-1), names = Object.keys(last), clk = clocks();
  if ($('#lecRst').value) clk.delete($('#lecRst').value);
  const ins = names.filter(n => n.startsWith('in_')).map(n => n.slice(3)).filter(n => !clk.has(n));
  const outs = names.filter(n => n.startsWith('gold_')).map(n => n.slice(5));
  const off = (s, n) => s['gold_' + n] !== s['gate_' + n] && !/x/.test(s['gold_' + n] ?? 'x');
  const n = outs.find(o => off(last, o)) ?? outs[0];
  const given = ins.length && ins.length < 5 ? `With ${list(ins.map(i => `${i} = ${val(last['in_' + i])}`))}, ` : 'For the inputs below, ';
  show(steps.length === 1 ? `Not equivalent. ${given}${n} should be ${val(last['gold_' + n])} but the revised design gives ${val(last['gate_' + n])}.`
    : `Not equivalent. They match for ${steps.length - 1} ${steps.length === 2 ? 'cycle' : 'cycles'}, then ${n} should be ${val(last['gold_' + n])} but the revised design gives ${val(last['gate_' + n])}.`, tail, 'var(--red)');
  const row = (label, key, bad) => `<tr><th scope="row">${esc(label)}</th>${steps.map(s => `<td class="${bad && off(s, bad) ? 'bad' : ''}" title="${esc(s[key] ?? '')}">${val(s[key])}</td>`).join('')}</tr>`;
  cex.innerHTML = `<table><caption hidden>Input that tells the designs apart</caption>${steps.length > 1 ? `<tr><th scope="row">Cycle</th>${steps.map((_, i) => `<td>${i + 1}</td>`).join('')}</tr>` : ''}${ins.map(i => row(i, 'in_' + i)).join('')}${outs.map(o => row(`${o}, golden`, 'gold_' + o) + row(`${o}, revised`, 'gate_' + o, o)).join('')}</table>`;
  cex.hidden = false;
};

/* ---------- the stages, filled in while OpenLEC works ---------- */
const tidy = (v) => v.replace(/^[A-Z]+_[A-Z]+: /, '').replace(/^./, c => c.toUpperCase());
const cap = (n) => n === 1 ? '1 cell' : `${n} cells`;
const checks = (s, names) => names.map(n => s.upf[n]).filter(Boolean);
const STAGES = [
  ['Power intent', ['power_intent'], (s) => {
    if (!s.domains) return ['Skipped', 'No power intent was given.'];
    const c = checks(s, ['isolation', 'retention', 'supply']), bad = c.flatMap(r => r.violations); if (!c.length) return;
    return bad.length ? ['Fail', bad.map(tidy).join(' ')] : ['Pass', `${s.domains.length} power ${s.domains.length === 1 ? 'domain' : 'domains'}. The isolation, retention and supply rules have no gaps.`];
  }],
  ['Isolation and retention cells', ['power_netlist'], (s) => {
    if (!s.domains) return ['Skipped', 'No power intent was given.'];
    const c = checks(s, ['isolation cells', 'retention cells']), bad = c.flatMap(r => r.violations);
    if (!c.length && s.halted) return;
    if (!c.length) return ['Skipped', s.warnings.find(w => /netlist/.test(w)) ?? 'The power intent asks for none that could be checked.'];
    return bad.length ? ['Fail', bad.map(tidy).join(' ')] : ['Pass', 'Every output of the switched block is clamped, and every register is saved and restored.'];
  }],
  ['Logic equivalence', ['equivalence'], (s) => {
    const r = s.lec; if (!r) return;
    if (r.verdict === 'Equivalent') return ['Pass', `${r.compare_points} compare ${r.compare_points === 1 ? 'point' : 'points'}, all proven for every input.`];
    return ['Fail', r.verdict === 'Nonequivalent' ? 'An input exists that tells the two designs apart.' : r.message];
  }],
  ['Timing and power', ['timing', 'power'], (s) => s.baseline && ['Done', `About ${s.baseline.delay_ns} ns and ${s.baseline.power_uw.toFixed(1)} µW, estimated from ${cap(s.baseline.area_cells)}.`]],
  ['Optimization', ['optimization'], (s) => {
    if (!s.steps.length && s.halted) return;
    if (!s.steps.length) return ['Skipped', 'No passes were asked for.'];
    const kept = s.steps.filter(x => x.kept), no = s.steps.filter(x => !x.kept), a = s.baseline?.area_cells, b = s.metrics?.area_cells;
    return ['Done', `${kept.length ? `${list(kept.map(x => x.name))} proven safe and kept. ` : ''}${no.map(x => `${x.name} rejected: ${x.why}. `).join('')}${kept.length && a ? (a === b ? `Still ${cap(a)}.` : `${cap(a)} became ${b}.`) : ''}`];
  }],
];
const TINT = { Pass: OK, Done: OK, Fail: BAD, Working: BUSY };
const order = STAGES.flatMap(([, n]) => n);
/* now: the stage that is running, or nothing when the run is over */
const draw = (s, now) => {
  const at = now === 'reporting' || !now ? order.length : order.indexOf(now);
  rows.innerHTML = STAGES.map(([title, names, read]) => {
    const first = order.indexOf(names[0]), last = order.indexOf(names.at(-1));
    let [state, text] = at > last ? read(s) ?? ['Not run', 'An earlier step stopped the run.'] : at >= first ? ['Working', ''] : ['Waiting', ''];
    return `<li><span style="--c:${TINT[state] ?? 'transparent'}">${state}</span><b>${title}</b><p>${esc(text)}</p></li>`;
  }).join(''); rows.hidden = false;
};

const finish = ({ result: s, seconds }) => {
  draw(s);
  rep.querySelector('pre').textContent = s.report; rep.hidden = !s.report;
  const tail = `Checked in ${Math.max(.1, seconds).toFixed(1)} seconds, on your device.`, r = s.lec, stopped = s.halted;
  const steps = r?.verdict === 'Nonequivalent' && readCex(r.counterexample);
  if (steps) return differs(steps, r, tail);
  if (r?.verdict === 'Nonequivalent') return show('The two designs are not equivalent', r.message, BAD);
  if (!r && stopped) {
    rows.hidden = !s.upf.isolation;
    if (/^UPF parse error/.test(stopped)) return show('The power intent could not be read', stopped.replace(/^UPF parse error in \S+: /, ''), BUSY);
    if (/^UPF isolation/.test(stopped)) return show('The power intent has a gap', tidy(s.upf.isolation.violations[0] ?? stopped), BAD);
  }
  const why = r?.message ?? stopped;
  const syntax = why.match(/\bwork\/(golden|revised)\.s?v:(\d+)[^:]*:\s*(?:ERROR:\s*)?(.+?)(?:; ERROR.*)?$/);
  if (syntax) return rows.hidden = true, show(`The ${syntax[1]} design has a problem on line ${syntax[2]}`, `Yosys says: ${syntax[3]}`, BUSY);
  if (r?.verdict !== 'Equivalent') {
    rows.hidden = !/^Inconclusive/.test(why);
    const port = why.match(/Can't match (gold|gate) port `(.+?)_(?:gold|gate)'/);
    if (port) return show('The two sides have different ports', `${port[2]} is only on the ${port[1] === 'gold' ? 'golden' : 'revised'} side. Both top modules need the same inputs and outputs.`, BUSY);
    if (/^Reset port/.test(why)) return show(`Neither side has an input called ${$('#lecRst').value.trim()}`, 'Check the reset name, or leave it empty.', BUSY);
    if (/^Inconclusive/.test(why)) return show('Not proven, but no difference found either', r.unproven_signals.length ? `Still open: ${r.unproven_signals.join(', ')}. If the design has a reset, name it above and try again.` : why, BUSY);
    return show('OpenLEC could not check this pair', why.replace(/^LEC setup failed: Yosys execution failed: (ERROR: )?/, 'Yosys says: '), BUSY);
  }
  const leak = s.upf['isolation cells']?.passed === false, lost = s.upf['retention cells']?.passed === false;
  if (leak || lost) return show(leak && lost ? 'The logic matches, but this block cannot be switched off safely and forgets its state' : leak ? 'The logic matches, but this block is not safe to switch off' : 'The logic matches, but this block forgets its state when it switches off', `Checking equivalence alone would have passed it. ${tail}`, BAD);
  if (!s.passed) return show('The logic matches, but the power intent has a problem', tail, BAD);
  show(s.upf['isolation cells'] ? 'Everything passed. The logic is the same, and the block is safe to switch off.' : 'Everything passed. The logic is the same for every possible input.', tail, OK);
};
const idle = () => { busy = false; clearTimeout(slow); run.textContent = 'Run OpenLEC'; };
const stop = () => { worker?.terminate(); worker = undefined; idle(); };
const broke = (m) => { stop(); rows.hidden = true; show('OpenLEC could not start here', `${m} It needs an internet connection and a browser from 2025 or later.`, BUSY); };

run.onclick = () => {
  if (busy) { stop(); return clear(); }
  clear();
  const { top, why } = findTop(); if (why) return show(why, '', BUSY);
  const reset = $('#lecRst').value.trim();
  if (reset && !/^[A-Za-z_][\w$]*$/.test(reset)) return show('The reset input must be a port name, such as rst', '', BUSY);
  const passes = Math.min(5, Math.max(0, Math.round(+$('#lecOpt').value) || 0)); $('#lecOpt').value = passes;
  busy = true; run.textContent = 'Stop';
  try { worker ??= new Worker('lec-worker.js', { type: 'module' }); } catch (e) { return broke('This browser cannot run it.'); }
  worker.onerror = (e) => { e.preventDefault(); broke('Something did not load.'); };
  worker.onmessage = ({ data: d }) => {
    if (d.type === 'step') return show(d.text, '', BUSY, d.part);
    if (d.type === 'stage') {
      if (rows.hidden) { show(`Checking ${top}`, '', BUSY); slow = setTimeout(() => show(`Still checking ${top}`, 'Wide multipliers can take very long. You can stop at any time.', BUSY), 25000); }
      return draw(d.state, d.stage === 'parsing' ? 'power_intent' : d.stage);
    }
    if (d.type === 'fail') return broke(d.message.split('\n').at(-1) || 'Something did not load.');
    idle(); finish(d); out.scrollIntoView({ block: 'nearest' });
  };
  show('Loading Python and Yosys', '', BUSY, 0);
  worker.postMessage({ golden: A.value, revised: B.value, upf: U.value, top, reset, activeLow: $('#lecLow').checked, passes });
};
load(0);

/* ---------- switching a block off ---------- */
{
  const s = { on: true, iso: false, count: 0, shadow: null }, X = '??';   /* count is null when it holds garbage */
  let playing = 0;
  const cell = (id, text, color, off) => { const o = $(id); o.textContent = text; o.parentNode.style.setProperty('--c', color); o.parentNode.classList.toggle('off', !!off); };
  const paint = () => {
    const bad = s.count === null, leak = !s.iso && bad;
    cell('#pwShadow', s.shadow ?? 'empty', 'transparent');
    cell('#pwCore', s.on ? s.count ?? X : 'off', !s.on ? 'transparent' : bad ? BAD : OK, !s.on);
    $('#pwCoreSay').textContent = !s.on ? 'No power' : bad ? 'Garbage after waking up' : 'Counting';
    cell('#pwIso', s.iso ? '0' : 'open', s.iso ? BUSY : 'transparent'); $('#pwIsoSay').textContent = s.iso ? 'Holds the output at 0' : 'Lets the count through';
    cell('#pwOut', s.iso ? 0 : s.count ?? X, leak ? BAD : s.iso ? 'transparent' : OK);
    const [say, c] = leak ? ['Garbage is reaching the rest of the chip. OpenLEC reports this as an isolation leak.', BAD]
      : !s.on && s.shadow === null ? ['The output is safe, but the count is gone. OpenLEC reports registers that are never saved.', BUSY]
      : !s.on ? ['Safely off. The output is held at 0, and the count is saved.', OK]
      : bad ? ['Power is back, but the block woke up with garbage. Restore the count before you open the clamp.', BUSY]
      : s.iso ? ['The output is clamped, so the block can be switched off or connected again.', 'transparent']
      : ['The block is running. Try switching it off.', 'transparent'];
    if ($('#pwSay').textContent !== say) $('#pwSay').textContent = say; $('#pwSay').parentNode.style.setProperty('--c', c);
    const b = (a) => $(`#pw [data-a=${a}]`);
    b('iso').textContent = s.iso ? 'Open the clamp' : 'Clamp the output'; b('iso').setAttribute('aria-pressed', s.iso);
    b('power').textContent = s.on ? 'Switch the block off' : 'Switch the block on'; b('power').setAttribute('aria-pressed', !s.on);
    b('save').disabled = !s.on || bad; b('restore').disabled = !s.on || s.shadow === null;
  };
  const act = {
    save: () => { s.shadow = s.count; }, iso: () => { s.iso = !s.iso; },
    power: () => { s.on = !s.on; s.count = null; }, restore: () => { s.count = s.shadow; },
  };
  const play = () => {
    clearInterval(playing); Object.assign(s, { on: true, iso: false, shadow: null, count: s.count ?? 12 }); paint();
    const todo = ['iso', 'save', 'power', 'power', 'restore', 'iso'];
    playing = setInterval(() => { act[todo.shift()](); paint(); if (!todo.length) { clearInterval(playing); playing = 0; } }, 1300);
  };
  $('#pw').onclick = (e) => { const a = e.target.closest('button')?.dataset.a; if (!a) return; if (a === 'show') return play(); clearInterval(playing); playing = 0; act[a](); paint(); };
  let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe($('#pw'));
  setInterval(() => { if (seen && s.on && s.count !== null && !s.iso) { s.count = (s.count + 1) % 100; paint(); } }, 900);
  paint();
}
}
