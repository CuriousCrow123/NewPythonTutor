export function isRef(v) {
  return Array.isArray(v) && v[0] === "REF";
}

export function isFauxPrim(v) {
  return Array.isArray(v) && (v[0] === "IMPORTED_FAUX_PRIMITIVE" || v[0] === "SPECIAL_FLOAT" || v[0] === "HEAP_PRIMITIVE");
}

export function refId(v) {
  return v[1];
}

export function primText(v) {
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

export function labelForObj(obj, id) {
  if (!obj) return `id${id}`;
  const t = obj[0];
  if (t === "LIST") return `list[${obj.length - 1}]`;
  if (t === "TUPLE") return `tuple(${obj.length - 1})`;
  if (t === "SET") return `set{${obj.length - 1}}`;
  if (t === "DICT") return `dict{${obj.length - 1}}`;
  if (t === "INSTANCE" || t === "INSTANCE_PPRINT") return obj[1];
  if (t === "CLASS") return `class ${obj[1]}`;
  if (t === "FUNCTION") return `fn ${obj[1]}`;
  if (t === "module") return `mod ${obj[1]}`;
  if (t === "HEAP_PRIMITIVE") return obj[1];
  return `id${id}`;
}

export function ValueInline({ value, heap, depth = 0, focusId = null, onRefClick, pointerStyle = "arrow" }) {
  if (value === undefined || value === null || typeof value !== "object" || isFauxPrim(value)) {
    return <span style={{ color: typeof value === "string" ? "var(--syn-string)"
                  : (typeof value === "number" ? "var(--syn-number)" : "var(--fg)") }}>
      {primText(value)}
    </span>;
  }
  if (isRef(value)) {
    const id = refId(value);
    const obj = heap?.[id];
    if (pointerStyle === "inline" && obj && depth < 3) {
      return <HeapInlineValue obj={obj} heap={heap} id={id} depth={depth + 1}
                              focusId={focusId} onRefClick={onRefClick} pointerStyle={pointerStyle} />;
    }
    if (pointerStyle === "text") {
      return <span className={"ref-pill" + (id === focusId ? " warm" : "")}
                   data-ref-from={id}
                   onClick={() => onRefClick?.(id)}>id{id}</span>;
    }
    const label = labelForObj(obj, id);
    return <span className={"ref-pill" + (id === focusId ? " warm" : "")}
                 data-ref-from={id}
                 onClick={() => onRefClick?.(id)}>
      <span className="ref-id">id{id}</span>
      <span className="ref-label">{label}</span>
    </span>;
  }
  return <span>{primText(value)}</span>;
}

export function HeapInlineValue({ obj, heap, id, depth, focusId, onRefClick, pointerStyle, diff }) {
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
