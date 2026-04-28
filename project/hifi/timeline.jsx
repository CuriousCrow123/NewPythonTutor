// Timeline scrubber — master clock. VCR controls + range slider with event markers.

function Timeline({ steps, current, onChange, onStep, isPlaying, onPlayPause, playbackRate = 1, onRateChange }) {
  const total = steps?.length || 0;
  const ev = steps?.[current];

  const pct = total > 0 ? (current / Math.max(1, total - 1)) * 100 : 0;

  const handleSlider = (e) => onChange?.(parseInt(e.target.value, 10));

  return (
    <div className="timeline">
      <div className="vcr">
        <button className="btn icon" title="first (Home)" onClick={() => onChange?.(0)} disabled={current === 0}>⏮</button>
        <button className="btn icon" title="back (←)" onClick={() => onStep?.(-1)} disabled={current === 0}>◀</button>
        <button className={"btn icon play"} title={isPlaying ? "pause (Space)" : "play (Space)"} onClick={onPlayPause}>
          {isPlaying ? "❚❚" : "▶"}
        </button>
        <button className="btn icon" title="forward (→)" onClick={() => onStep?.(1)} disabled={current >= total - 1}>▶</button>
        <button className="btn icon" title="last (End)" onClick={() => onChange?.(total - 1)} disabled={current >= total - 1}>⏭</button>
      </div>
      <div className="scrubber">
        <div className="track" />
        <div className="fill" style={{ width: `calc((100% - 20px) * ${pct / 100})` }} />
        <div className="markers">
          {steps?.map((s, i) => {
            const cls = "marker event-" + (s.event || "step");
            if (s.event === "step_line") return null;
            return <div key={i} className={cls} style={{ left: `${(i / Math.max(1, total - 1)) * 100}%` }} />;
          })}
        </div>
        <div className="playhead" style={{ left: `calc(10px + (100% - 20px) * ${pct / 100})` }} />
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={current}
          onChange={handleSlider}
          step={1}
        />
      </div>
      <div className="status">
        <div><span className="step-num">{current + 1}</span>/{total}{ev?.line ? ` · L${ev.line}` : ""}</div>
        <div style={{ fontSize: 10, marginTop: 2 }}>
          {describeEvent(ev)}
        </div>
      </div>
    </div>
  );
}

function describeEvent(ev) {
  if (!ev) return "—";
  switch (ev.event) {
    case "call":      return `→ ${ev.func_name || ""}() called`;
    case "return":    return `← ${ev.func_name || ""}() returned`;
    case "exception": return "⚠ exception";
    case "uncaught_exception": return "⚠ runtime error";
    case "raw_input": return "⏸ awaiting input";
    case "step_line": return `${ev.func_name || "<module>"}`;
    default:          return ev.event || "";
  }
}

window.NPTTimeline = { Timeline };
