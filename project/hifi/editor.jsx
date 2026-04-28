// Monaco editor wrapper. Loads via Monaco's AMD loader from CDN.

const MONACO_VERSION = "0.44.0";
const MONACO_BASE = `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min`;

let monacoReady = null;

function ensureMonaco() {
  if (monacoReady) return monacoReady;
  monacoReady = new Promise((resolve) => {
    if (window.monaco) return resolve(window.monaco);
    // load Monaco's AMD require
    const loaderScript = document.createElement("script");
    loaderScript.src = `${MONACO_BASE}/vs/loader.js`;
    loaderScript.onload = () => {
      window.require.config({ paths: { vs: `${MONACO_BASE}/vs` } });
      // Disable Monaco workers entirely — we don't need TS/JS language services
      // for Python, and worker child-imports across origins break in this sandbox.
      // Loss is minor: no background validation. Tokenization still works on main thread.
      window.MonacoEnvironment = {
        getWorker: () => ({
          postMessage: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          terminate: () => {},
          onmessage: null,
          onerror: null,
        }),
        getWorkerUrl: () => {
          // fallback: data: URL with a no-op worker
          return "data:text/javascript;charset=utf-8," + encodeURIComponent("self.onmessage=()=>{};");
        },
      };
      window.require(["vs/editor/editor.main"], () => {
        defineCustomThemes(window.monaco);
        resolve(window.monaco);
      });
    };
    document.head.appendChild(loaderScript);
  });
  return monacoReady;
}

function defineCustomThemes(monaco) {
  // We define one theme that pulls colors from the active CSS palette.
  // Since Monaco theming is static, we re-define the active theme each palette change.
  monaco.editor.defineTheme("npt-dynamic", buildThemeFromCSS());
}

function readVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function buildThemeFromCSS() {
  const colors = {
    "editor.background":            readVar("--bg-input") || "#1a1b26",
    "editor.foreground":            readVar("--fg") || "#c0caf5",
    "editor.lineHighlightBackground": readVar("--bg-elev") || "#1f2335",
    "editor.lineHighlightBorder":   "#00000000",
    "editorLineNumber.foreground":  readVar("--fg-dim") || "#414868",
    "editorLineNumber.activeForeground": readVar("--fg") || "#c0caf5",
    "editorCursor.foreground":      readVar("--accent") || "#7aa2f7",
    "editor.selectionBackground":   readVar("--selection") || "#1f2335",
    "editor.inactiveSelectionBackground": readVar("--bg-elev-2") || "#24283b",
    "editorIndentGuide.background": readVar("--border-soft") || "#20243a",
    "editorIndentGuide.activeBackground": readVar("--border") || "#2a2e44",
    "editorWidget.background":      readVar("--bg-elev") || "#1f2335",
    "editorWidget.border":          readVar("--border") || "#2a2e44",
    "editorGutter.background":      readVar("--bg-input") || "#1a1b26",
    "scrollbarSlider.background":   "#00000044",
    "scrollbarSlider.hoverBackground": "#00000088",
    "scrollbarSlider.activeBackground": "#000000aa",
  };
  const rules = [
    { token: "comment",                 foreground: stripHash(readVar("--syn-comment") || "#565f89"), fontStyle: "italic" },
    { token: "string",                  foreground: stripHash(readVar("--syn-string") || "#9ece6a") },
    { token: "string.escape",           foreground: stripHash(readVar("--syn-string") || "#9ece6a") },
    { token: "number",                  foreground: stripHash(readVar("--syn-number") || "#ff9e64") },
    { token: "keyword",                 foreground: stripHash(readVar("--syn-keyword") || "#bb9af7") },
    { token: "keyword.flow",            foreground: stripHash(readVar("--syn-keyword") || "#bb9af7") },
    { token: "type",                    foreground: stripHash(readVar("--syn-class") || "#e0af68") },
    { token: "type.identifier",         foreground: stripHash(readVar("--syn-class") || "#e0af68") },
    { token: "identifier",              foreground: stripHash(readVar("--fg") || "#c0caf5") },
    { token: "delimiter",               foreground: stripHash(readVar("--fg-soft") || "#a9b1d6") },
    { token: "operator",                foreground: stripHash(readVar("--accent-2") || "#bb9af7") },
    { token: "tag",                     foreground: stripHash(readVar("--accent") || "#7aa2f7") },
    { token: "namespace",               foreground: stripHash(readVar("--syn-class") || "#e0af68") },
  ];
  return { base: "vs-dark", inherit: true, rules, colors };
}

