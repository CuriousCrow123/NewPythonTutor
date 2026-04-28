// Main app composition — wires everything together, manages state.

const { Editor, ensureMonaco, reapplyTheme } = window.NPTEditor;
const { Timeline } = window.NPTTimeline;
const { Console } = window.NPTConsole;
const { FramesHeap } = window.NPTFramesHeap;
const { ForceGraph } = window.NPTForceGraph;
const { HistoryStrip } = window.NPTHistoryStrip;
const { InlineGutter } = window.NPTInlineGutter;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "palette": "tokyo-night",
  "fontFamily": "JetBrains Mono",
  "lineHeight": 1.5,
  "pointerStyle": "arrow",
  "diffIntensity": 1
}/*EDITMODE-END*/;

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

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [code, setCode] = React.useState(SAMPLE);
  // Input lines the user has provided this session. Each `input()` call
  // consumes one. When the program asks for more than we have queued, the
  // trace ends in `raw_input` and the console prompts inline.
  const [inputLines, setInputLines] = React.useState([]);
  const [trace, setTrace] = React.useState(null);
  const [step, setStep] = React.useState(0);
  const [tab, setTab] = React.useState("frames");
  const [focusId, setFocusId] = React.useState(null);
  const [pinned, setPinned] = React.useState(new Set());
  const [leftCollapsed, setLeftCollapsed] = React.useState(false);
  // Resizable panel sizes — left column width as % of viewport, code section
  // height as % of left column. Persisted in localStorage so a refresh keeps
  // the user's chosen layout.
  const [leftFrac, setLeftFrac] = React.useState(() => {
    const v = parseFloat(localStorage.getItem("npt-leftFrac"));
    return Number.isFinite(v) && v > 0.15 && v < 0.7 ? v : 0.32;
  });
  const [codeFrac, setCodeFrac] = React.useState(() => {
    const v = parseFloat(localStorage.getItem("npt-codeFrac"));
    return Number.isFinite(v) && v > 0.15 && v < 0.9 ? v : 0.63;
  });
  React.useEffect(() => { localStorage.setItem("npt-leftFrac", String(leftFrac)); }, [leftFrac]);
  React.useEffect(() => { localStorage.setItem("npt-codeFrac", String(codeFrac)); }, [codeFrac]);

  // Drag handlers for the two resizers
  const startVerticalDrag = React.useCallback((e) => {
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

  const startHorizontalDrag = React.useCallback((e) => {
    e.preventDefault();
    const col = e.currentTarget.parentElement; // .left-col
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

  const [breakpoints, setBreakpoints] = React.useState([]);
  const [boot, setBoot] = React.useState({ progress: "starting", pct: 0 });
  const [running, setRunning] = React.useState(false);
  const [isPlaying, setIsPlaying] = React.useState(false);

  // Apply palette + line-height to root, sync Monaco theme
  React.useEffect(() => {
    document.documentElement.setAttribute("data-palette", tweaks.palette);
    document.documentElement.style.setProperty("--line-height", String(tweaks.lineHeight));
    const fontDef = FONTS.find(f => f.id === tweaks.fontFamily) || FONTS[0];
    document.documentElement.style.setProperty("--mono-font", fontDef.stack);
    setTimeout(reapplyTheme, 16);
  }, [tweaks.palette, tweaks.fontFamily, tweaks.lineHeight]);

  // Boot Pyodide on mount
  React.useEffect(() => {
    let cancelled = false;
    const stages = [
      ["loading runtime", 30],
      ["loading tracer", 70],
      ["ready", 100],
    ];
    NPTTracer.ensurePyodide((msg) => {
      if (cancelled) return;
      const found = stages.find(s => s[0] === msg);
      setBoot({ progress: msg, pct: found ? found[1] : 0 });
    }).then(() => {
      if (!cancelled) {
        setBoot({ progress: "ready", pct: 100 });
        setTimeout(() => setBoot(null), 300);
        // auto-run sample (with the queued input)
        runCode(code, []);
      }
    });
    return () => { cancelled = true; };
  }, []);

  // Run with an explicit list of stdin lines (so callers can append a new
  // line and re-run without racing React state).
  const runCode = React.useCallback(async (c, lines, opts = {}) => {
    setRunning(true);
    setIsPlaying(false);
    try {
      const stdinStr = lines.join("\n") + (lines.length ? "\n" : "");
      const result = await NPTTracer.runTrace(c, stdinStr);
      setTrace(result);
      setInputLines(lines);
      const max = (result.trace?.length || 1) - 1;
      // Default: jump to step 0. Only jump to the end when the caller
      // explicitly asks for it (e.g. after submitting an input line, where
      // we want the user to see the new output immediately).
      setStep(opts.jumpToEnd ? max : 0);
      setFocusId(null);
    } finally {
      setRunning(false);
    }
  }, []);

  // User typed a line at the live prompt. Append + re-run.
  const submitInputLine = React.useCallback((line) => {
    const next = [...inputLines, line];
    runCode(code, next, { jumpToEnd: true });
  }, [code, inputLines, runCode]);

  // Keyboard navigation
  React.useEffect(() => {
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

  // Playback
  React.useEffect(() => {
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
  const curStep = steps[step];
  const prev = step > 0 ? steps[step - 1] : null;
  const lastStep = steps.length ? steps[steps.length - 1] : null;
  // The console asks for input only when (a) we're parked on the final
  // trace step AND (b) that step is a `raw_input` event from run.py.
  const needsInput = step === steps.length - 1 && lastStep?.event === "raw_input";
  const inputPrompt = needsInput ? (lastStep.prompt || "") : "";
  const isDone = step === steps.length - 1 && !needsInput;

  const togglePin = (id) => setPinned(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const toggleBreakpoint = (line) =>
    setBreakpoints(b => b.includes(line) ? b.filter(x => x !== line) : [...b, line]);

  const fontDef = FONTS.find(f => f.id === tweaks.fontFamily) || FONTS[0];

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
        {/* Title bar */}
        <div className="titlebar">
          <div className="traffic"><span/><span/><span/></div>
          <div className="file">main.py</div>
          <span style={{ color: "var(--fg-muted)", fontSize: 11 }}>· python 3.11 · pyodide</span>
          <div className="spacer" />
          <div className="right">
            <button className="btn ghost" onClick={() => { setCode(SAMPLE); runCode(SAMPLE, []); }}>↺ reset</button>
            <button className="btn primary" onClick={() => runCode(code, [])} disabled={running || !!boot}>
              {running ? "tracing…" : "▶ run"}
            </button>
          </div>
        </div>

        {/* Main */}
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
                  pointerStyle={tweaks.pointerStyle}
                  diffIntensity={tweaks.diffIntensity}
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

      {/* Tweaks panel */}
      <TweaksPanel title="Tweaks" right={20} bottom={80}>
        <TweakSection title="Palette">
          <TweakSelect
            label="theme"
            value={tweaks.palette}
            onChange={(v) => setTweak("palette", v)}
            options={PALETTES.map(p => ({ value: p.id, label: p.label }))}
          />
        </TweakSection>
        <TweakSection title="Type">
          <TweakRadio
            label="font"
            value={tweaks.fontFamily}
            onChange={(v) => setTweak("fontFamily", v)}
            options={FONTS.map(f => ({ value: f.id, label: f.id }))}
          />
          <TweakSlider
            label="line height"
            value={tweaks.lineHeight} min={1.2} max={2.0} step={0.05}
            onChange={(v) => setTweak("lineHeight", v)}
          />
        </TweakSection>
        <TweakSection title="Pointers">
          <TweakRadio
            label="style"
            value={tweaks.pointerStyle}
            onChange={(v) => setTweak("pointerStyle", v)}
            options={[
              { value: "arrow", label: "arrows" },
              { value: "inline", label: "inline" },
              { value: "text", label: "text" },
            ]}
          />
        </TweakSection>
        <TweakSection title="Diff highlight">
          <TweakSlider
            label="intensity"
            value={tweaks.diffIntensity} min={0} max={2} step={0.1}
            onChange={(v) => setTweak("diffIntensity", v)}
          />
        </TweakSection>
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
