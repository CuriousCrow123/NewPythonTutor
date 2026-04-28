---
title: "feat: Deploy NewPythonTutor to GitHub Pages"
type: feat
status: active
date: 2026-04-28
origin: docs/brainstorms/github-pages-deployment-requirements.md
---

# feat: Deploy NewPythonTutor to GitHub Pages

## Summary

Convert the `project/hifi/` prototype into a Vite-built React app with ES modules, `@monaco-editor/react` for the editor, CDN-first asset loading with a 5-second fallback probe, a new localStorage-backed settings panel, and GitHub Actions deployment to `CuriousCrow123/NewPythonTutor` on GitHub Pages.

---

## Problem Frame

The prototype is a design-iteration artifact that loads Babel in-browser and communicates via window globals and host-iframe postMessage. It works locally but can't be deployed as a reliable teaching tool. (See origin: `docs/brainstorms/github-pages-deployment-requirements.md`)

---

## Requirements

- R1. Site hosted on GitHub Pages from `CuriousCrow123/NewPythonTutor`
- R2. Build step compiles JSX ahead of time — no in-browser transpilation
- R3. CDN-first with self-hosted fallback (5s timeout detection)
- R4. All four viz tabs functional
- R5. All seven color themes
- R6. Monaco editor with Python syntax, active-line, breakpoints
- R7. Unified console with stdout, inline input, re-execution
- R8. Timeline with VCR, scrubber, keyboard nav
- R9. Resizable panels persist sizes
- R10. Settings icon in titlebar opens settings panel
- R11. Settings panel: theme, font family, line height, pointer style (arrow/inline/text), diff intensity
- R12. Settings persist across reloads (localStorage)
- R13. Pyodide + run.py tracer, same trace format
- R14. input() support with inline prompts

**Origin acceptance examples:** AE1 (R3 — CDN fallback within 5s), AE2 (R10-R12 — settings persist), AE3 (R7, R14 — input() flow)

---

## Scope Boundaries

- Shareable URLs — deferred
- Example presets — deferred
- No accounts/sessions/server state
- No mobile/responsive
- No PWA/offline
- No custom domain
- No changes to `run.py` or trace format
- No Pyodide version upgrade
- No CSS preprocessor migration
- No React version upgrade

### Deferred to Follow-Up Work

- Git LFS for vendor assets: revisit if repo size becomes problematic
- Shareable URLs via URL hash encoding: future version

---

## Context & Research

### Relevant Code and Patterns

- `project/hifi/` — canonical prototype (3,686 lines across 12 source files + CSS + run.py)
- Component communication: window globals (`window.NPTEditor`, `window.NPTTimeline`, etc.)
- Monaco: loaded via AMD `vs/loader.js` from CDN, custom theme built from CSS vars at runtime
- Pyodide: loaded via `import()` from CDN, `run.py` fetched and written to Pyodide FS
- Palette switching: `document.documentElement.setAttribute("data-palette", ...)`
- Panel persistence: `localStorage` keys `npt-leftFrac`, `npt-codeFrac`
- TweaksPanel: entirely host-protocol-driven (postMessage), not reusable

### External References

- Vite static deploy guide: official Vite docs
- `@monaco-editor/react` (suren-atoyan): wraps Monaco CDN loading in React lifecycle
- Pyodide docs: recommends CDN loading, `/* @vite-ignore */` for dynamic imports
- GitHub Actions `deploy-pages@v5` workflow pattern

---

## Key Technical Decisions

- **Vite with `@vitejs/plugin-react`**: simplest bundler for static-site JSX with no router. Handles JSX compilation, dev server with HMR, and production builds. `base: '/NewPythonTutor/'` for GitHub Pages subpath.
- **`@monaco-editor/react` instead of raw AMD loader**: wraps the same CDN pattern in a React component, eliminates manual script injection, provides `onMount` callback for custom themes and decorations. No need for `vite-plugin-monaco-editor` or worker configuration.
- **Pyodide stays as runtime CDN load**: too large to bundle (~25MB). Dynamic `import(/* @vite-ignore */ url)` tells Vite to leave it alone. `run.py` served from `public/` as a static asset.
- **CDN fallback via HEAD-request probe with 5s timeout**: `probeCDN()` fires a `HEAD` request with `AbortController` timeout. Fast failure detection vs. 30-120s browser timeout on silent packet drops. Falls back to `public/vendor/` assets.
- **Settings panel is a new component**: `useState` + `localStorage` for open/close state and preference persistence. Replaces TweaksPanel's postMessage protocol entirely. Gear icon in titlebar.
- **Font options carried from prototype**: JetBrains Mono, Fira Code, Cascadia Code, SF Mono (the `FONTS` array in `main.jsx`).

