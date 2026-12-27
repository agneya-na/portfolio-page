/* The OpenLEC check: examples, the two editors and the result. The work happens in lec-worker.js. */
{
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const TIMES = `module vedic_mul4bit (
    input  [3:0] A, B,
    output [7:0] mult
);
    assign mult = A * B;
endmodule
`;
const VEDIC = `module vedic_mul4bit (
    input  [3:0] A, B,
    output [7:0] mult
);
    wire [3:0] q0, q1, q2, q3;
    wire [4:0] temp1, temp2, top;

    vedic_mul2bit V0 (A[1:0], B[1:0], q0);
    vedic_mul2bit V1 (A[3:2], B[1:0], q1);
    vedic_mul2bit V2 (A[1:0], B[3:2], q2);
    vedic_mul2bit V3 (A[3:2], B[3:2], q3);

    assign temp1 = {1'b0, q1} + {1'b0, q2};
    assign temp2 = temp1     + {3'b0, q0[3:2]};
    assign top   = {1'b0, q3} + {2'b0, temp2[4:2]};

    assign mult[1:0] = q0[1:0];
    assign mult[3:2] = temp2[1:0];
    assign mult[7:4] = top[3:0];

endmodule

module vedic_mul2bit (
    input  [1:0] A, B,
    output [3:0] val
);
    wire w0, w1, w2, w3, s, c;

    assign w0 = A[0] & B[0];
    assign w1 = A[1] & B[0];
    assign w2 = A[0] & B[1];
    assign w3 = A[1] & B[1];

    assign {c, s} = w1 + w2;

    assign val[0]     = w0;
    assign val[1]     = s;
    assign {val[3], val[2]} = w3 + c;

endmodule
`;
const LOST = `module vedic_mul4bit (
    input  [3:0] A, B,
    output [7:0] mult
);
    wire [3:0] q0, q1, q2, q3;
    wire [4:0] temp1, temp2, top;

    vedic_mul2bit V0 (A[1:0], B[1:0], q0);
    vedic_mul2bit V1 (A[3:2], B[1:0], q1);
    vedic_mul2bit V2 (A[1:0], B[3:2], q2);
    vedic_mul2bit V3 (A[3:2], B[3:2], q3);

    assign temp1 = {1'b0, q1} + {1'b0, q2};
    assign temp2 = temp1     + {3'b0, q0[3:2]};
    assign top   = {1'b0, q3} + {3'b0, temp2[3:2]};

    assign mult[1:0] = q0[1:0];
    assign mult[3:2] = temp2[1:0];
    assign mult[7:4] = top[3:0];

endmodule

module vedic_mul2bit (
    input  [1:0] A, B,
    output [3:0] val
);
    wire w0, w1, w2, w3, s, c;

    assign w0 = A[0] & B[0];
    assign w1 = A[1] & B[0];
    assign w2 = A[0] & B[1];
    assign w3 = A[1] & B[1];

    assign {c, s} = w1 + w2;

    assign val[0]     = w0;
    assign val[1]     = s;
    assign {val[3], val[2]} = w3 + c;

endmodule
`;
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
  ['My Vedic multiplier', TIMES, VEDIC, ''],
  ['The same, with a lost carry', TIMES, LOST, ''],
  ['A counter that wraps late', counter(4), counter(5), 'rst'],
  ['Two adders shared into one', `module pick (
    input  [15:0] a, b, c,
    input         s,
    output [15:0] y
);
    assign y = s ? a + b : a + c;
endmodule
`, `module pick (
    input  [15:0] a, b, c,
    input         s,
    output [15:0] y
);
    // one adder instead of two
    wire [15:0] other = s ? b : c;
    assign y = a + other;
endmodule
`, ''],
];
const A = $('#lecA'), B = $('#lecB'), out = $('#lecOut'), cex = $('#lecCex'), run = $('#lecRun');
let worker, busy = false, slow;

