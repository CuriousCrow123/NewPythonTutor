import { useRef, useEffect, useImperativeHandle, forwardRef } from "react";
import MonacoEditor, { loader } from "@monaco-editor/react";
import { getMonacoVsPath } from "../lib/cdn-fallback";

let monacoInstance = null;
let loaderConfigured = false;

async function configureMonacoLoader() {
  if (loaderConfigured) return;
  loaderConfigured = true;
  const vsPath = await getMonacoVsPath();
  loader.config({ paths: { vs: vsPath } });
}

function readVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function stripHash(s) { return (s || "").replace(/^#/, ""); }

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

export function reapplyTheme() {
  if (!monacoInstance) return;
  monacoInstance.editor.defineTheme("npt-dynamic", buildThemeFromCSS());
  monacoInstance.editor.setTheme("npt-dynamic");
}

configureMonacoLoader();

export const Editor = forwardRef(function Editor({ value, onChange, activeLine, prevLine, breakpoints, onToggleBreakpoint, fontSize = 13, fontFamily }, ref) {
  const editorRef = useRef(null);
  const decorationsRef = useRef([]);
  const flashRef = useRef([]);

  useImperativeHandle(ref, () => ({
    revealLine(line) {
      const ed = editorRef.current;
      if (!ed || !monacoInstance || !line) return;
      ed.revealLineInCenterIfOutsideViewport(line);
      const decos = [{
        range: new monacoInstance.Range(line, 1, line, 1),
        options: { isWholeLine: true, className: "npt-flash-line" },
      }];
      flashRef.current = ed.deltaDecorations(flashRef.current, decos);
      setTimeout(() => {
        flashRef.current = ed.deltaDecorations(flashRef.current, []);
      }, 1500);
    },
  }), []);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onToggleRef = useRef(onToggleBreakpoint);
  onToggleRef.current = onToggleBreakpoint;

  const handleMount = (editor, monaco) => {
    monacoInstance = monaco;
    editorRef.current = editor;

    monaco.editor.defineTheme("npt-dynamic", buildThemeFromCSS());
    monaco.editor.setTheme("npt-dynamic");

    editor.onDidChangeModelContent(() => {
      onChangeRef.current?.(editor.getValue());
    });

    editor.onMouseDown((e) => {
      if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
        const line = e.target.position?.lineNumber;
        if (line) onToggleRef.current?.(line);
      }
    });
  };

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    if (ed.getValue() !== value) ed.setValue(value ?? "");
  }, [value]);

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.updateOptions({ fontSize, fontFamily: fontFamily || '"JetBrains Mono", monospace' });
  }, [fontSize, fontFamily]);

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed || !monacoInstance) return;
    const ln = activeLine;
    const decos = [];
    if (prevLine && prevLine !== ln) {
      decos.push({
        range: new monacoInstance.Range(prevLine, 1, prevLine, 1),
        options: {
          isWholeLine: true,
          className: "npt-executed-line",
          marginClassName: "npt-executed-margin",
        },
      });
    }
    if (ln) {
      decos.push({
        range: new monacoInstance.Range(ln, 1, ln, 1),
        options: {
          isWholeLine: true,
          className: "npt-active-line",
          glyphMarginClassName: "npt-active-glyph",
          marginClassName: "npt-active-margin",
        },
      });
      ed.revealLineInCenterIfOutsideViewport(ln);
    }
    const bps = breakpoints || [];
    for (const b of bps) {
      decos.push({
        range: new monacoInstance.Range(b, 1, b, 1),
        options: {
          isWholeLine: false,
          glyphMarginClassName: "npt-breakpoint-glyph",
        },
      });
    }
    decorationsRef.current = ed.deltaDecorations(decorationsRef.current, decos);
  }, [activeLine, prevLine, breakpoints]);

  return (
    <MonacoEditor
      defaultLanguage="python"
      theme="npt-dynamic"
      value={value}
      onMount={handleMount}
      options={{
        fontFamily: fontFamily || '"JetBrains Mono", "Cascadia Code", "Fira Code", monospace',
        fontSize,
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
      }}
    />
  );
});