---

## Open Questions

### Resolved During Planning

- **Bundler choice**: Vite — handles JSX, good static-site support, Monaco works via `@monaco-editor/react` (CDN external), Pyodide via `@vite-ignore` dynamic import
- **Monaco integration**: `@monaco-editor/react` — same CDN pattern as prototype, no worker config needed
- **Fallback mechanism**: HEAD probe with 5s timeout — fast detection, falls back to self-hosted assets in `public/vendor/`

### Deferred to Implementation

- Exact Pyodide files needed for self-hosted fallback — download and verify which subset of the distribution is required
- Whether Monaco workers should stay disabled or load from CDN — test both and pick the simpler path
- Final settings panel visual design — follow prototype's Tweaks panel styling as starting point

---

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification.*

```
src/
  main.jsx            -- React entry point, renders <App />
  App.jsx             -- app shell, state management (from prototype's main.jsx)
  components/
    Editor.jsx        -- wraps @monaco-editor/react, custom themes, decorations
    Console.jsx       -- unified stdin/stdout
    Timeline.jsx      -- VCR + scrubber
    SettingsPanel.jsx  -- NEW: gear icon toggle, localStorage persistence
    viz/
      FramesHeap.jsx
      ForceGraph.jsx
      HistoryStrip.jsx
      InlineGutter.jsx
  lib/
    tracer.js         -- Pyodide loader + trace runner (from prototype's tracer.js)
    cdn-fallback.js   -- probeCDN utility, getMonacoVsPath, getPyodideBaseURL
    value.js          -- OPT-encoded value helpers (from prototype's value.jsx)
    use-settings.js   -- NEW: localStorage-backed settings hook
  styles.css          -- all 7 palettes (from prototype, unchanged)
  index.html          -- minimal shell, <div id="root">

public/
  run.py              -- served as static asset, fetched by tracer at runtime
  vendor/
    monaco/vs/        -- self-hosted Monaco fallback
    pyodide/          -- self-hosted Pyodide fallback (core files only)
```

---

## Implementation Units

- U1. **Project scaffold**

**Goal:** Initialize git repo with Vite project structure, install dependencies, verify dev server starts.

**Requirements:** R1, R2

**Dependencies:** None

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `src/main.jsx` (minimal React mount)
- Create: `.gitignore`
- Create: `.github/workflows/deploy.yml`

**Approach:**
- `npm create vite@latest` pattern but manual setup (no template scaffolding over existing files)
- Install: `vite`, `@vitejs/plugin-react`, `react`, `react-dom`, `@monaco-editor/react`
- `base: '/NewPythonTutor/'` in Vite config
- GitHub Actions workflow: checkout → setup-node → npm ci → npm run build → configure-pages → upload-pages-artifact → deploy-pages
- `.gitignore`: node_modules, dist, .DS_Store

**Patterns to follow:**
- Vite official static deploy workflow
- Standard React project structure

**Test scenarios:**
- Happy path: `npm run dev` starts dev server, `npm run build` produces `dist/` with `index.html`
- Happy path: `dist/` contains expected structure after build

**Verification:**
- Dev server runs and shows a basic React app
- `npm run build` succeeds with no errors
- GitHub Actions workflow file is valid YAML

---

- U2. **Convert prototype to ES modules**

**Goal:** Port all 10 JSX components from `project/hifi/` to `src/` as ES modules with proper imports/exports.

**Requirements:** R2, R4-R9, R13-R14

**Dependencies:** U1

**Files:**
- Create: `src/App.jsx` (from `project/hifi/main.jsx`)
- Create: `src/components/Editor.jsx` (from `project/hifi/editor.jsx`)
- Create: `src/components/Console.jsx` (from `project/hifi/console.jsx`)
- Create: `src/components/Timeline.jsx` (from `project/hifi/timeline.jsx`)
- Create: `src/components/viz/FramesHeap.jsx` (from `project/hifi/viz-frames-heap.jsx`)
- Create: `src/components/viz/ForceGraph.jsx` (from `project/hifi/viz-force-graph.jsx`)
- Create: `src/components/viz/HistoryStrip.jsx` (from `project/hifi/viz-history.jsx`)
- Create: `src/components/viz/InlineGutter.jsx` (from `project/hifi/viz-inline.jsx`)
- Create: `src/lib/value.js` (from `project/hifi/value.jsx`)
- Create: `src/lib/tracer.js` (from `project/hifi/tracer.js`)
- Create: `src/styles.css` (from `project/hifi/styles.css`)
- Copy: `public/run.py` (from `project/hifi/run.py`)
- Modify: `src/main.jsx` (import App, mount to root)
- Modify: `index.html` (add font links, no script tags beyond Vite entry)

