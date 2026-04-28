import { getPyodideBaseURL } from "./cdn-fallback";

let pyodideReady = null;
let runFn = null;

export async function ensurePyodide(progress) {
  if (pyodideReady) return pyodideReady;
  pyodideReady = (async () => {
    progress?.("loading runtime");
    const baseURL = await getPyodideBaseURL();
    let loadPyodide;
    try {
      ({ loadPyodide } = await import(/* @vite-ignore */ baseURL + "pyodide.mjs"));
    } catch {
      const fallbackURL = `${import.meta.env.BASE_URL}vendor/pyodide/`;
      ({ loadPyodide } = await import(/* @vite-ignore */ fallbackURL + "pyodide.mjs"));
    }
    const pyodide = await loadPyodide({ indexURL: baseURL });
    progress?.("loading tracer");
    const runPyResp = await fetch(`${import.meta.env.BASE_URL}run.py`);
    if (!runPyResp.ok) throw new Error("Failed to load run.py: " + runPyResp.status);
    const runPySource = await runPyResp.text();

    pyodide.FS.writeFile("/home/pyodide/npt_tracer.py", runPySource);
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
import builtins, npt_tracer
builtins.input = npt_tracer.raw_input_wrapper
builtins.raw_input = npt_tracer.raw_input_wrapper
`);
    progress?.("ready");
    return pyodide;
  })();
  return pyodideReady;
}

export async function runTrace(code, stdin = "") {
  const py = await ensurePyodide();
  const inputLines = stdin.split("\n");
  if (inputLines.length && inputLines[inputLines.length - 1] === "") inputLines.pop();

  py.runPython(`
import npt_tracer
npt_tracer.raw_input_wrapper.input_string_queue = ${JSON.stringify(inputLines)}
`);

  let jsonStr;
  try {
    jsonStr = runFn(code, false, false, true);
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
