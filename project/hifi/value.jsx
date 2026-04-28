// Value rendering helpers — interpret OPT-encoded values.
// A "value" is either:
//   primitive: number | string | bool | null
//   ["SPECIAL_FLOAT", str], ["IMPORTED_FAUX_PRIMITIVE", label]
//   ["REF", id]   — points into heap
// A heap object is one of:
//   ["LIST", v, v, ...]
//   ["TUPLE", v, v, ...]
//   ["SET", v, v, ...]
//   ["DICT", [k,v], [k,v], ...]
//   ["INSTANCE", className, [attr, v], ...]
//   ["INSTANCE_PPRINT", className, pprint, [attr, v], ...]
//   ["CLASS", name, [bases], [attr,v], ...]
//   ["FUNCTION", "name(args)", parentFrameId, [defaults]?]
//   ["HEAP_PRIMITIVE", typeName, value]
//   ["module", name]

function isRef(v) {
  return Array.isArray(v) && v[0] === "REF";
}
function isFauxPrim(v) {
  return Array.isArray(v) && (v[0] === "IMPORTED_FAUX_PRIMITIVE" || v[0] === "SPECIAL_FLOAT" || v[0] === "HEAP_PRIMITIVE");
}

function refId(v) {
  return v[1];
}

function primText(v) {
  if (v === null) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) {
    if (v[0] === "SPECIAL_FLOAT") return v[1];
    if (v[0] === "IMPORTED_FAUX_PRIMITIVE") return `‹${v[1]}›`;
    if (v[0] === "HEAP_PRIMITIVE") return primText(v[2]);
  }
  return String(v);
}

// Inline-style: render lists/tuples/dicts inline rather than as separate cards.
// Used in Frames pane (compact) and Inline Gutter.
function ValueInline({ value, heap, depth = 0, focusId = null, onRefClick, pointerStyle = "arrow" }) {
  if (value === undefined || value === null || typeof value !== "object" || isFauxPrim(value)) {
    return <span style={{ color: typeof value === "string" ? "var(--syn-string)"
                  : (typeof value === "number" ? "var(--syn-number)" : "var(--fg)") }}>
      {primText(value)}
    </span>;
  }
  if (isRef(value)) {
    const id = refId(value);
    const obj = heap?.[id];
    // Inline-pointer mode: render the target inline (recursively, with depth limit)
    if (pointerStyle === "inline" && obj && depth < 3) {
      return <HeapInlineValue obj={obj} heap={heap} id={id} depth={depth + 1}
                              focusId={focusId} onRefClick={onRefClick} pointerStyle={pointerStyle} />;
    }
    if (pointerStyle === "text") {
      return <span className={"ref-pill" + (id === focusId ? " warm" : "")}
                   data-ref-from={id}
                   onClick={() => onRefClick?.(id)}>id{id}</span>;
    }
    // arrow style (default for inline rendering): show pill, arrows drawn by SVG overlay in FramesHeap
    return <span className={"ref-pill" + (id === focusId ? " warm" : "")}
                 data-ref-from={id}
                 onClick={() => onRefClick?.(id)}>{labelForObj(obj, id)}</span>;
  }
  return <span>{primText(value)}</span>;
}

function labelForObj(obj, id) {
  if (!obj) return `id${id}`;
  const t = obj[0];
  if (t === "LIST") return `list[${obj.length - 1}]·${id}`;
  if (t === "TUPLE") return `tuple(${obj.length - 1})·${id}`;
  if (t === "SET") return `set{${obj.length - 1}}·${id}`;
  if (t === "DICT") return `dict{${obj.length - 1}}·${id}`;
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") return `${obj[1]}·${id}`;
  if (t === "CLASS") return `class ${obj[1]}`;
  if (t === "FUNCTION") return `fn ${obj[1]}`;
  if (t === "module") return `mod ${obj[1]}`;
  if (t === "HEAP_PRIMITIVE") return `${obj[1]}·${id}`;
  return `id${id}`;
}

// Inline-recursive heap rendering (when pointerStyle === "inline")
function HeapInlineValue({ obj, heap, id, depth, focusId, onRefClick, pointerStyle, diff }) {
  if (!obj) return <span style={{ color: "var(--fg-muted)" }}>‹gone›</span>;
  const t = obj[0];
  const items = (start, end, mapFn) => {
    const out = [];
    for (let i = start; i < (end ?? obj.length); i++) {
      if (i > start) out.push(<span key={"c" + i} style={{ color: "var(--fg-muted)" }}>, </span>);
      out.push(<span key={i} className={diff?.added?.has(i) ? "added" : ""}>
        {mapFn ? mapFn(obj[i], i) : <ValueInline value={obj[i]} heap={heap} depth={depth} focusId={focusId} onRefClick={onRefClick} pointerStyle={pointerStyle} />}
      </span>);
    }
    return out;
  };
  if (t === "LIST") return <span>[{items(1)}]</span>;
  if (t === "TUPLE") return <span>({items(1)}{obj.length === 2 ? "," : ""})</span>;
  if (t === "SET") return <span>{`{`}{items(1)}{`}`}</span>;
  if (t === "DICT") return <span>{`{`}{
    obj.slice(1).map((kv, i) => (
      <span key={i}>
        {i > 0 && <span style={{ color: "var(--fg-muted)" }}>, </span>}
        <ValueInline value={kv[0]} heap={heap} depth={depth} focusId={focusId} onRefClick={onRefClick} pointerStyle={pointerStyle} />
        <span style={{ color: "var(--fg-muted)" }}>: </span>
        <ValueInline value={kv[1]} heap={heap} depth={depth} focusId={focusId} onRefClick={onRefClick} pointerStyle={pointerStyle} />
      </span>
    ))
  }{`}`}</span>;
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") {
    const cls = obj[1];
    const start = (t === "INSTANCE_PPRINT") ? 3 : 2;
    return <span><span style={{ color: "var(--syn-class)" }}>{cls}</span>(<span>{
      obj.slice(start).map((kv, i) => (
        <span key={i}>{i > 0 && ", "}{kv[0]}=<ValueInline value={kv[1]} heap={heap} depth={depth} focusId={focusId} onRefClick={onRefClick} pointerStyle={pointerStyle} /></span>
      ))
    }</span>)</span>;
  }
  if (t === "FUNCTION") return <span style={{ color: "var(--syn-fn)" }}>{obj[1]}</span>;
  if (t === "CLASS") return <span style={{ color: "var(--syn-class)" }}>class {obj[1]}</span>;
  if (t === "HEAP_PRIMITIVE") return <span>{primText(obj[2])}</span>;
  if (t === "module") return <span style={{ color: "var(--fg-muted)" }}>module {obj[1]}</span>;
  return <span>{labelForObj(obj, id)}</span>;
}

window.NPTValue = {
  isRef, refId, isFauxPrim,
  primText, labelForObj,
  ValueInline, HeapInlineValue,
};
