# NewPythonTutor

An interactive Python code visualizer. Write code, run it in the browser via Pyodide, and step through execution with four visualization modes.

## Features

- **Frames + Heap** — call stack and heap objects with reference arrows
- **Force Graph** — heap as a force-directed graph with focus rings
- **History Strip** — pin any object and see every mutation across the trace
- **Inline Gutter** — live variable annotations next to each source line
- Monaco editor with Python syntax, active-line highlight, and breakpoint glyphs
- 7 dark themes (Tokyo Night, VSCode Dark+, VSCode Dark Modern, Zed One Dark, Linear, GitHub Dim, Solarized Dark)
- Settings panel with theme, font family, line height, pointer style, and diff intensity — all persisted to localStorage
- `input()` support with inline console prompts
- CDN-first asset loading with 5-second fallback to self-hosted copies
- Resizable panels with persistent layout

## Getting Started

Requires Node.js 20+.

```sh
npm install
npm run dev
```

Open http://localhost:5173/NewPythonTutor/

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Deployment

Pushes to `main` trigger a GitHub Actions workflow that builds and deploys to GitHub Pages.

Live at: `https://curiouscrow123.github.io/NewPythonTutor/`

## Project Structure

```
src/
  main.jsx                  Entry point
  App.jsx                   App shell and state management
  styles.css                All 7 palettes + component styles
  components/
    Editor.jsx              Monaco editor via @monaco-editor/react
    Console.jsx             Unified stdin/stdout
    Timeline.jsx            VCR controls + scrubber
    SettingsPanel.jsx        Gear-icon settings popover
    viz/
      FramesHeap.jsx        Stack frames + heap cards + SVG arrows
      ForceGraph.jsx        Force-directed object graph
      HistoryStrip.jsx      Per-object mutation history
      InlineGutter.jsx      Code-side value annotations
  lib/
    tracer.js               Pyodide loader + trace runner
    cdn-fallback.js         CDN probe with 5s timeout + fallback
    use-settings.js         localStorage-backed settings hook
    value.jsx               OPT-encoded value rendering helpers
public/
  run.py                    Python tracer (served as static asset)
  vendor/
    monaco/vs/              Self-hosted Monaco 0.44.0 fallback
    pyodide/                Self-hosted Pyodide 0.25.1 fallback
```

## Acknowledgements

Inspired by [Python Tutor](https://pythontutor.com/) and [Live Python Tutor](https://github.com/livinNector/live-py-tutor) by [@livinNector](https://github.com/livinNector).

## Tech Stack

Vite · React · Monaco Editor · Pyodide · GitHub Actions
