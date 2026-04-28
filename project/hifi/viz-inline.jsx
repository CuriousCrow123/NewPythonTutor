// Inline Gutter — code-side annotations: each line shows live values next to it.

function InlineGutter({ code, step, prevStep }) {
  const lines = (code || "").split("\n");
  const activeLine = step?.line;
  // Build per-line annotations from current step's globals + top frame locals
  const ann = annotateLines(step, prevStep);

  return (
    <div className="inline-gutter">
      {lines.map((src, i) => {
        const ln = i + 1;
        const isActive = ln === activeLine;
        const a = ann[ln];
        return (
          <div key={ln} className={"inline-row" + (isActive ? " active" : "")}>
            <span className="ln">{ln}</span>
            <span className="code">{src || " "}</span>
            <span className="annot">{a || ""}</span>
          </div>
        );
      })}
    </div>
  );
}

// Naive: for each variable defined at this step, attach annotation to lines that mention it.
function annotateLines(step, prevStep) {
  const out = {};
  if (!step) return out;
  const heap = step.heap || {};
  const vars = collectVars(step);
  const prevVars = collectVars(prevStep || {});

  for (const [name, v] of Object.entries(vars)) {
    const valStr = renderShort(v, heap);
    const isNew = !(name in prevVars);
    const changed = !isNew && JSON.stringify(prevVars[name]) !== JSON.stringify(v);
    const tag = isNew ? "= " : (changed ? "→ " : "  ");
    if (step.line) {
      const cur = out[step.line] || [];
      cur.push(`${name} ${tag}${valStr}`);
      out[step.line] = cur;
    }
  }
  // collapse arrays into joined strings
  for (const k of Object.keys(out)) {
    out[k] = out[k].slice(0, 3).join("  ·  ");
  }
  return out;
}

function collectVars(step) {
  const v = { ...(step.globals || {}) };
  const top = step.stack_to_render?.[step.stack_to_render.length - 1];
  if (top?.encoded_locals) Object.assign(v, top.encoded_locals);
  return v;
}

function renderShort(v, heap) {
  if (v === null) return "None";
  if (typeof v === "string") return JSON.stringify(v).slice(0, 24);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v) && v[0] === "REF") {
    const obj = heap[v[1]];
    if (!obj) return `→id${v[1]}`;
    const t = obj[0];
    if (t === "LIST") return `list[${obj.length - 1}]`;
    if (t === "TUPLE") return `tuple(${obj.length - 1})`;
    if (t === "SET") return `set{${obj.length - 1}}`;
    if (t === "DICT") return `dict{${obj.length - 1}}`;
    if (t === "INSTANCE" || t === "INSTANCE_PPRINT") return obj[1] + "()";
    if (t === "FUNCTION") return "fn " + obj[1];
    if (t === "CLASS") return "class " + obj[1];
    return "id" + v[1];
  }
  if (Array.isArray(v) && v[0] === "SPECIAL_FLOAT") return v[1];
  if (Array.isArray(v) && v[0] === "IMPORTED_FAUX_PRIMITIVE") return "‹" + v[1] + "›";
  return String(v);
}

window.NPTInlineGutter = { InlineGutter };
