// Frames + Heap viz — left column shows the call stack, right column shows the heap.
// References can be clicked to highlight the linked heap object (focusId).
// Diff highlights animate when the value changes from the previous step.

const { ValueInline, HeapInlineValue, isRef, refId, labelForObj, primText, isFauxPrim } = window.NPTValue;

function FramesHeap({ step, prevStep, focusId, setFocusId, pointerStyle, diffIntensity }) {
  if (!step) return <div style={{ padding: 20, color: "var(--fg-muted)" }}>no trace</div>;

  // Wrap setFocusId so that whenever focus changes (e.g. clicking a ref-pill
  // in a frame), we also scroll the matching heap card into view in the heap
  // column, and vice-versa. This makes the "thing it's linked to" actually
  // visible without forcing the user to chase it.
  const setFocusAndReveal = React.useCallback((id) => {
    setFocusId?.(id);
    if (id == null) return;
    // defer to next frame so the focus class lands first, then we scroll
    requestAnimationFrame(() => {
      const target = document.querySelector(`[data-ref-to="${CSS.escape(String(id))}"]`);
      if (target) {
        const col = target.closest(".heap-col");
        if (col) {
          // smooth-scroll within the heap column only (not the whole page)
          const tRect = target.getBoundingClientRect();
          const cRect = col.getBoundingClientRect();
          const offset = tRect.top - cRect.top - 12; // 12px breathing room
          col.scrollBy({ top: offset, behavior: "smooth" });
        }
      }
      // also scroll the first frame variable that points to this id, so the
      // user can see both ends of the arrow without hunting
      const pill = document.querySelector(`[data-ref-from="${CSS.escape(String(id))}"]`);
      if (pill) {
        const fcol = pill.closest(".frames-col");
        if (fcol) {
          const pRect = pill.getBoundingClientRect();
          const fRect = fcol.getBoundingClientRect();
          if (pRect.top < fRect.top || pRect.bottom > fRect.bottom) {
            const offset = pRect.top - fRect.top - 12;
            fcol.scrollBy({ top: offset, behavior: "smooth" });
          }
        }
      }
    });
  }, [setFocusId]);

  const stack = step.stack_to_render || [];
  const heap = step.heap || {};
  const globals = step.globals || {};
  const orderedGlobals = step.ordered_globals || [];

  // Determine which heap object IDs are currently aliased (>1 inbound ref from variables)
  const inboundCount = computeInbound(stack, globals, heap);
  // Determine diffs vs prev step
  const prevHeap = prevStep?.heap || {};
  const heapDiff = diffHeap(prevHeap, heap);

  // Build the list of heap IDs reachable from this step (in order of discovery)
  const reachable = collectReachable(stack, globals, heap);

  return (
    <div className="frames-heap">
      <RefArrows focusId={focusId} reachable={reachable} />
      <div className="frames-col">
        <div className="section-label">frames</div>

        {/* global frame */}
        <FrameCard
          name="<module>"
          meta="globals"
          isTop={stack.length === 0}
          orderedNames={orderedGlobals}
          locals={globals}
          heap={heap}
          focusId={focusId} setFocusId={setFocusAndReveal}
          pointerStyle={pointerStyle}
          prevLocals={prevStep?.globals || {}}
          prevHeap={prevHeap}
        />

        {stack.map((f, i) => (
          <FrameCard
            key={f.frame_id || i}
            name={f.func_name}
            meta={`frame ${f.frame_id}`}
            isTop={f.is_highlighted}
            isZombie={f.is_zombie}
            orderedNames={f.ordered_varnames}
            locals={f.encoded_locals || {}}
            heap={heap}
            focusId={focusId} setFocusId={setFocusAndReveal}
            pointerStyle={pointerStyle}
            prevLocals={prevStep?.stack_to_render?.find(p => p.frame_id === f.frame_id)?.encoded_locals || {}}
            prevHeap={prevHeap}
          />
        ))}
      </div>

      <div className="heap-col">
        <div className="section-label">
          heap
          <span style={{ flex: "0 0 auto", color: "var(--fg-muted)", textTransform: "none", letterSpacing: 0, fontSize: 10 }}>
            · {Object.keys(heap).length} objects
          </span>
        </div>

        {reachable.length === 0 && (
          <div style={{ color: "var(--fg-muted)", fontSize: 12, fontStyle: "italic" }}>
            no compound objects yet
          </div>
        )}

        {reachable.map((id) => (
          <HeapObjCard
            key={id}
            id={id}
            obj={heap[id]}
            heap={heap}
            inboundCount={inboundCount[id] || 0}
            isFocus={focusId === id}
            diff={heapDiff[id]}
            diffIntensity={diffIntensity}
            onClick={() => setFocusAndReveal(id)}
            pointerStyle={pointerStyle}
            setFocusId={setFocusAndReveal}
          />
        ))}
      </div>
    </div>
  );
}

