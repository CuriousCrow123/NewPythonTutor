// Pyodide tracer — loads run.py (the pgbovine OPT logger), executes user code,
// returns the canonical { code, trace } JSON shape.
//
// The trace is an array of step objects. Each step has:
//   line, event ("step_line"|"call"|"return"|"exception"|"raw_input"),
//   func_name, stack_to_render: [{frame_id, func_name, encoded_locals, ordered_varnames, parent_frame_id_list, is_highlighted, is_zombie, is_parent}],
//   globals: {name: value-or-REF}, ordered_globals: [name],
//   heap: {id: ["LIST"|"DICT"|...]},
//   stdout: string,
//   exception_msg?: string

(() => {
  const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/";

  let pyodideReady = null;
  let runFn = null;

  async function ensurePyodide(progress) {
    if (pyodideReady) return pyodideReady;
    pyodideReady = (async () => {
      progress?.("loading runtime");
      const { loadPyodide } = await import(PYODIDE_URL + "pyodide.mjs");
      const pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
      progress?.("loading tracer");
      const runPyResp = await fetch("./run.py");
      if (!runPyResp.ok) throw new Error("Failed to load run.py: " + runPyResp.status);
      const runPySource = await runPyResp.text();

      // Critical: install run.py as its OWN importable module (not __main__),
      // so bdb's `modules_to_trace` filter (which is the user's __main__)
      // excludes raw_input_wrapper / run / etc. Otherwise, when user code
      // calls input(), bdb tries to render run.py's source line against the
      // user's script and crashes with IndexError in get_script_line.
      pyodide.FS.writeFile("/home/pyodide/npt_tracer.py", runPySource);
      // Critical: we can't `import npt_tracer` because run.py asserts
      // `type(__builtins__) is types.ModuleType`, which only holds when a
      // file is run as __main__. So we exec() it ourselves into a fresh
      // namespace that has __builtins__ pointing at the actual builtins
      // module, then register the namespace as sys.modules["npt_tracer"]
      // so the file behaves like a regular import target.
      pyodide.runPython(`
import sys, builtins, types
_ns = {
    "__name__": "npt_tracer",
    "__file__": "/home/pyodide/npt_tracer.py",
    "__builtins__": builtins,
}
with open("/home/pyodide/npt_tracer.py") as _f:
    exec(_f.read(), _ns)
_mod = types.ModuleType("npt_tracer")
_mod.__dict__.update(_ns)
sys.modules["npt_tracer"] = _mod
`);
      runFn = pyodide.runPython("import npt_tracer; npt_tracer.run");
      pyodide.runPython(`
# Wire the user's input() to our wrapper. run.py grabs from __builtins__
# at exec time, so patching builtins.input now flows through.
import builtins, npt_tracer
builtins.input = npt_tracer.raw_input_wrapper
builtins.raw_input = npt_tracer.raw_input_wrapper  # legacy alias
`);
      progress?.("ready");
      return pyodide;
    })();
    return pyodideReady;
  }

  // queue of stdin lines
  // We patch raw_input_wrapper.input_string_queue before each run.
  async function runTrace(code, stdin = "", opts = {}) {
    const py = await ensurePyodide();

    // input lines
    const inputLines = stdin.split("\n");
    // pop trailing empty line that comes from "..\n"
    if (inputLines.length && inputLines[inputLines.length - 1] === "") inputLines.pop();

    // Set the input queue on our tracer module (not __main__).
    py.runPython(`
import npt_tracer
npt_tracer.raw_input_wrapper.input_string_queue = ${JSON.stringify(inputLines)}
`);

    // call run(code) — returns JSON string
    const cumulative = !!opts.cumulative;
    const heapPrim = !!opts.heapPrimitives;
    let jsonStr;
    try {
      jsonStr = runFn(code, cumulative, heapPrim, true);
    } catch (e) {
      return {
        code,
        trace: [{
          event: "uncaught_exception",
          exception_msg: String(e?.message || e),
          line: 1,
          stack_to_render: [],
          globals: {},
          ordered_globals: [],
          heap: {},
          stdout: "",
        }],
      };
    }
    return JSON.parse(jsonStr);
  }

  window.NPTTracer = {
    ensurePyodide,
    runTrace,
  };
})();
