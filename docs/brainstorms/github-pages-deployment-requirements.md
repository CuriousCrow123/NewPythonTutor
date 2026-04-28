---
date: 2026-04-28
topic: github-pages-deployment
---

# NewPythonTutor — GitHub Pages Deployment

## Summary

Convert the NewPythonTutor prototype into a production-quality static site hosted on GitHub Pages, retaining the full visualization feature set with a settings panel, using a build step for fast loading and CDN-first asset delivery with self-hosted fallback for reliability.

---

## Problem Frame

NewPythonTutor exists as an HTML/CSS/JS prototype built for design iteration — it loads React and Babel from CDN, transpiles JSX in the browser on every page load, and includes design-tool scaffolding (host protocol messages, drag-to-reposition panels) that isn't relevant to end users. The prototype works locally but isn't suitable as a teaching tool students would bookmark and depend on: in-browser Babel compilation is slow and fragile, there's no build pipeline, and it can't be deployed as a static site without manual file juggling.

Students and instructors need a reliable, fast-loading tool they can access at a stable URL. School and corporate networks sometimes block CDN domains, so depending solely on CDNs for large assets (Monaco, Pyodide) creates a silent failure mode for the audience that needs the tool most.

---

## Requirements

**Hosting and deployment**

- R1. The site is hosted on GitHub Pages from the repo `CuriousCrow123/NewPythonTutor` at a stable, publicly accessible URL.
- R2. A build step compiles JSX and bundles assets ahead of time — no in-browser transpilation.
- R3. Large dependencies (Monaco editor, Pyodide runtime) load from CDN by default, with self-hosted copies in the repo as fallback when CDN is unreachable.

**Full feature surface**

- R4. All four visualization tabs are present and functional: frames + heap, force graph, history strip, and inline gutter.
- R5. All seven color themes from the prototype are available.
- R6. The Monaco code editor supports Python syntax highlighting, active-line decoration, and breakpoint glyphs.
- R7. The unified console supports stdout display, inline input prompts when the program calls `input()`, and re-execution with queued stdin lines.
- R8. The timeline provides VCR controls (first, back, play/pause, forward, last), a scrubber with event markers, and keyboard navigation (arrow keys, Home, End, Space).
- R9. Resizable panels (left column width, code/console split) persist their sizes across page reloads.

**Settings panel**

- R10. A settings icon in the titlebar opens a settings panel.
- R11. The settings panel provides controls for: color theme selection, font family, and line height.
- R12. Settings changes apply immediately and persist across page reloads.

**Python execution**

- R13. Python code executes via Pyodide using the existing `run.py` tracer, producing the same trace format the prototype uses.
- R14. The tracer supports `input()` calls — when the program needs input, the trace pauses and the console prompts the user inline.

---

## Acceptance Examples

- AE1. **Covers R3.** Given that `cdn.jsdelivr.net` is experiencing an outage, when a user loads the page, the fallback mechanism detects CDN unreachability within 5 seconds and loads Monaco and Pyodide from self-hosted copies. The tool works normally with a possibly longer initial load.
- AE2. **Covers R10, R11, R12.** Given a user on the site, when they click the settings icon, a panel appears with theme, font, and line-height controls. After switching to "Solarized Dark" and reloading the page, the theme persists.
- AE3. **Covers R7, R14.** Given the sample program containing `input()`, when a user clicks Run and steps to the `raw_input` event, the console shows an inline prompt. After typing a value and pressing Enter, the program re-executes with that input queued and the trace reflects the new output.

---

## Success Criteria

- A student can open the GitHub Pages URL, write or paste Python code, and step through execution with working visualizations — without any local setup.
- The page loads to an interactive state within a reasonable time on a typical broadband connection (Pyodide's ~25MB download is the floor; the build step should not add meaningful overhead beyond that).
- The tool works on networks that block common CDN domains, falling back to self-hosted assets.
- An instructor can rely on the tool being available at the same URL across semesters.

---

## Scope Boundaries

- Shareable URLs (code encoded in URL hash) — deferred to a future version
- Example program presets or dropdown — deferred
- User accounts, saved sessions, or any server-side state
- Mobile or responsive layout — this is a desktop IDE experience
- Progressive Web App or offline support
- Custom domain configuration
- Changes to the Python tracer (`run.py`) or trace format

---

## Key Decisions

- **CDN-first with self-hosted fallback** rather than CDN-only or self-hosted-only: balances fast loading for most users with reliability when the CDN is down or slow. Note: this primarily covers CDN outages, not domain-level filtering by school/corporate firewalls (those networks may block `github.io` too). The rationale is reliability against CDN instability, not network-filtering circumvention.
- **Settings panel is a new component, not a Tweaks panel reskin**: the prototype's Tweaks panel is driven entirely by a host-iframe postMessage protocol (`__activate_edit_mode` / `__deactivate_edit_mode`) that will not exist on a standalone GitHub Pages site. Its persistence also uses postMessage, not localStorage. The production settings panel requires: (1) a new titlebar icon + local state toggle to replace the host-protocol activation, (2) localStorage-based persistence to replace postMessage persistence. This is an architectural replacement, not cosmetic.
- **Full feature set in V1**: all 4 viz tabs and 7 themes ship together rather than incrementally, since they already work in the prototype and cutting them would save little effort while reducing the tool's value.

---

## Dependencies / Assumptions

- GitHub Pages supports the repo size including self-hosted Monaco and Pyodide fallback assets (GitHub Pages has a soft 1GB limit; Pyodide alone is ~25MB compressed, which is well within range).
- Pyodide's CDN (`cdn.jsdelivr.net`) remains available and stable; the self-hosted fallback covers outages or network restrictions.
- The existing `run.py` tracer works correctly under the current Pyodide version (0.25.1) and does not need modification.

---

## Outstanding Questions

### Deferred to Planning

- [Affects R2, R6][Needs research] Which bundler (Vite, esbuild, Rollup, etc.) best fits a project of this shape — static site, JSX, no framework router, large external dependencies loaded at runtime? Key constraint: Monaco editor currently loads via AMD loader (`window.require`) from CDN, which conflicts with most bundlers' module resolution. The bundler choice must accommodate Monaco's loading pattern (either bundling Monaco with a plugin like `vite-plugin-monaco-editor`, or treating it as a runtime external and preserving the AMD approach).
- [Affects R3][Needs research] What's the best fallback mechanism for CDN failure — try/catch on dynamic import, a loader script that tests CDN reachability first, or bundler-level externals with a runtime shim?
- [Affects R1][Technical] GitHub Actions is the deployment source (user has already configured this). Planning should define the workflow file (build on push to main, deploy to GitHub Pages).
