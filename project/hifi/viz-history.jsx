// History Strip — pinnable per-object history. Click any heap object to "pin" it,
// then this view shows every step where that object was created/mutated.

const { labelForObj } = window.NPTValue;

function HistoryStrip({ trace, current, focusId, setFocusId, pinnedIds, togglePin }) {
  // Build a list of all heap object ids ever seen, with first-seen step
  const allIds = React.useMemo(() => {
    const m = new Map();
    if (!trace) return m;
    trace.forEach((step, i) => {
      const heap = step.heap || {};
      for (const id of Object.keys(heap)) {
        if (!m.has(id)) m.set(id, { firstStep: i, label: labelForObj(heap[id], id) });
      }
    });
    return m;
  }, [trace]);

  const activeId = focusId || (pinnedIds.size > 0 ? [...pinnedIds][0] : null);
  const events = React.useMemo(() => activeId ? collectHistory(trace, activeId) : [], [trace, activeId]);

  return (
    <div className="history-strip">
      <div className="pin-bar">
        <span style={{ fontSize: 11, color: "var(--fg-muted)", marginRight: 4 }}>pin object:</span>
        {[...allIds.keys()].slice(0, 16).map((id) => (
          <span key={id}
                className={"pin" + ((focusId == id || pinnedIds.has(id)) ? " active" : "")}
                onClick={() => { setFocusId?.(id); togglePin?.(id); }}>
            {allIds.get(id).label.slice(0, 18)}
          </span>
        ))}
        {allIds.size === 0 && <span className="empty">no heap objects yet — run code to populate</span>}
      </div>

      {!activeId && <div className="empty">click a pin above (or any heap node) to see its history.</div>}

      {activeId && (
        <>
          <div className="section-label">history of id{activeId}</div>
          <div className="history-rail">
            {events.map((e, i) => (
              <div key={i}
                   className={"history-card" + (e.step === current ? " now" : "")}>
                {e.step === current && <span className="now-badge">now</span>}
                <div className="step">step {e.step + 1} · L{e.line}</div>
                <div className="event">{e.what}</div>
                <div className="value">{e.preview}</div>
              </div>
            ))}
            {events.length === 0 && <div className="empty">no history captured yet</div>}
          </div>
        </>
      )}
    </div>
  );
}

function collectHistory(trace, id) {
  const out = [];
  let prev = null;
  for (let i = 0; i < trace.length; i++) {
    const step = trace[i];
    const cur = step.heap?.[id];
    if (!cur) { prev = null; continue; }
    if (!prev) {
      out.push({ step: i, line: step.line, what: "created", preview: previewObj(cur) });
    } else {
      const diff = describeMutation(prev, cur);
      if (diff) out.push({ step: i, line: step.line, what: diff, preview: previewObj(cur) });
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

window.NPTHistoryStrip = { HistoryStrip };