const show = (say, more, color, part = 1) => {
  out.hidden = false; out.style.setProperty('--fill', color); out.style.setProperty('--part', `${part * 100}%`);
  if ($('#lecSay').textContent !== say) $('#lecSay').textContent = say;
  $('#lecMore').textContent = more; $('#lecMore').hidden = !more;
};
const clear = () => { out.hidden = cex.hidden = true; };
const load = (i) => {
  const [, a, b, rst] = EXAMPLES[i]; A.value = a; B.value = b; $('#lecRst').value = rst; $('#lecLow').checked = false;
  $('#lecPick').querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-pressed', k === i)); A.scrollTop = B.scrollTop = 0;
};
$('#lecPick').innerHTML = EXAMPLES.map(([n], i) => `<button data-i="${i}">${esc(n)}</button>`).join('');
$('#lecPick').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (busy) stop(); clear(); load(+b.dataset.i); };
for (const t of [A, B]) t.addEventListener('input', () => { $('#lecPick').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', false)); if (!busy) clear(); });

/* The top module is the one that both sides have and that no other module uses. */
const plain = (v) => v.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ' ');
const modules = (v) => [...plain(v).matchAll(/\bmodule\s+(?:automatic\s+)?([A-Za-z_]\w*)/g)].map(m => m[1]);
const findTop = () => {
  const a = modules(A.value), b = modules(B.value);
  if (!a.length || !b.length) return { why: `The ${a.length ? 'revised' : 'golden'} side has no module yet.` };
  const both = a.filter(n => b.includes(n));
  if (!both.length) return { why: `Both sides need a top module with the same name. The golden side has ${a.join(', ')} and the revised side has ${b.join(', ')}.` };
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

const finish = ({ result: r, seconds, runs }) => {
  const tail = `${r.compare_points} compare ${r.compare_points === 1 ? 'point' : 'points'} checked in ${Math.max(.1, seconds).toFixed(1)} seconds, on your device.`;
  if (r.verdict === 'Equivalent') return show('Equivalent. Proven for every possible input.', tail, 'var(--green)');
  const steps = r.verdict === 'Nonequivalent' && readCex(r.counterexample);
  if (steps) return differs(steps, r, tail);
  if (r.verdict === 'Nonequivalent') return show('Not equivalent', r.message, 'var(--red)');
  const syntax = r.message.match(/\/work\/(golden|revised)\.v:(\d+)[^:]*:\s*(?:ERROR:\s*)?(.+)/);
  if (syntax) return show(`The ${syntax[1]} design has a problem on line ${syntax[2]}`, `Yosys says: ${syntax[3]}`, 'var(--yellow)');
  const port = r.message.match(/Can't match (gold|gate) port `(.+?)_(?:gold|gate)'/);
  if (port) return show('The two sides have different ports', `${port[2]} is only on the ${port[1] === 'gold' ? 'golden' : 'revised'} side. Both top modules need the same inputs and outputs.`, 'var(--yellow)');
  if (/^Reset port/.test(r.message)) return show(`Neither side has an input called ${$('#lecRst').value.trim()}`, 'Check the reset name, or leave it empty.', 'var(--yellow)');
  if (/^Inconclusive/.test(r.message)) return show('Not proven, but no difference found either', r.unproven_signals.length ? `Still open: ${r.unproven_signals.join(', ')}. If the design has a reset, name it above and try again.` : r.message, 'var(--yellow)');
  show('OpenLEC could not check this pair', r.message.replace(/^LEC setup failed: Yosys execution failed: (ERROR: )?/, 'Yosys says: '), 'var(--yellow)');
};
const idle = () => { busy = false; clearTimeout(slow); run.textContent = 'Check equivalence'; };
const stop = () => { worker?.terminate(); worker = undefined; idle(); };
const broke = (m) => { stop(); show('OpenLEC could not start here', `${m} It needs an internet connection and a browser from 2025 or later.`, 'var(--yellow)'); };

run.onclick = () => {
  if (busy) { stop(); return clear(); }
  cex.hidden = true;
  const { top, why } = findTop(); if (why) return show(why, '', 'var(--yellow)');
  const reset = $('#lecRst').value.trim();
  if (reset && !/^[A-Za-z_][\w$]*$/.test(reset)) return show('The reset input must be a port name, such as rst', '', 'var(--yellow)');
  busy = true; run.textContent = 'Stop';
  try { worker ??= new Worker('lec-worker.js', { type: 'module' }); } catch (e) { return broke('This browser cannot run it.'); }
  worker.onerror = (e) => { e.preventDefault(); broke('Something did not load.'); };
  worker.onmessage = ({ data: d }) => {
    if (d.type === 'step') {
      show(d.part < 1 ? d.text : `Proving ${top}`, '', 'var(--yellow)', d.part);
      if (d.part === 1) slow = setTimeout(() => show(`Still proving ${top}`, 'Wide multipliers can take very long. You can stop at any time.', 'var(--yellow)'), 15000);
      return;
    }
    if (d.type === 'fail') return broke(d.message.split('\n').at(-1) || 'Something did not load.');
    idle(); finish(d); (cex.hidden ? out : cex).scrollIntoView({ block: 'nearest' });
  };
  show('Loading Python and Yosys', '', 'var(--yellow)', 0);
  worker.postMessage({ golden: A.value, revised: B.value, top, reset, activeLow: $('#lecLow').checked });
};
load(0);
}
