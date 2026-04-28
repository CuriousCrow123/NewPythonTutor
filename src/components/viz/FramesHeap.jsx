import { useState, useCallback, useRef, useMemo, useEffect, useLayoutEffect } from "react";
import { ValueInline, HeapInlineValue, isRef, refId, labelForObj, primText, isFauxPrim } from "../../lib/value";

const COLLAPSED_W = "32px";

function usePersistedFrac(key, def, min = 0.1, max = 0.9) {
  const [val, setVal] = useState(() => {
    const v = parseFloat(localStorage.getItem(key));
    return Number.isFinite(v) && v > min && v < max ? v : def;
  });
  useEffect(() => { localStorage.setItem(key, String(val)); }, [key, val]);
  return [val, setVal];
}

function useDrag(setFrac, containerRef) {
  return useCallback((e) => {
    e.preventDefault();
    const container = containerRef.current || e.currentTarget.parentElement;
    const rect = container.getBoundingClientRect();
    const onMove = (ev) => {
      const x = ev.clientX - rect.left;
      setFrac(Math.max(0.1, Math.min(0.9, x / rect.width)));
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
  }, [setFrac, containerRef]);
}

export function FramesHeap({ step, prevStep, focusId, setFocusId, pointerStyle, diffIntensity,
                             trace, currentStep, onRevealLine, onAllCollapsed }) {
  const containerRef = useRef(null);
  const [div1, setDiv1] = usePersistedFrac("npt-div1", 0.3);
  const [div2, setDiv2] = usePersistedFrac("npt-div2", 0.65);

  const [collapsed, setCollapsed] = useState({ frames: false, heap: false, history: false });
  const [showInternals, setShowInternals] = useState(false);
  const toggle = (col) => setCollapsed(p => {
    const next = { ...p, [col]: !p[col] };
    onAllCollapsed?.(next.frames && next.heap && next.history);
    return next;
  });

  const startDrag1 = useCallback((e) => {
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    const onMove = (ev) => {
      const frac = (ev.clientX - rect.left) / rect.width;
      setDiv1(Math.max(0.1, Math.min(div2 - 0.1, frac)));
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
  }, [div2, setDiv1]);

  const startDrag2 = useCallback((e) => {
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    const onMove = (ev) => {
      const frac = (ev.clientX - rect.left) / rect.width;
      setDiv2(Math.max(div1 + 0.1, Math.min(0.9, frac)));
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
  }, [div1, setDiv2]);

  const allIds = useMemo(() => {
    const m = new Map();
    if (!trace) return m;
    trace.forEach((s, i) => {
      const heap = s.heap || {};
      for (const id of Object.keys(heap)) {
        if (!m.has(id)) m.set(id, { firstStep: i, label: labelForObj(heap[id], id) });
      }
    });
    return m;
  }, [trace]);

  useEffect(() => {
    if (!focusId || !allIds.has(focusId)) return;
    if (allIds.get(focusId).firstStep > currentStep) setFocusId?.(null);
  }, [currentStep, focusId, allIds, setFocusId]);

  const historyEvents = useMemo(() => {
    if (!focusId) return [];
    return collectHistory(trace, focusId).filter(e => e.step <= currentStep);
  }, [trace, focusId, currentStep]);

  if (!step) return <div style={{ padding: 20, color: "var(--fg-muted)" }}>no trace</div>;

  const setFocusAndReveal = (id) => {
    setFocusId?.(id);
    if (id == null) return;
    requestAnimationFrame(() => {
      const target = document.querySelector(`[data-ref-to="${CSS.escape(String(id))}"]`);
      if (target) {
        const col = target.closest(".heap-col");
        if (col) {
          const tRect = target.getBoundingClientRect();
          const cRect = col.getBoundingClientRect();
          col.scrollBy({ top: tRect.top - cRect.top - 12, behavior: "smooth" });
        }
      }
    });
  };

  const stack = step.stack_to_render || [];
  const heap = step.heap || {};
  const globals = step.globals || {};
  const orderedGlobals = step.ordered_globals || [];
  const inboundCount = computeInbound(stack, globals, heap);
  const prevHeap = prevStep?.heap || {};
  const heapDiff = diffHeap(prevHeap, heap);
  const reachable = collectReachable(stack, globals, heap);

  const dataReachable = useMemo(() => collectDataReachable(stack, globals, heap), [stack, globals, heap]);

  const visibleReachable = dataReachable;
  const hiddenReachable = reachable.filter(id => !dataReachable.includes(id));
  const hiddenCount = hiddenReachable.length;

  const fc = collapsed.frames, hc = collapsed.heap, hic = collapsed.history;

  // Raw proportions from divider positions
  const rawF = div1, rawH = div2 - div1, rawHi = 1 - div2;
  // Sum of expanded columns' raw proportions to normalize to 1fr total
  const expandedSum = (fc ? 0 : rawF) + (hc ? 0 : rawH) + (hic ? 0 : rawHi) || 1;

  const cols = [];
  cols.push(fc ? COLLAPSED_W : `${(rawF / expandedSum).toFixed(4)}fr`);
  if (!fc && !hc) cols.push("4px");
  cols.push(hc ? COLLAPSED_W : `${(rawH / expandedSum).toFixed(4)}fr`);
  if (!hc && !hic) cols.push("4px");
  cols.push(hic ? COLLAPSED_W : `${(rawHi / expandedSum).toFixed(4)}fr`);

  return (
    <div className="frames-heap" ref={containerRef} style={{ gridTemplateColumns: cols.join(" ") }}>
      <RefArrows focusId={focusId} reachable={reachable} />

      {fc ? (
        <div className="viz-col-collapsed" onClick={() => toggle("frames")}>
          <span className="col-label-v">◂ frames</span>
        </div>
      ) : (
        <div className="frames-col">
          <div className="section-label clickable" onClick={() => toggle("frames")} title="collapse">
            frames
          </div>
          <div className="col-scroll">
            <FrameCard
              name="<module>" meta="globals" isTop={stack.length === 0}
              orderedNames={orderedGlobals} locals={globals} heap={heap}
              focusId={focusId} setFocusId={setFocusAndReveal} pointerStyle={pointerStyle}
              prevLocals={prevStep?.globals || {}} prevHeap={prevHeap}
            />
            {stack.map((f, i) => (
              <FrameCard
                key={f.frame_id || i}
                name={f.func_name} meta={`frame ${f.frame_id}`}
                isTop={f.is_highlighted} isZombie={f.is_zombie}
                orderedNames={f.ordered_varnames} locals={f.encoded_locals || {}}
                heap={heap} focusId={focusId} setFocusId={setFocusAndReveal}
                pointerStyle={pointerStyle}
                prevLocals={prevStep?.stack_to_render?.find(p => p.frame_id === f.frame_id)?.encoded_locals || {}}
                prevHeap={prevHeap}
              />
            ))}
          </div>
        </div>
      )}

      {!fc && !hc && (
        <div className="resizer vertical" onMouseDown={startDrag1} title="drag to resize">
          <span className="grip" />
        </div>
      )}

      {hc ? (
        <div className="viz-col-collapsed" onClick={() => toggle("heap")}>
          <span className="col-label-v">◂ heap</span>
        </div>
      ) : (
        <div className="heap-col">
          <div className="section-label clickable" onClick={() => toggle("heap")} title="collapse">
            heap
            <span style={{ flex: "0 0 auto", color: "var(--fg-muted)", textTransform: "none", letterSpacing: 0 }}>
              · {visibleReachable.length}
            </span>
          </div>
          <div className="col-scroll">
            {visibleReachable.length === 0 && hiddenCount === 0 && (
              <div style={{ color: "var(--fg-muted)", fontSize: 12, fontStyle: "italic" }}>
                no compound objects yet
              </div>
            )}
            {visibleReachable.map((id) => (
              <HeapObjCard
                key={id} id={id} obj={heap[id]} heap={heap}
                inboundCount={inboundCount[id] || 0} isFocus={focusId === id}
                diff={heapDiff[id]} diffIntensity={diffIntensity}
                onClick={() => setFocusAndReveal(id)}
                pointerStyle={pointerStyle} setFocusId={setFocusAndReveal}
              />
            ))}
            {hiddenCount > 0 && (
              <div className="heap-internals-divider" onClick={() => setShowInternals(s => !s)}>
                <span className="heap-internals-arrow">{showInternals ? "▾" : "▸"}</span>
                {hiddenCount} internal{hiddenCount !== 1 ? "s" : ""} (functions, classes, descriptors)
              </div>
            )}
            {showInternals && hiddenCount > 0 && (
              <div className="heap-internals-section">
                {hiddenReachable.map((id) => (
                  <HeapObjCard
                    key={id} id={id} obj={heap[id]} heap={heap}
                    inboundCount={inboundCount[id] || 0} isFocus={focusId === id}
                    diff={heapDiff[id]} diffIntensity={diffIntensity}
                    onClick={() => setFocusAndReveal(id)}
                    pointerStyle={pointerStyle} setFocusId={setFocusAndReveal}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {!hc && !hic && (
        <div className="resizer vertical" onMouseDown={startDrag2} title="drag to resize">
          <span className="grip" />
        </div>
      )}

      {hic ? (
        <div className="viz-col-collapsed" onClick={() => toggle("history")}>
          <span className="col-label-v">◂ object history</span>
        </div>
      ) : (
        <div className="history-col">
          <div className="section-label clickable" onClick={() => toggle("history")} title="collapse">
            object history{focusId && <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--fg-dim)" }}>· id{focusId}</span>}
          </div>
          <div className="col-scroll">
            {!focusId && <div className="empty" style={{ padding: "12px 0" }}>click an object in frames or heap</div>}
            {focusId && (
              <div className="history-cards">
                {historyEvents.map((e, i) => (
                  <div key={i}
                       className={"history-card" + (e.step === currentStep || e.causeStep === currentStep ? " now" : "")}
                       onClick={() => onRevealLine?.(e.line)}>
                    {(e.step === currentStep || e.causeStep === currentStep) && <span className="now-badge">now</span>}
                    <div className="step">step {e.step + 1} · L{e.line}</div>
                    <div className="event">{e.what}</div>
                    <div className="value">{e.preview}</div>
                  </div>
                ))}
                {historyEvents.length === 0 && <div className="empty">no history yet</div>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FrameCard({ name, meta, isTop, isZombie, orderedNames, locals, heap, focusId, setFocusId, pointerStyle, prevLocals }) {
  const names = orderedNames && orderedNames.length ? orderedNames : Object.keys(locals);
  return (
    <div className={"frame-card" + (isTop ? " top" : "") + (isZombie ? " zombie" : "")} style={isZombie ? { opacity: 0.55 } : undefined}>
      <div className="fname">
        <span className="name">{name}</span>
        <span className="meta">{meta}</span>
      </div>
      {names.length === 0 && <div style={{ color: "var(--fg-dim)", fontSize: 10 }}>(no locals)</div>}
      {names.map((n) => {
        const v = locals[n];
        const pv = prevLocals?.[n];
        const changed = JSON.stringify(v) !== JSON.stringify(pv);
        return (
          <div key={n} className={"var-row" + (changed ? " changed" : "")}>
            <span className="vname">{n}</span>
            <span className="vval">
              <ValueInline value={v} heap={heap} focusId={focusId}
                           onRefClick={setFocusId} pointerStyle={pointerStyle} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

function HeapObjCard({ id, obj, heap, inboundCount, isFocus, diff, diffIntensity, onClick, pointerStyle, setFocusId }) {
  if (!obj) return null;
  const aliased = inboundCount > 1;
  return (
    <div
      className={"heap-obj" + (aliased ? " aliased" : "") + (isFocus ? " focus" : "")}
      onClick={onClick} data-ref-to={id}
      style={isFocus ? { borderColor: "var(--accent)", boxShadow: "0 0 0 1px var(--accent)" } : undefined}
    >
      <div className="header">
        <span>{typeLabel(obj)}{aliased ? ` · ${inboundCount} refs` : ""}</span>
        <span className="id-pill">id{id}</span>
      </div>
      <div className="body">
        <HeapBody obj={obj} heap={heap} diff={diff} diffIntensity={diffIntensity}
                  pointerStyle={pointerStyle} setFocusId={setFocusId} />
      </div>
    </div>
  );
}

function typeLabel(obj) {
  const t = obj[0];
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") return obj[1] + " instance";
  if (t === "CLASS") return "class " + obj[1];
  if (t === "FUNCTION") return "function";
  if (t === "module") return "module " + obj[1];
  if (t === "HEAP_PRIMITIVE") return obj[1];
  return (t || "object").toLowerCase();
}

function HeapBody({ obj, heap, diff, diffIntensity, pointerStyle, setFocusId }) {
  if (!obj) return null;
  const t = obj[0];
  const renderVal = (v) => (
    <ValueInline value={v} heap={heap} focusId={null}
                 onRefClick={setFocusId} pointerStyle={pointerStyle} />
  );
  if (t === "LIST" || t === "TUPLE" || t === "SET") {
    const items = obj.slice(1);
    return (
      <span>
        {t === "LIST" ? "[" : (t === "TUPLE" ? "(" : "{")}
        {items.map((v, i) => {
          const isAdded = diff?.added?.has(i);
          return (
            <span key={i}>
              {i > 0 && <span style={{ color: "var(--fg-muted)" }}>, </span>}
              <span className={isAdded ? "added" : ""}>{renderVal(v)}</span>
            </span>
          );
        })}
        {t === "LIST" ? "]" : (t === "TUPLE" ? (items.length === 1 ? ",)" : ")") : "}")}
      </span>
    );
  }
  if (t === "DICT") {
    return (
      <span>
        {"{"}
        {obj.slice(1).map((kv, i) => {
          const isAdded = diff?.addedKeys?.has(JSON.stringify(kv[0]));
          const isMutated = diff?.mutatedKeys?.has(JSON.stringify(kv[0]));
          return (
            <div key={i} style={{ paddingLeft: 14 }}>
              <span className={isAdded ? "added" : (isMutated ? "mutated" : "")}>
                {renderVal(kv[0])}
                <span style={{ color: "var(--fg-muted)" }}>: </span>
                {renderVal(kv[1])}
              </span>
              {i < obj.length - 2 && <span style={{ color: "var(--fg-muted)" }}>,</span>}
            </div>
          );
        })}
        {"}"}
      </span>
    );
  }
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") {
    const start = (t === "INSTANCE_PPRINT") ? 3 : 2;
    return (
      <div>
        {t === "INSTANCE_PPRINT" && <div style={{ color: "var(--fg-muted)", fontStyle: "italic", marginBottom: 4 }}>{obj[2]}</div>}
        {obj.slice(start).map((kv, i) => (
          <div key={i} className="var-row">
            <span className="vname">{kv[0]}</span>
            <span className="vval">{renderVal(kv[1])}</span>
          </div>
        ))}
      </div>
    );
  }
  if (t === "CLASS") {
    return (
      <div>
        <div style={{ color: "var(--fg-muted)", fontSize: 10, marginBottom: 4 }}>
          {obj[2]?.length ? `bases: ${obj[2].join(", ")}` : "no bases"}
        </div>
        {obj.slice(3).map((kv, i) => (
          <div key={i} className="var-row">
            <span className="vname">{kv[0]}</span>
            <span className="vval">{renderVal(kv[1])}</span>
          </div>
        ))}
      </div>
    );
  }
  if (t === "FUNCTION") return <span style={{ color: "var(--syn-fn)" }}>{obj[1]}</span>;
  if (t === "module") return <span style={{ color: "var(--fg-muted)" }}>module {obj[1]}</span>;
  if (t === "HEAP_PRIMITIVE") return <span>{primText(obj[2])}</span>;
  return <span>{JSON.stringify(obj)}</span>;
}

function collectHistory(trace, id) {
  if (!trace) return [];
  const out = [];
  let prev = null;
  for (let i = 0; i < trace.length; i++) {
    const step = trace[i];
    const cur = step.heap?.[id];
    if (!cur) { prev = null; continue; }
    const causeStep = i > 0 ? i - 1 : i;
    const causeLine = trace[causeStep].line;
    if (!prev) {
      out.push({ step: i, causeStep, line: causeLine, what: "created", preview: previewObj(cur) });
    } else {
      const diff = describeMutation(prev, cur);
      if (diff) out.push({ step: i, causeStep, line: causeLine, what: diff, preview: previewObj(cur) });
    }
    prev = cur;
  }
  return out;
}

function describeMutation(a, b) {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  const t = b[0];
  if (t === "LIST" || t === "TUPLE" || t === "SET") {
    const da = a.length, db = b.length;
    if (db > da) return `+${db - da} item${db - da > 1 ? "s" : ""}`;
    if (db < da) return `-${da - db} item${da - db > 1 ? "s" : ""}`;
    return "value mutated";
  }
  if (t === "DICT") {
    const da = a.length, db = b.length;
    if (db > da) return `+${db - da} key`;
    if (db < da) return `-${da - db} key`;
    return "value mutated";
  }
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") return "attr mutated";
  return "mutated";
}

function previewObj(obj) {
  const t = obj[0];
  if (t === "LIST") return "[" + obj.slice(1).map(stringifyVal).join(", ").slice(0, 60) + (obj.length > 8 ? ", …" : "") + "]";
  if (t === "TUPLE") return "(" + obj.slice(1).map(stringifyVal).join(", ").slice(0, 60) + ")";
  if (t === "SET") return "{" + obj.slice(1).map(stringifyVal).join(", ").slice(0, 60) + "}";
  if (t === "DICT") return "{" + obj.slice(1).map(kv => `${stringifyVal(kv[0])}: ${stringifyVal(kv[1])}`).join(", ").slice(0, 60) + "}";
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") return obj[1] + "(...)";
  if (t === "FUNCTION") return obj[1];
  if (t === "CLASS") return "class " + obj[1];
  return JSON.stringify(obj).slice(0, 70);
}

function stringifyVal(v) {
  if (Array.isArray(v) && v[0] === "REF") return "→id" + v[1];
  if (typeof v === "string") return JSON.stringify(v);
  return String(v);
}

export function computeInbound(stack, globals, heap) {
  const counts = {};
  const bump = (id) => { counts[id] = (counts[id] || 0) + 1; };
  const visit = (v) => { if (Array.isArray(v) && v[0] === "REF") bump(v[1]); };
  for (const k in globals) visit(globals[k]);
  for (const f of stack) { for (const k in (f.encoded_locals || {})) visit(f.encoded_locals[k]); }
  return counts;
}

export function collectReachable(stack, globals, heap) {
  const seen = new Set();
  const order = [];
  const queue = [];
  const visit = (v) => { if (Array.isArray(v) && v[0] === "REF") queue.push(v[1]); };
  for (const k in globals) visit(globals[k]);
  for (const f of stack) { for (const k in (f.encoded_locals || {})) visit(f.encoded_locals[k]); }
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id) || !heap[id]) continue;
    seen.add(id); order.push(id);
    const obj = heap[id]; const t = obj[0];
    if (t === "LIST" || t === "TUPLE" || t === "SET") for (let i = 1; i < obj.length; i++) visit(obj[i]);
    else if (t === "DICT") for (let i = 1; i < obj.length; i++) { visit(obj[i][0]); visit(obj[i][1]); }
    else if (t === "INSTANCE") for (let i = 2; i < obj.length; i++) visit(obj[i][1]);
    else if (t === "INSTANCE_PPRINT") for (let i = 3; i < obj.length; i++) visit(obj[i][1]);
    else if (t === "CLASS") for (let i = 3; i < obj.length; i++) visit(obj[i][1]);
  }
  return order;
}

function isDataType(t) {
  return t === "LIST" || t === "TUPLE" || t === "SET" || t === "DICT" || t === "HEAP_PRIMITIVE"
    || t === "INSTANCE" || t === "INSTANCE_PPRINT";
}

function collectDataReachable(stack, globals, heap) {
  const seen = new Set();
  const order = [];
  const queue = [];
  const visit = (v) => { if (Array.isArray(v) && v[0] === "REF") queue.push(v[1]); };
  for (const k in globals) visit(globals[k]);
  for (const f of stack) { for (const k in (f.encoded_locals || {})) visit(f.encoded_locals[k]); }
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id) || !heap[id]) continue;
    const obj = heap[id]; const t = obj[0];
    if (!isDataType(t)) continue;
    seen.add(id); order.push(id);
    if (t === "LIST" || t === "TUPLE" || t === "SET") for (let i = 1; i < obj.length; i++) visit(obj[i]);
    else if (t === "DICT") for (let i = 1; i < obj.length; i++) { visit(obj[i][0]); visit(obj[i][1]); }
    else if (t === "INSTANCE") for (let i = 2; i < obj.length; i++) visit(obj[i][1]);
    else if (t === "INSTANCE_PPRINT") for (let i = 3; i < obj.length; i++) visit(obj[i][1]);
  }
  return order;
}

export function diffHeap(prev, cur) {
  const out = {};
  for (const id of Object.keys(cur)) {
    const a = prev?.[id]; const b = cur[id]; if (!b) continue;
    const t = b[0];
    if (!a || a[0] !== t) {
      if (t === "LIST" || t === "TUPLE" || t === "SET") out[id] = { added: new Set(b.slice(1).map((_, i) => i)) };
      else if (t === "DICT") out[id] = { addedKeys: new Set(b.slice(1).map(kv => JSON.stringify(kv[0]))) };
      continue;
    }
    if (t === "LIST" || t === "TUPLE" || t === "SET") {
      const added = new Set();
      for (let i = 1; i < b.length; i++) { if (i >= a.length || JSON.stringify(a[i]) !== JSON.stringify(b[i])) added.add(i - 1); }
      if (added.size) out[id] = { added };
    } else if (t === "DICT") {
      const addedKeys = new Set(), mutatedKeys = new Set(), prevKeys = new Map();
      for (let i = 1; i < a.length; i++) prevKeys.set(JSON.stringify(a[i][0]), a[i][1]);
      for (let i = 1; i < b.length; i++) {
        const k = JSON.stringify(b[i][0]);
        if (!prevKeys.has(k)) addedKeys.add(k);
        else if (JSON.stringify(prevKeys.get(k)) !== JSON.stringify(b[i][1])) mutatedKeys.add(k);
      }
      if (addedKeys.size || mutatedKeys.size) out[id] = { addedKeys, mutatedKeys };
    }
  }
  return out;
}

function RefArrows({ focusId, reachable }) {
  const svgRef = useRef(null);
  const measure = useCallback(() => {
    const svg = svgRef.current; if (!svg) return;
    const rootRect = svg.getBoundingClientRect();
    const targets = new Map();
    svg.parentElement.querySelectorAll("[data-ref-to]").forEach((el) => {
      targets.set(el.getAttribute("data-ref-to"), el.getBoundingClientRect());
    });
    const pills = svg.parentElement.querySelectorAll("[data-ref-from]");
    const paths = [];
    pills.forEach((el) => {
      const id = el.getAttribute("data-ref-from"); const t = targets.get(id); if (!t) return;
      const f = el.getBoundingClientRect();
      const x1 = f.right - rootRect.left, y1 = f.top + f.height / 2 - rootRect.top;
      const x2 = t.left - rootRect.left, y2 = t.top + Math.min(20, t.height / 2) - rootRect.top;
      const dx = Math.max(40, (x2 - x1) * 0.45);
      paths.push({ id, d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}` });
    });
    const layer = svg.querySelector("g.arrows"); if (!layer) return;
    while (layer.children.length > paths.length) layer.removeChild(layer.lastChild);
    while (layer.children.length < paths.length) {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("class", "ref-arrow"); p.setAttribute("marker-end", "url(#npt-arrow)"); layer.appendChild(p);
    }
    paths.forEach((p, i) => {
      layer.children[i].setAttribute("d", p.d);
      layer.children[i].setAttribute("class", "ref-arrow" + (String(focusId) === String(p.id) ? " focus" : ""));
    });
  }, [focusId]);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    measure();
    const onChange = () => measure();
    window.addEventListener("resize", onChange);
    const root = svgRef.current?.parentElement;
    const cols = root?.querySelectorAll(".frames-col, .heap-col") || [];
    cols.forEach(c => c.addEventListener("scroll", onChange, { passive: true }));
    const t1 = setTimeout(measure, 150), t2 = setTimeout(measure, 320);
    return () => { window.removeEventListener("resize", onChange); cols.forEach(c => c.removeEventListener("scroll", onChange)); clearTimeout(t1); clearTimeout(t2); };
  }, [measure, reachable?.length]);
  return (
    <svg ref={svgRef} className="ref-arrows" aria-hidden="true">
      <defs>
        <marker id="npt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
        </marker>
      </defs>
      <g className="arrows" />
    </svg>
  );
}