function FrameCard({ name, meta, isTop, isZombie, orderedNames, locals, heap, focusId, setFocusId, pointerStyle, prevLocals, prevHeap }) {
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
              <ValueInline
                value={v}
                heap={heap}
                focusId={focusId}
                onRefClick={setFocusId}
                pointerStyle={pointerStyle}
              />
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
      onClick={onClick}
      data-ref-to={id}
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

// One body, type-dispatched.
function HeapBody({ obj, heap, diff, diffIntensity, pointerStyle, setFocusId }) {
  if (!obj) return null;
  const t = obj[0];
  const intensityFactor = diffIntensity ?? 1;

  const renderVal = (v, key) => (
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
              <span className={isAdded ? "added" : ""} style={isAdded ? { background: `rgba(0,0,0,0)`, opacity: 1 } : undefined}>
                {renderVal(v)}
              </span>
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
  if (t === "FUNCTION") {
    return <span style={{ color: "var(--syn-fn)" }}>{obj[1]}</span>;
  }
  if (t === "module") {
    return <span style={{ color: "var(--fg-muted)" }}>module {obj[1]}</span>;
  }
  if (t === "HEAP_PRIMITIVE") {
    return <span>{primText(obj[2])}</span>;
  }
  return <span>{JSON.stringify(obj)}</span>;
}

// Counts how many *variable* references point to each heap id (rough alias detector)
function computeInbound(stack, globals, heap) {
  const counts = {};
  const bump = (id) => { counts[id] = (counts[id] || 0) + 1; };
  const visit = (v) => {
    if (Array.isArray(v) && v[0] === "REF") bump(v[1]);
  };
  for (const k in globals) visit(globals[k]);
  for (const f of stack) {
    const locals = f.encoded_locals || {};
    for (const k in locals) visit(locals[k]);
  }
  return counts;
}

// Collect the set of heap IDs reachable from the current step's variables, in BFS order
function collectReachable(stack, globals, heap) {
  const seen = new Set();
  const order = [];
  const queue = [];
  const visit = (v) => {
    if (Array.isArray(v) && v[0] === "REF") queue.push(v[1]);
  };
  for (const k in globals) visit(globals[k]);
  for (const f of stack) {
    const locals = f.encoded_locals || {};
    for (const k in locals) visit(locals[k]);
  }
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id) || !heap[id]) continue;
    seen.add(id);
    order.push(id);
    // recurse into compound contents
    const obj = heap[id];
    if (!obj) continue;
    const t = obj[0];
    if (t === "LIST" || t === "TUPLE" || t === "SET") {
      for (let i = 1; i < obj.length; i++) visit(obj[i]);
    } else if (t === "DICT") {
      for (let i = 1; i < obj.length; i++) { visit(obj[i][0]); visit(obj[i][1]); }
    } else if (t === "INSTANCE") {
      for (let i = 2; i < obj.length; i++) { visit(obj[i][1]); }
    } else if (t === "INSTANCE_PPRINT") {
      for (let i = 3; i < obj.length; i++) { visit(obj[i][1]); }
    } else if (t === "CLASS") {
      for (let i = 3; i < obj.length; i++) { visit(obj[i][1]); }
    }
  }
  // also include non-variable-reachable but-still-present heap entries (useful)
  for (const id of Object.keys(heap)) {
    if (!seen.has(parseInt(id, 10)) && !seen.has(id)) {
      // include after for completeness (functions, classes that aren't yet bound)
      // skip these to keep heap focused on what's reachable now
    }
  }
  return order;
}

