// IO panes: stdin (editable) + stdout (read-only, shows captured output up to current step)

function StdinPane({ value, onChange }) {
  return (
    <div className="left-section io-pane">
      <div className="header">
        <div className="label">
          <div className="dot" style={{ background: "var(--accent-warm)" }} />
          stdin
        </div>
        <div style={{ fontSize: 10, color: "var(--fg-dim)" }}>
          editable · one line per input()
        </div>
      </div>
      <textarea
        className="io-content"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="enter input lines here, one per line…"
        spellCheck={false}
      />
    </div>
  );
}

function StdoutPane({ stdout, isExceptionStep, exceptionMsg }) {
  // stdout already reflects "output so far" as of the current step (it's what the trace step recorded)
  return (
    <div className="left-section io-pane stdout">
      <div className="header">
        <div className="label">
          <div className="dot" style={{ background: "var(--accent-good)" }} />
          stdout
        </div>
        <div style={{ fontSize: 10, color: "var(--fg-dim)" }}>
          output so far
        </div>
      </div>
      <div className="io-content" style={{ overflow: "auto" }}>
        {stdout || <span style={{ color: "var(--fg-dim)", fontStyle: "italic" }}>no output yet</span>}
        {isExceptionStep && exceptionMsg && (
          <span style={{ color: "var(--accent-bad)" }}>{"\n" + exceptionMsg}</span>
        )}
      </div>
    </div>
  );
}

window.NPTIO = { StdinPane, StdoutPane };