function stripHash(s) { return (s || "").replace(/^#/, ""); }

function reapplyTheme() {
  if (!window.monaco) return;
  window.monaco.editor.defineTheme("npt-dynamic", buildThemeFromCSS());
  window.monaco.editor.setTheme("npt-dynamic");
}

function Editor({ value, onChange, activeLine, breakpoints, onToggleBreakpoint, fontSize = 13, fontFamily }) {
  const hostRef = React.useRef(null);
  const editorRef = React.useRef(null);
  const decorationsRef = React.useRef([]);
  const breakpointsRef = React.useRef(new Set());
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  const onToggleRef = React.useRef(onToggleBreakpoint);
  onToggleRef.current = onToggleBreakpoint;

  // mount
  React.useEffect(() => {
    let disposed = false;
    let editor;
    ensureMonaco().then((monaco) => {
      if (disposed || !hostRef.current) return;
      editor = monaco.editor.create(hostRef.current, {
        value: value ?? "",
        language: "python",
        theme: "npt-dynamic",
        fontFamily: fontFamily || '"JetBrains Mono", "Cascadia Code", "Fira Code", monospace',
        fontSize: fontSize,
        lineNumbers: "on",
        automaticLayout: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        renderLineHighlight: "all",
        glyphMargin: true,
        folding: true,
        tabSize: 4,
        insertSpaces: true,
        padding: { top: 12, bottom: 12 },
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
      });
      editorRef.current = editor;
      editor.onDidChangeModelContent(() => {
        onChangeRef.current?.(editor.getValue());
      });
      editor.onMouseDown((e) => {
        if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
          const line = e.target.position?.lineNumber;
          if (line) onToggleRef.current?.(line);
        }
      });
      // expose for theme reapply
      window.__nptEditor = editor;
    });
    return () => {
      disposed = true;
      if (editorRef.current) editorRef.current.dispose();
    };
  }, []);

  // value sync (only if external)
  React.useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    if (ed.getValue() !== value) ed.setValue(value ?? "");
  }, [value]);

  // font sync
  React.useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.updateOptions({ fontSize, fontFamily: fontFamily || '"JetBrains Mono", monospace' });
  }, [fontSize, fontFamily]);

  // active line decoration
  React.useEffect(() => {
    const ed = editorRef.current;
    if (!ed || !window.monaco) return;
    const ln = activeLine;
    const decos = [];
    if (ln) {
      decos.push({
        range: new window.monaco.Range(ln, 1, ln, 1),
        options: {
          isWholeLine: true,
          className: "npt-active-line",
          glyphMarginClassName: "npt-active-glyph",
          marginClassName: "npt-active-margin",
        },
      });
      ed.revealLineInCenterIfOutsideViewport(ln);
    }
    // breakpoints
    const bps = breakpoints || [];
    for (const b of bps) {
      decos.push({
        range: new window.monaco.Range(b, 1, b, 1),
        options: {
          isWholeLine: false,
          glyphMarginClassName: "npt-breakpoint-glyph",
        },
      });
    }
    decorationsRef.current = ed.deltaDecorations(decorationsRef.current, decos);
  }, [activeLine, breakpoints]);

  return <div ref={hostRef} className="editor-host" />;
}

window.NPTEditor = { Editor, ensureMonaco, reapplyTheme };

// Inject CSS for the active line + breakpoint glyph
const monacoStyles = document.createElement("style");
monacoStyles.textContent = `
  .npt-active-line { background: var(--hl-line) !important; }
  .npt-active-margin { background: var(--hl-line) !important; }
  .npt-active-glyph::before {
    content: "▶";
    color: var(--accent);
    font-size: 11px;
    margin-left: 6px;
    line-height: 1;
  }
  .npt-breakpoint-glyph::before {
    content: "●";
    color: var(--accent-bad);
    font-size: 14px;
    line-height: 1;
    margin-left: 4px;
  }
`;
document.head.appendChild(monacoStyles);