// Return per-id diff info: {added: Set<index>, addedKeys: Set<keyJSON>, mutatedKeys: Set<keyJSON>}
function diffHeap(prev, cur) {
  const out = {};
  for (const id of Object.keys(cur)) {
    const a = prev?.[id];
    const b = cur[id];
    if (!b) continue;
    const t = b[0];
    if (!a || a[0] !== t) {
      // freshly created object; mark all as added
      if (t === "LIST" || t === "TUPLE" || t === "SET") {
        out[id] = { added: new Set(b.slice(1).map((_, i) => i)) };
      } else if (t === "DICT") {
        out[id] = { addedKeys: new Set(b.slice(1).map(kv => JSON.stringify(kv[0]))) };
      }
      continue;
    }
    if (t === "LIST" || t === "TUPLE" || t === "SET") {
      const added = new Set();
      for (let i = 1; i < b.length; i++) {
        // anything beyond previous length is "added"
        if (i >= a.length) added.add(i - 1);
        else if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) added.add(i - 1);
      }
      if (added.size) out[id] = { added };
    } else if (t === "DICT") {
      const addedKeys = new Set();
      const mutatedKeys = new Set();
      const prevKeys = new Map();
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

// SVG overlay drawing bezier arrows from each ref-pill (in frames) to its
// heap object card. Measures imperatively into refs to avoid render loops:
// on every change to focusId/reachable + on scroll/resize, we read DOM rects
// and write SVG path `d` attributes directly. No setState in the measure path.
function RefArrows({ focusId, reachable }) {
  const svgRef = React.useRef(null);

  const measure = React.useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const rootRect = svg.getBoundingClientRect();
    const targets = new Map();
    svg.parentElement.querySelectorAll("[data-ref-to]").forEach((el) => {
      targets.set(el.getAttribute("data-ref-to"), el.getBoundingClientRect());
    });
    const pills = svg.parentElement.querySelectorAll("[data-ref-from]");
    // Build path strings
    const paths = [];
    pills.forEach((el) => {
      const id = el.getAttribute("data-ref-from");
      const t = targets.get(id);
      if (!t) return;
      const f = el.getBoundingClientRect();
      const x1 = f.right - rootRect.left;
      const y1 = f.top + f.height / 2 - rootRect.top;
      const x2 = t.left - rootRect.left;
      const y2 = t.top + Math.min(20, t.height / 2) - rootRect.top;
      const dx = Math.max(40, (x2 - x1) * 0.45);
      const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
      paths.push({ id, d });
    });
    // Reconcile <path> children (no React state)
    const layer = svg.querySelector("g.arrows");
    if (!layer) return;
    // remove extras
    while (layer.children.length > paths.length) layer.removeChild(layer.lastChild);
    // add missing
    while (layer.children.length < paths.length) {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("class", "ref-arrow");
      p.setAttribute("marker-end", "url(#npt-arrow)");
      layer.appendChild(p);
    }
    paths.forEach((p, i) => {
      const node = layer.children[i];
      node.setAttribute("d", p.d);
      const isFocus = String(focusId) === String(p.id);
      node.setAttribute("class", "ref-arrow" + (isFocus ? " focus" : ""));
      node.dataset.refId = p.id;
    });
  }, [focusId]);

  // Measure after every render of the parent (cheap — just reads rects + writes attrs)
  React.useLayoutEffect(() => { measure(); });

  // Re-measure on resize and column scroll. Plus a couple delayed measures to
  // catch frame enter/leave animations (they run ~280ms).
  React.useEffect(() => {
    measure();
    const onChange = () => measure();
    window.addEventListener("resize", onChange);
    const root = svgRef.current?.parentElement;
    const cols = root?.querySelectorAll(".frames-col, .heap-col") || [];
    cols.forEach(c => c.addEventListener("scroll", onChange, { passive: true }));
    const t1 = setTimeout(measure, 150);
    const t2 = setTimeout(measure, 320);
    return () => {
      window.removeEventListener("resize", onChange);
      cols.forEach(c => c.removeEventListener("scroll", onChange));
      clearTimeout(t1); clearTimeout(t2);
    };
  }, [measure, reachable?.length]);

  return (
    <svg ref={svgRef} className="ref-arrows" aria-hidden="true">
      <defs>
        <marker id="npt-arrow" viewBox="0 0 10 10" refX="9" refY="5"
                markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
        </marker>
      </defs>
      <g className="arrows" />
    </svg>
  );
}

window.NPTFramesHeap = { FramesHeap, computeInbound, collectReachable, diffHeap };
