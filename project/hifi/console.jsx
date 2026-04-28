// Unified Console — single chronological transcript of stdout + stdin.
// - stdout chunks appear as plain lines
// - input prompts (from the trace's `raw_input` event) appear inline
//   with a blinking cursor; user types, hits Enter, line is appended to
//   the stdin queue, and the program re-runs to produce the next chunk.
// - already-typed-this-session input lines render with an accent prompt glyph (›).
//
// Props:
//   stdout         — string, output captured up to current step (from trace[step].stdout)
//   inputLines     — array of strings: stdin lines the user has supplied so far
//   needsInput     — bool: current step is a `raw_input` event (paused waiting)
//   prompt         — string: prompt arg from `input(prompt)`
//   onSubmitInput  — fn(line): user typed a line and pressed Enter
//   isExceptionStep, exceptionMsg
//   isDone         — bool: reached final step, program complete

function Console({ stdout, inputLines, needsInput, prompt, onSubmitInput,
                   isExceptionStep, exceptionMsg, isDone }) {
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef(null);
  const scrollRef = React.useRef(null);

  // Auto-focus when input is needed
  React.useEffect(() => {
    if (needsInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [needsInput]);

  // Auto-scroll to bottom on new content
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [stdout, needsInput]);

  const submit = () => {
    if (!needsInput) return;
    onSubmitInput?.(draft);
    setDraft("");
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
  };

  return (
    <div className="left-section console-pane" onClick={() => inputRef.current?.focus()}>
      <div className="header">
        <div className="label">
          <div className="dot" style={{ background: "var(--accent-good)" }} />
          console
        </div>
        <div style={{ fontSize: 10, color: "var(--fg-dim)", display: "flex", gap: 8, alignItems: "center" }}>
          {needsInput && <span style={{ color: "var(--accent-warm)" }}>● awaiting input</span>}
          {isDone && !isExceptionStep && <span style={{ color: "var(--accent-good)" }}>○ done</span>}
          {isExceptionStep && <span style={{ color: "var(--accent-bad)" }}>● exception</span>}
          <span>stdin + stdout</span>
        </div>
      </div>

      <div className="console-body" ref={scrollRef}>
        {!stdout && !needsInput && !isExceptionStep && (
          <span className="console-empty">no output yet — click ▶ run, or step forward</span>
        )}

        {stdout && <span className="console-stdout">{stdout}</span>}

        {isExceptionStep && exceptionMsg && (
          <span className="console-error">{(stdout && !stdout.endsWith("\n") ? "\n" : "") + exceptionMsg}</span>
        )}

        {/* Input prompt at the live edge */}
        {needsInput && (
          <span className="console-input-line">
            {prompt && <span className="console-prompt-text">{prompt}</span>}
            <span className="console-prompt-glyph">›</span>
            <input
              ref={inputRef}
              className="console-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              spellCheck={false}
              autoComplete="off"
              placeholder="type and press Enter…"
            />
          </span>
        )}

        {/* Trailing cursor when not waiting on input but still active */}
        {!needsInput && !isDone && !isExceptionStep && stdout && (
          <span className="console-cursor-idle">▍</span>
        )}
      </div>

      {/* Pre-fill drawer: lets users queue lines before running */}
      <div className="console-prefill">
        <span className="console-prefill-label">queue:</span>
        {inputLines.length === 0 && <span className="console-prefill-empty">(none — input() will pause and prompt)</span>}
        {inputLines.map((line, i) => (
          <span key={i} className="console-prefill-chip">{line || "‹empty›"}</span>
        ))}
      </div>
    </div>
  );
}

window.NPTConsole = { Console };
