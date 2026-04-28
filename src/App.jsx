import { useState, useEffect, useCallback } from "react";
import { Editor, reapplyTheme } from "./components/Editor";
import { Timeline } from "./components/Timeline";
import { Console } from "./components/Console";
import { FramesHeap } from "./components/viz/FramesHeap";
import { ForceGraph } from "./components/viz/ForceGraph";
import { HistoryStrip } from "./components/viz/HistoryStrip";
import { InlineGutter } from "./components/viz/InlineGutter";
import { SettingsPanel } from "./components/SettingsPanel";
import { useSettings } from "./lib/use-settings";
import { ensurePyodide, runTrace } from "./lib/tracer";

const PALETTES = [
  { id: "tokyo-night", label: "Tokyo Night" },
  { id: "vscode-dark-plus", label: "VSCode Dark+" },
  { id: "vscode-dark-modern", label: "VSCode Dark Modern" },
  { id: "zed-one-dark", label: "Zed One Dark" },
  { id: "linear-near-black", label: "Linear" },
  { id: "github-dim", label: "GitHub Dim" },
  { id: "solarized-dark", label: "Solarized Dark" },
];

const FONTS = [
  { id: "JetBrains Mono", stack: '"JetBrains Mono", monospace' },
  { id: "Fira Code", stack: '"Fira Code", monospace' },
  { id: "Cascadia Code", stack: '"Cascadia Code", "Cascadia Mono", monospace' },
  { id: "SF Mono", stack: '"SF Mono", "Menlo", monospace' },
];

const SAMPLE = `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n-1)

fruits = ['apple', 'kiwi', 'mango']
aliases = fruits          # alias!
fruits.append('cherry')

answer = factorial(int(input()))
print('answer =', answer)
`;

const SETTINGS_DEFAULTS = {
  palette: "tokyo-night",
  fontFamily: "JetBrains Mono",
  lineHeight: 1.5,
  pointerStyle: "arrow",
  diffIntensity: 1,
};