**Approach:**
- Replace every `window.NPTFoo = { ... }` with named exports
- Replace every `const { X } = window.NPTFoo` with named imports
- Add `import React from 'react'` or configure JSX automatic runtime in Vite config (prefer automatic runtime — no explicit React imports needed)
- Drop `io.jsx` (dead code — superseded by Console)
- Drop all `<script type="text/babel">` tags from index.html
- Preserve the component dependency graph: value.js has no deps, tracer.js has no deps, all viz components import from value.js
- `run.py` goes to `public/` so it's served as-is at `/NewPythonTutor/run.py`
- **Important:** the prototype's `fetch('./run.py')` in tracer.js must change to `` fetch(`${import.meta.env.BASE_URL}run.py`) `` — relative URLs in bundled JS resolve against the chunk path, not the page root
- Monaco decorator CSS (`.npt-active-line`, `.npt-active-glyph::before`, `.npt-breakpoint-glyph::before`) currently injected via `document.createElement('style')` in editor.jsx — move these rules to `styles.css` during conversion
- CSS imports: `import './styles.css'` in main.jsx

**Patterns to follow:**
- Existing component structure in `project/hifi/` (same logic, new import/export syntax)
- Vite automatic JSX runtime (`react()` plugin handles this)

**Test scenarios:**
- Happy path: dev server renders the app with editor, console, timeline, and all 4 viz tabs
- Happy path: Python code execution works (Pyodide loads, tracer produces trace)
- Edge case: all 7 palettes switch correctly via data-palette attribute
- Integration: typing code in editor → clicking Run → trace populates timeline and viz pane
- Covers AE3. Integration: program with `input()` call → Run → trace pauses at `raw_input` event → type value in console → program re-executes with queued input and trace reflects new output

**Verification:**
- App renders identically to the prototype in dev mode
- No console errors related to missing imports or undefined references
- The full execution flow works: write code → Run → step through trace

---

- U3. **Monaco editor integration via @monaco-editor/react**

**Goal:** Replace the manual AMD loader pattern with `@monaco-editor/react`, preserving custom themes, active-line decorations, and breakpoint glyphs.

**Requirements:** R6

**Dependencies:** U2

**Files:**
- Modify: `src/components/Editor.jsx`

**Approach:**
- Replace the entire AMD loader setup (dynamic script tag, `window.require`, `MonacoEnvironment` stub) with `@monaco-editor/react`'s `<Editor>` component
- Use `onMount(editor, monaco)` callback to:
  - Define the custom `npt-dynamic` theme via `buildThemeFromCSS()` (same logic as prototype)
  - Set up glyph margin click handler for breakpoints
  - Set up active-line and breakpoint decorations
- Expose `reapplyTheme()` that re-calls `monaco.editor.defineTheme` + `setTheme` (same pattern)
- `loader.config({ paths: { vs: monacoVsPath } })` — wired to CDN fallback in U4
- Keep font/fontSize/fontFamily props flowing from parent

**Patterns to follow:**
- Prototype's `buildThemeFromCSS()` and `reapplyTheme()` functions (same logic, ported)
- Prototype's decoration patterns for active line and breakpoints
- `@monaco-editor/react` onMount callback pattern

**Test scenarios:**
- Happy path: editor renders with Python syntax highlighting
- Happy path: typing updates the editor value and parent state
- Happy path: active line decorates correctly when stepping through trace
- Happy path: clicking glyph margin toggles breakpoint marker
- Edge case: switching palette re-applies Monaco theme without editor remount
- Edge case: changing font family in settings updates editor font

**Verification:**
- Monaco loads from CDN and renders Python-highlighted code
- Custom theme matches the active CSS palette's colors
- All decorator behaviors (active line arrow, breakpoint dot) work as in prototype

---

- U4. **CDN fallback loader**

**Goal:** Implement `probeCDN` utility and wire it into Monaco and Pyodide loading so both fall back to self-hosted assets within 5 seconds.

**Requirements:** R3

**Dependencies:** U2, U3

**Files:**
- Create: `src/lib/cdn-fallback.js`
- Modify: `src/components/Editor.jsx` (configure Monaco loader with fallback path)
- Modify: `src/lib/tracer.js` (use fallback-resolved Pyodide URL)

