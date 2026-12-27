/* Runs the real OpenLEC package in the browser: Python through Pyodide, Yosys through YoWASP. Nothing is sent to a server. */
const PYODIDE = 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/';
const YOSYS = 'https://cdn.jsdelivr.net/npm/@yowasp/yosys@0.72.1309/gen/bundle.js';
const PYPI = 'https://files.pythonhosted.org/packages/';
const WHEELS = [
  PYPI + '8a/8c/824a686c4ba815ddb0722f9e66272088bccd4e1ae1d2f7015375e4a4fc7f/pydantic-2.14.4-py3-none-any.whl',
  PYPI + '83/47/375ab34f3907a0f40cebe2c3cea3e2c25dcf58e0f591991b85604b7258fc/pydantic_core-2.50.5-cp314-cp314-pyemscripten_2026_0_wasm32.whl',
  PYPI + 'de/0c/ea2544850a7c135e15033a5c7a8e7211136184b7ae63e2239d557c2b3019/typing_inspection-0.4.5-py3-none-any.whl',
  PYPI + '49/d3/b8441a820a491ddfc024b0b0cf0393375b75ea13866d9c66727e54c2fc80/typing_extensions-4.16.0-py3-none-any.whl',
  PYPI + '99/91/8acff4f5e50511b911bbccb72b8628a49c68ce14148cd9f6431094859a90/annotated_types-0.8.0-py3-none-any.whl',
  new URL('openlec-0.2.2-py3-none-any.whl', self.location.href).href,
];

/* OpenLEC starts Yosys as a separate program. Here the same scripts go to Yosys in this tab. */
const BRIDGE = `
import json, os, re, shutil, tempfile
from dataclasses import asdict
from pathlib import Path
from js import yosysRun, stageSay

os.makedirs("/work", exist_ok=True)
tempfile.tempdir = "/work"

from openlec.agents.orchestrator import AgenticOrchestrator
from openlec.engine import proof_steps
from openlec.engine.yosys_runner import YosysError, YosysRunner
from openlec.models.schemas import VerificationContext


class BrowserRunner(YosysRunner):
    def __init__(self):
        self.yosys_bin, self.timeout_seconds, self.cancel = "yosys", None, None

    def run_script(self, script_content, limit_seconds=None):
        files = {str(p): p.read_text() for p in Path("/work").rglob("*") if p.is_file()}
        code, log, out = yosysRun(script_content, json.dumps(files)).to_py()
        for path, text in json.loads(out).items():
            Path(path).parent.mkdir(parents=True, exist_ok=True)
            Path(path).write_text(text)
        if code != 0:
            errors = [ln.strip() for ln in log.splitlines() if "ERROR:" in ln]
            raise YosysError("; ".join(errors) or f"Yosys stopped with code {code}", log=log)
        return log


class OneAtATime:
    """There are no threads here, so parts of a proof run one after another."""
    def __init__(self, max_workers=None): pass
    def __enter__(self): return self
    def __exit__(self, *_): return False
    def map(self, fn, items): return map(fn, items)


proof_steps.ThreadPoolExecutor = OneAtATime


def state(ctx):
    """What the pipeline knows so far, for the page."""
    lec = ctx.lec_result
    return {
        "upf": {k: v.model_dump() for k, v in ctx.upf_checks.items()},
        "domains": ctx.upf_intent.domain_names() if ctx.upf_intent else None,
        "lec": lec.model_dump(exclude={"yosys_log"}) | {"verdict": lec.verdict.value} if lec else None,
        "baseline": asdict(ctx.baseline_metrics) if ctx.baseline_metrics else None,
        "metrics": asdict(ctx.metrics) if ctx.metrics else None,
        "steps": [{"name": s.pass_name, "kept": s.verdict.value == "accept", "why": s.reject_reason,
                   "cells": s.metrics.area_cells if s.metrics else None} for s in ctx.steps],
        "halted": ctx.halt_reason if ctx.halted else "",
        "warnings": ctx.report.warnings if ctx.report else [],
        "passed": bool(ctx.report and ctx.report.passed),
        "report": ctx.report.to_text() if ctx.report else "",
    }


def suffix(text):
    """Only SystemVerilog needs the SystemVerilog reader."""
    return ".sv" if re.search(r"\\b(logic|always_ff|always_comb|typedef|package|interface)\\b", text) else ".v"


def check(golden, revised, upf, top, reset, active_low, passes):
    for item in Path("/work").iterdir():
        shutil.rmtree(item) if item.is_dir() else item.unlink()
    a, b = Path("/work/golden" + suffix(golden)), Path("/work/revised" + suffix(revised))
    a.write_text(golden)
    b.write_text(revised)
    intent = None
    if upf.strip():
        intent = Path("/work/intent.upf")
        intent.write_text(upf)
    ctx = VerificationContext(
        rtl_file=a, revised_file=b, upf_file=intent, top_module=top, iterations=passes,
        reset_signal=reset or None, reset_active_low=active_low, lec_backend="native", jobs=1,
    )
    flow = AgenticOrchestrator(ctx, BrowserRunner())
    for agent in flow.agents:
        def run(c, agent=agent, execute=agent.execute):
            stageSay(agent.name, json.dumps(state(c)))
            return execute(c)
        agent.execute = run
    flow.run_verification_flow()
    return json.dumps(state(flow.ctx))
`;