export default function App() {
  const [settings, setSetting] = useSettings(SETTINGS_DEFAULTS);
  const [code, setCode] = useState(SAMPLE);
  const [inputLines, setInputLines] = useState([]);
  const [trace, setTrace] = useState(null);
  const [step, setStep] = useState(0);
  const [tab, setTab] = useState("frames");
  const [focusId, setFocusId] = useState(null);
  const [pinned, setPinned] = useState(new Set());
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [leftFrac, setLeftFrac] = useState(() => {
    const v = parseFloat(localStorage.getItem("npt-leftFrac"));
    return Number.isFinite(v) && v > 0.15 && v < 0.7 ? v : 0.32;
  });
  const [codeFrac, setCodeFrac] = useState(() => {
    const v = parseFloat(localStorage.getItem("npt-codeFrac"));
    return Number.isFinite(v) && v > 0.15 && v < 0.9 ? v : 0.63;
  });
  useEffect(() => { localStorage.setItem("npt-leftFrac", String(leftFrac)); }, [leftFrac]);
  useEffect(() => { localStorage.setItem("npt-codeFrac", String(codeFrac)); }, [codeFrac]);

  const startVerticalDrag = useCallback((e) => {
    e.preventDefault();
    const onMove = (ev) => {
      const w = window.innerWidth;
      const x = ev.clientX;
      const frac = Math.max(0.18, Math.min(0.65, x / w));
      setLeftFrac(frac);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);

  const startHorizontalDrag = useCallback((e) => {
    e.preventDefault();
    const col = e.currentTarget.parentElement;
    const rect = col.getBoundingClientRect();
    const onMove = (ev) => {
      const y = ev.clientY - rect.top;
      const frac = Math.max(0.18, Math.min(0.85, y / rect.height));
      setCodeFrac(frac);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }, []);

  const [breakpoints, setBreakpoints] = useState([]);
  const [boot, setBoot] = useState({ progress: "starting", pct: 0 });
  const [running, setRunning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-palette", settings.palette);
    document.documentElement.style.setProperty("--line-height", String(settings.lineHeight));
    const fontDef = FONTS.find(f => f.id === settings.fontFamily) || FONTS[0];
    document.documentElement.style.setProperty("--mono-font", fontDef.stack);
    setTimeout(reapplyTheme, 16);
  }, [settings.palette, settings.fontFamily, settings.lineHeight]);

  const runCode = useCallback(async (c, lines, opts = {}) => {
    setRunning(true);
    setIsPlaying(false);
    try {
      const stdinStr = lines.join("\n") + (lines.length ? "\n" : "");
      const result = await runTrace(c, stdinStr);
      setTrace(result);
      setInputLines(lines);
      const max = (result.trace?.length || 1) - 1;
      setStep(opts.jumpToEnd ? max : 0);
      setFocusId(null);
    } finally {
      setRunning(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const stages = [
      ["loading runtime", 30],
      ["loading tracer", 70],
      ["ready", 100],
    ];
    ensurePyodide((msg) => {
      if (cancelled) return;
      const found = stages.find(s => s[0] === msg);
      setBoot({ progress: msg, pct: found ? found[1] : 0 });
    }).then(() => {
      if (!cancelled) {
        setBoot({ progress: "ready", pct: 100 });
        setTimeout(() => setBoot(null), 300);
        runCode(code, []);
      }
    });
    return () => { cancelled = true; };
  }, []);

  const submitInputLine = useCallback((line) => {
    const next = [...inputLines, line];
    runCode(code, next, { jumpToEnd: true });
  }, [code, inputLines, runCode]);

  useEffect(() => {
    const onKey = (e) => {
      if (document.activeElement && /(INPUT|TEXTAREA)/.test(document.activeElement.tagName)) return;
      if (e.target.closest(".monaco-editor")) return;
      if (e.key === "ArrowLeft") { setStep(s => Math.max(0, s - 1)); e.preventDefault(); }
      else if (e.key === "ArrowRight") { setStep(s => Math.min((trace?.trace?.length || 1) - 1, s + 1)); e.preventDefault(); }
      else if (e.key === "Home") { setStep(0); }
      else if (e.key === "End") { setStep((trace?.trace?.length || 1) - 1); }
      else if (e.key === " ") { setIsPlaying(p => !p); e.preventDefault(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [trace]);

  useEffect(() => {
    if (!isPlaying || !trace) return;
    const id = setInterval(() => {
      setStep(s => {
        const max = (trace.trace?.length || 1) - 1;
        if (s >= max) { setIsPlaying(false); return s; }
        return s + 1;
      });
    }, 350);
    return () => clearInterval(id);
  }, [isPlaying, trace]);

  const steps = trace?.trace || [];
  const rawStep = steps[step];
  const lastStep = steps.length ? steps[steps.length - 1] : null;
  const needsInput = step === steps.length - 1 && lastStep?.event === "raw_input";
  const inputPrompt = needsInput ? (lastStep.prompt || "") : "";
  const isDone = step === steps.length - 1 && !needsInput;

  // raw_input steps only carry {event, prompt} — no frame/heap data.
  // Fall back to the previous step's state so the UI stays populated.
  const curStep = (rawStep?.event === "raw_input" && step > 0)
    ? { ...steps[step - 1], event: "raw_input", prompt: rawStep.prompt }
    : rawStep;
  const prev = step > 0 ? steps[step - 1] : null;

  const togglePin = (id) => setPinned(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const toggleBreakpoint = (line) =>
    setBreakpoints(b => b.includes(line) ? b.filter(x => x !== line) : [...b, line]);

  const fontDef = FONTS.find(f => f.id === settings.fontFamily) || FONTS[0];

  return (
    <>
      {boot && (
        <div className="boot-overlay">
          <div className="logo">new<span className="accent">python</span>tutor</div>
          <div className="bar"><div className="fill" style={{ width: boot.pct + "%" }} /></div>
          <div className="status">{boot.progress}…</div>
        </div>
      )}

      <div className="app">
        <div className="titlebar">
          <div className="traffic"><span/><span/><span/></div>
          <div className="file">main.py</div>
          <span style={{ color: "var(--fg-muted)", fontSize: 11 }}>· python 3.11 · pyodide</span>
          <div className="spacer" />
          <div className="right">
            <button className="btn ghost" onClick={() => setSettingsOpen(o => !o)} title="Settings">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </button>
            <button className="btn ghost" onClick={() => { setCode(SAMPLE); runCode(SAMPLE, []); }}>↺ reset</button>
            <button className="btn primary" onClick={() => runCode(code, [])} disabled={running || !!boot}>
              {running ? "tracing…" : "▶ run"}
            </button>
          </div>
        </div>

        <div
          className="main-row"
          style={{
            gridTemplateColumns: leftCollapsed
              ? "36px 1fr"
              : `${leftFrac.toFixed(4)}fr 4px ${(1 - leftFrac).toFixed(4)}fr`,
          }}
        >
          {leftCollapsed ? (
            <div className="left-col collapsed" onClick={() => setLeftCollapsed(false)} title="expand">
              <div className="left-rail">
                <span style={{ fontSize: 14, color: "var(--accent)" }}>▸</span>
                <span className="rail-label">code · i/o</span>
                {curStep?.line && <span className="ref-pill" style={{ fontSize: 9 }}>L{curStep.line}</span>}
              </div>
            </div>
          ) : (
            <div
              className="left-col"
              style={{ gridTemplateRows: `${codeFrac.toFixed(4)}fr 4px ${(1 - codeFrac).toFixed(4)}fr` }}
            >
              <div className="left-section left-code">
                <div className="header">
                  <div className="label"><div className="dot" /> code</div>
                  <button className="btn ghost icon" onClick={() => setLeftCollapsed(true)} title="collapse">◂</button>
                </div>
                <Editor
                  value={code}
                  onChange={setCode}
                  activeLine={curStep?.line}
                  breakpoints={breakpoints}
                  onToggleBreakpoint={toggleBreakpoint}
                  fontSize={13}
                  fontFamily={fontDef.stack}
                />
              </div>
              <div
                className="resizer horizontal"
                onMouseDown={startHorizontalDrag}
                title="drag to resize"
              >
                <span className="grip" />
              </div>
              <div className="io-section single">
                <Console
                  stdout={curStep?.stdout || ""}
                  inputLines={inputLines}
                  needsInput={needsInput}
                  prompt={inputPrompt}
                  onSubmitInput={submitInputLine}
                  isExceptionStep={curStep?.event === "exception" || curStep?.event === "uncaught_exception"}
                  exceptionMsg={curStep?.exception_msg}
                  isDone={isDone}
                />
              </div>
            </div>
          )}

          {!leftCollapsed && (
            <div
              className="resizer vertical"
              onMouseDown={startVerticalDrag}
              onDoubleClick={() => setLeftFrac(0.32)}
              title="drag to resize · double-click to reset"
            >
              <span className="grip" />
            </div>
          )}

          <div className="right-col">
            <div className="tab-bar">
              {[
                { id: "frames",  label: "frames + heap" },
                { id: "graph",   label: "force graph" },
                { id: "history", label: "history" },
                { id: "inline",  label: "inline" },
              ].map(t => (
                <div key={t.id}
                     className={"tab" + (tab === t.id ? " active" : "")}
                     onClick={() => setTab(t.id)}>
                  {t.label}
                  {t.id === "frames" && curStep && <span className="badge">{Object.keys(curStep.heap || {}).length}</span>}
                  {t.id === "history" && pinned.size > 0 && <span className="badge">{pinned.size}</span>}
                </div>
              ))}
            </div>
            <div className="viz-pane">
              {!trace && <div style={{ padding: 24, color: "var(--fg-muted)" }}>no trace yet — click ▶ run</div>}
              {trace && tab === "frames" && (
                <FramesHeap
                  step={curStep}
                  prevStep={prev}
                  focusId={focusId}
                  setFocusId={setFocusId}
                  pointerStyle={settings.pointerStyle}
                  diffIntensity={settings.diffIntensity}
                />
              )}
              {trace && tab === "graph" && (
                <ForceGraph step={curStep} focusId={focusId} setFocusId={setFocusId} />
              )}
              {trace && tab === "history" && (
                <HistoryStrip
                  trace={steps}
                  current={step}
                  focusId={focusId}
                  setFocusId={setFocusId}
                  pinnedIds={pinned}
                  togglePin={togglePin}
                />
              )}
              {trace && tab === "inline" && (
                <InlineGutter code={trace.code} step={curStep} prevStep={prev} />
              )}
              {curStep?.event === "uncaught_exception" && (
                <div className="error-toast">{curStep.exception_msg}</div>
              )}
            </div>
          </div>
        </div>

        <Timeline
          steps={steps}
          current={step}
          onChange={setStep}
          onStep={(d) => setStep(s => Math.max(0, Math.min(steps.length - 1, s + d)))}
          isPlaying={isPlaying}
          onPlayPause={() => setIsPlaying(p => !p)}
        />
      </div>

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        setSetting={setSetting}
        palettes={PALETTES}
        fonts={FONTS}
      />
    </>
  );
}