**Approach:**
- `probeCDN(url, timeoutMs = 5000)`: fires `HEAD` request with `AbortController`, returns `true`/`false`
- `getMonacoVsPath()`: probes `cdn.jsdelivr.net/.../vs/loader.js`, returns CDN path or `${import.meta.env.BASE_URL}vendor/monaco/vs`
- `getPyodideBaseURL()`: probes `cdn.jsdelivr.net/pyodide/.../pyodide.mjs`, returns CDN URL or `${import.meta.env.BASE_URL}vendor/pyodide`
- Both functions cache their result (run once per page load)
- **Secondary fallback:** if the actual asset load (import or script load) fails after a successful probe, catch the error and retry with the self-hosted fallback path. The probe is an optimization for fast detection, not a guarantee — the actual load must also have a try/catch fallback
- Monaco: call `getMonacoVsPath()` before `loader.config()` in Editor initialization
- Pyodide: call `getPyodideBaseURL()` in `ensurePyodide()` before the dynamic import
- Boot overlay states during probe: show existing boot overlay with "resolving asset sources…" during the probe phase. If probe times out or fails, update status to "loading from local copy…" before fallback load begins. If both CDN and self-hosted fail, show error state in boot overlay

**Patterns to follow:**
- AbortController timeout pattern (standard web API)
- `import.meta.env.BASE_URL` for Vite base-path awareness

**Test scenarios:**
- Covers AE1. Happy path: when CDN is reachable, assets load from CDN (no fallback triggered)
- Covers AE1. Error path: when CDN HEAD request times out (5s), falls back to self-hosted path
- Covers AE1. Error path: when CDN HEAD request returns non-200, falls back to self-hosted path
- Edge case: fallback path resolves correctly with Vite's `base` path prefix (`/NewPythonTutor/vendor/...`)
- Edge case: probe result is cached — second call returns immediately without re-probing
- Error path: HEAD probe succeeds but actual asset load fails → falls back to self-hosted path (secondary fallback)

**Verification:**
- App loads successfully when CDN is available (normal path)
- Can simulate CDN failure by blocking the CDN domain in browser DevTools → assets load from vendor/

---

- U5. **Settings panel**

**Goal:** Build a new settings panel component with gear icon trigger, theme/font/line-height/pointer-style/diff-intensity controls, and localStorage persistence.

**Requirements:** R10, R11, R12

**Dependencies:** U2

**Files:**
- Create: `src/components/SettingsPanel.jsx`
- Create: `src/lib/use-settings.js`
- Modify: `src/App.jsx` (add gear icon to titlebar, wire settings state)

**Approach:**
- `useSettings(defaults)` hook: reads from localStorage on mount, writes on change, returns `[settings, setSetting]`
- `SettingsPanel` component: positioned as a popover anchored below the gear icon, closes on click-outside or Escape
- Controls:
  - Theme: dropdown/select with all 7 palette names (Tokyo Night, VSCode Dark+, VSCode Dark Modern, Zed One Dark, Linear, GitHub Dim, Solarized Dark)
  - Font: segmented radio (JetBrains Mono, Fira Code, Cascadia Code, SF Mono)
  - Line height: slider (min 1.2, max 2.0, step 0.05)
  - Pointer style: segmented radio (arrow, inline, text) — controls how references render in frames+heap viz
  - Diff intensity: slider (min 0, max 2, step 0.1) — controls mutation highlight opacity
- Apply settings immediately: palette via `data-palette` attribute, font/line-height via CSS custom properties, pointer style + diff intensity passed as props to FramesHeap, Monaco theme via `reapplyTheme()`
- Persist to localStorage key `npt-settings`
- Style the panel using the same `--bg-elev`, `--border`, `--fg` CSS variables as the rest of the app (dark theme aware)

**Patterns to follow:**
- Prototype's `PALETTES` and `FONTS` arrays from `main.jsx`
- Prototype's `TweakSelect` and `TweakRadio` control styles (adapted for dark theme)
- Existing localStorage pattern from panel sizes (`npt-leftFrac`, `npt-codeFrac`)

**Test scenarios:**
- Covers AE2. Happy path: clicking gear icon opens panel with theme, font, line-height controls
- Covers AE2. Happy path: selecting "Solarized Dark" immediately changes the palette
- Covers AE2. Happy path: reloading page preserves the selected theme
- Happy path: pressing Escape closes the panel
- Happy path: clicking outside the panel closes it
- Edge case: localStorage unavailable (private browsing) — falls back to defaults, no crash
- Edge case: corrupted localStorage value — falls back to defaults gracefully

**Verification:**
- Settings panel opens/closes from gear icon
- All 7 themes apply correctly
- All 4 font options apply to editor and mono-font elements
- Settings survive page reload

---

- U6. **Self-hosted vendor assets**