let ready;
const say = (type, data) => postMessage({ type, ...data });

async function bytes(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Could not download ${url.split('/').pop()}`);
  return r.arrayBuffer();
}

async function boot() {
  say('step', { text: 'Loading Python and Yosys', part: 0 });
  /* Unpacked sizes, for the progress bar. */
  const total = 79.2e6 + 13.4e6; let got = 0;
  const add = (n) => { got += n; say('step', { text: 'Loading Python and Yosys', part: Math.min(.97, got / total) }); };
  let last = 0;
  const [{ loadPyodide }, { runYosys }] = await Promise.all([import(PYODIDE + 'pyodide.mjs'), import(YOSYS)]);
  const [py, , ...wheels] = await Promise.all([
    loadPyodide({ indexURL: PYODIDE }).then(p => { add(13.4e6); return p; }),
    runYosys(null, {}, { fetchProgress: ({ doneLength }) => { add(doneLength - last); last = doneLength; } }),
    ...WHEELS.map(bytes),
  ]);
  say('step', { text: 'Starting OpenLEC', part: .98 });
  wheels.forEach(w => py.unpackArchive(w, 'wheel'));

  self.yosysRun = (script, json) => {
    const tree = { work: {} };
    const put = (path, text) => { const parts = path.split('/').filter(Boolean), name = parts.pop(); let d = tree; for (const p of parts) d = d[p] ??= {}; d[name] = text; };
    for (const [p, t] of Object.entries(JSON.parse(json))) put(p, t);
    put('/work/run.ys', script);
    const dec = new TextDecoder(); let log = '', code = 0, out;
    const sink = (b) => { if (b) log += dec.decode(b, { stream: true }); };
    try { out = runYosys(['-s', '/work/run.ys'], tree, { stdout: sink, stderr: sink, synchronously: true }); }
    catch (e) { if (typeof e.code !== 'number') throw e; code = e.code; out = e.files; }
    const back = {};
    const walk = (d, at) => { for (const [n, v] of Object.entries(d)) typeof v === 'string' ? back[`${at}/${n}`] = v : v instanceof Uint8Array ? back[`${at}/${n}`] = new TextDecoder().decode(v) : walk(v, `${at}/${n}`); };
    walk(out?.work ?? {}, '/work'); delete back['/work/run.ys'];
    self.runs++;
    log = log.replace(/\x1b\[[0-9;]*m/g, '');
    return [code, log, JSON.stringify(back)];
  };
  self.stageSay = (stage, json) => say('stage', { stage, state: JSON.parse(json) });
  py.runPython(BRIDGE);
  return py;
}

onmessage = async ({ data }) => {
  try {
    const py = await (ready ??= boot());
    self.runs = 0;
    const t = performance.now();
    const fn = py.globals.get('check');
    const result = JSON.parse(fn(data.golden, data.revised, data.upf || '', data.top, data.reset || '', !!data.activeLow, data.passes ?? 0));
    fn.destroy();
    say('done', { result, seconds: (performance.now() - t) / 1000, runs: self.runs });
  } catch (e) {
    if (!self.yosysRun) ready = undefined;
    say('fail', { message: String(e?.message ?? e) });
  }
};
