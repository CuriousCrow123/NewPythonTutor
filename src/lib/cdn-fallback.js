// CDN URLs for Monaco and Pyodide
// Monaco: https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs
// Pyodide: https://cdn.jsdelivr.net/pyodide/v0.25.1/full/

const MONACO_CDN = "https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs";
const PYODIDE_CDN = "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/";

let monacoPathCache = null;
let pyodideUrlCache = null;

async function probeCDN(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { method: "HEAD", signal: controller.signal, mode: "cors" });
    clearTimeout(timer);
    return resp.ok;
  } catch {
    clearTimeout(timer);
    return false;
  }
}

export async function getMonacoVsPath() {
  if (monacoPathCache !== null) return monacoPathCache;
  const ok = await probeCDN(`${MONACO_CDN}/loader.js`);
  monacoPathCache = ok ? MONACO_CDN : `${import.meta.env.BASE_URL}vendor/monaco/vs`;
  return monacoPathCache;
}

export async function getPyodideBaseURL() {
  if (pyodideUrlCache !== null) return pyodideUrlCache;
  const ok = await probeCDN(`${PYODIDE_CDN}pyodide.mjs`);
  pyodideUrlCache = ok ? PYODIDE_CDN : `${import.meta.env.BASE_URL}vendor/pyodide/`;
  return pyodideUrlCache;
}