**Goal:** Download and place Monaco and Pyodide fallback files in `public/vendor/`.

**Requirements:** R3

**Dependencies:** U1

**Files:**
- Create: `public/vendor/monaco/vs/` (copy of Monaco editor min/vs from CDN)
- Create: `public/vendor/pyodide/` (core Pyodide files: pyodide.mjs, pyodide.asm.wasm, pyodide_py.tar, pyodide-lock.json, packages.json — exact file list to be validated during implementation)

**Approach:**
- Download Monaco 0.44.0 min/vs directory (the loader + editor core, ~3MB compressed)
- Download Pyodide 0.25.1 core files (not the full distribution — only files needed for basic execution without extra packages). Validate the file list by testing a minimal Pyodide boot + sample program execution from the self-hosted path
- Document the CDN URLs used for each asset in a comment in `cdn-fallback.js` (for future version bumps)
- Add `public/vendor/` to the repo (accept the size increase — Pyodide wasm is ~7MB, total ~12MB)

**Patterns to follow:**
- Pyodide CDN structure at `cdn.jsdelivr.net/pyodide/v0.25.1/full/`
- Monaco CDN structure at `cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs/`

**Test scenarios:**
- Happy path: `public/vendor/monaco/vs/loader.js` exists and is valid JavaScript
- Happy path: `public/vendor/pyodide/pyodide.mjs` exists and is loadable
- Integration: with CDN blocked, app loads Monaco and Pyodide from vendor/ paths

**Verification:**
- `npm run build` includes vendor files in `dist/vendor/`
- Vendor files are accessible at `/NewPythonTutor/vendor/monaco/vs/loader.js` and `/NewPythonTutor/vendor/pyodide/pyodide.mjs` after deploy

---

- U7. **GitHub Actions deployment**

**Goal:** Verify the deployment pipeline works end-to-end on the actual repo.

**Requirements:** R1

**Dependencies:** U1, U2, U3, U4, U5, U6

**Files:**
- Modify: `.github/workflows/deploy.yml` (if adjustments needed after testing)

**Approach:**
- Push to `main` branch on `CuriousCrow123/NewPythonTutor`
- Verify GitHub Actions runs the workflow successfully
- Verify the site is accessible at `https://curiouscrow123.github.io/NewPythonTutor/`
- Verify all assets load correctly (check network tab for 404s)
- Verify `base` path is correct (all relative URLs resolve)

**Test scenarios:**
- Happy path: push to main triggers workflow, site deploys within ~2 minutes
- Happy path: deployed site loads at the GitHub Pages URL
- Edge case: asset paths with `base` prefix resolve correctly (no 404s on JS/CSS/vendor files)
- Edge case: `run.py` is accessible at the expected path for Pyodide fetch

**Verification:**
- Site live at `https://curiouscrow123.github.io/NewPythonTutor/`
- Full execution flow works on the deployed site (write code → Run → step through)
- No 404 errors in browser console or network tab

---

## System-Wide Impact

- **Interaction graph:** Settings changes trigger Monaco theme reapply + CSS var updates. Palette attribute change cascades to all components via CSS custom properties. Editor font/size changes require Monaco `updateOptions` call.
- **Error propagation:** Pyodide load failure → boot overlay shows error state (existing pattern in prototype). CDN fallback failure → try self-hosted → if both fail, show error in boot overlay.
- **State lifecycle risks:** Settings in localStorage could be stale after a version bump introduces new palettes — use a version key or graceful fallback to defaults.
- **Unchanged invariants:** The trace format, `run.py` behavior, and all visualization logic (frames/heap, force graph, history, inline) remain identical to the prototype. Only the loading/compilation infrastructure changes.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| Monaco `@monaco-editor/react` doesn't support all current custom theme features | The `onMount` callback provides raw `editor`/`monaco` objects — same API as current approach. Risk is low. |
| Self-hosted Pyodide files are incomplete (missing a required file) | Test the fallback path early in U6. The download script should validate the file list. |
| `base` path mismatch causes 404s on deploy | Set `base: '/NewPythonTutor/'` in Vite config. Test with `npm run preview` before deploying. |
| Repo size grows ~12MB from vendor assets | Acceptable for GitHub Pages. Can move to Git LFS or build-time download later if needed. |
| `/* @vite-ignore */` Pyodide import causes build warnings | Expected and safe — suppress with Vite config if noisy. |

---

## Sources & References

- **Origin document:** [github-pages-deployment-requirements.md](docs/brainstorms/github-pages-deployment-requirements.md)
- Related code: `project/hifi/` (canonical prototype)
- External: Vite static deploy docs, @monaco-editor/react docs, Pyodide bundler docs
