// Force Graph — heap as a force-directed graph with focus rings.
// - Variables (frame-bound) appear as small dashed boxes connected to objects.
// - Objects are nodes; references are edges.
// - When user clicks a node (focusId), 1-hop neighbors stay bright, 2-hop dim,
//   everything else fades. Without a focus, everything is normal.
// - Force simulation runs in JS (simple Verlet-style integration).

const { isRef, refId, labelForObj } = window.NPTValue;

function ForceGraph({ step, focusId, setFocusId }) {
  const containerRef = React.useRef(null);
  const [size, setSize] = React.useState({ w: 600, h: 400 });
  const [hops, setHops] = React.useState(2);   // dim threshold
  const [, setTick] = React.useState(0);

  // Resize observer
  React.useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setSize({ w: Math.max(200, r.width), h: Math.max(200, r.height) });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Build graph nodes/edges
  const graph = React.useMemo(() => buildGraph(step), [step]);

  // Persistent simulation state (positions reused across steps for stability)
  const simRef = React.useRef({ pos: new Map(), vel: new Map() });

  // Run simulation when graph or size changes
  React.useEffect(() => {
    if (!graph.nodes.length) return;
    const sim = simRef.current;
    // Initialize new node positions near center
    const cx = size.w / 2, cy = size.h / 2;
    for (const n of graph.nodes) {
      if (!sim.pos.has(n.id)) {
        // place variables on left, objects in center+right
        const angle = Math.random() * Math.PI * 2;
        const r = n.kind === "var" ? Math.min(size.w, size.h) * 0.35 : Math.min(size.w, size.h) * 0.15;
        sim.pos.set(n.id, {
          x: cx + Math.cos(angle) * r * (n.kind === "var" ? -0.6 : 1),
          y: cy + Math.sin(angle) * r,
        });
        sim.vel.set(n.id, { x: 0, y: 0 });
      }
    }
    // Drop nodes no longer in graph
    const live = new Set(graph.nodes.map(n => n.id));
    for (const k of [...sim.pos.keys()]) if (!live.has(k)) { sim.pos.delete(k); sim.vel.delete(k); }

    // Run sim
    let raf;
    let frame = 0;
    const FRAMES = 240;
    const tick = () => {
      stepSim(graph, sim, size);
      frame++;
      setTick((t) => t + 1);
      if (frame < FRAMES) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [graph, size.w, size.h]);

  // Compute hop distances from focus
  const hopMap = React.useMemo(() => {
    if (!focusId) return null;
    return bfs(graph, "obj:" + focusId);
  }, [graph, focusId]);

  const sim = simRef.current;
  const focusKey = focusId ? "obj:" + focusId : null;
  const focusPos = focusKey ? sim.pos.get(focusKey) : null;

  return (
    <div className="force-graph" ref={containerRef}>
      <div className="focus-control">
        <span style={{ padding: "3px 6px", color: "var(--fg-muted)" }}>focus:</span>
        <span className={"pill" + (!focusId ? " active" : "")} onClick={() => setFocusId?.(null)}>none</span>
        {focusId && <span className="pill active">id{focusId}</span>}
        <span style={{ borderLeft: "1px solid var(--border)", marginLeft: 4, paddingLeft: 8, color: "var(--fg-muted)" }}>hops:</span>
        {[1, 2, 3].map(n => (
          <span key={n} className={"pill" + (hops === n ? " active" : "")} onClick={() => setHops(n)}>{n}</span>
        ))}
      </div>
      <div className="legend">
        <div className="row"><span className="swatch" style={{ background: "var(--accent)" }}></span> reference</div>
        <div className="row"><span className="swatch" style={{ background: "var(--accent-warm)" }}></span> aliased</div>
        <div className="row" style={{ color: "var(--fg-dim)" }}>click any node to focus</div>
      </div>

      <svg viewBox={`0 0 ${size.w} ${size.h}`} preserveAspectRatio="none">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
                  markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* focus rings */}
        {focusPos && (
          <>
            <circle className="ring focus" cx={focusPos.x} cy={focusPos.y} r={70} />
            {hops >= 2 && <circle className="ring" cx={focusPos.x} cy={focusPos.y} r={150} />}
            {hops >= 3 && <circle className="ring" cx={focusPos.x} cy={focusPos.y} r={230} />}
          </>
        )}

        {/* edges */}
        {graph.edges.map((e, i) => {
          const a = sim.pos.get(e.source);
          const b = sim.pos.get(e.target);
          if (!a || !b) return null;
          const sourceHop = hopMap?.get(e.source);
          const targetHop = hopMap?.get(e.target);
          const minHop = Math.min(sourceHop ?? Infinity, targetHop ?? Infinity);
          let cls = "edge";
          if (focusId) {
            if (minHop === 0 || minHop === 1) cls += " focus";
            else if (minHop > hops) cls += " fade";
          }
          // curve a tiny bit so multi-edges don't perfectly overlap
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          return (
            <path key={i}
                  className={cls}
                  d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                  markerEnd="url(#arrow)" />
          );
        })}

        {/* nodes */}
        {graph.nodes.map((n) => {
          const p = sim.pos.get(n.id);
          if (!p) return null;
          const hop = hopMap?.get(n.id);
          let cls = "node " + (n.kind === "var" ? "var" : "obj");
          if (focusId) {
            if (hop === 0) cls += " focus";
            else if (hop != null && hop > hops) cls += " fade";
          }
          if (n.kind === "obj" && n.aliased) cls += " aliased";
          const w = n.kind === "var" ? 70 : Math.max(70, n.label.length * 6 + 18);
          const h = 30;
          return (
            <g key={n.id} className={cls}
               transform={`translate(${p.x - w/2}, ${p.y - h/2})`}
               onClick={() => n.kind === "obj" && setFocusId?.(n.objId)}
               style={{ cursor: n.kind === "obj" ? "pointer" : "default" }}>
              <rect x={0} y={0} width={w} height={h} rx={6} ry={6}
                    stroke={n.aliased ? "var(--accent-warm)" : undefined}
                    strokeWidth={n.aliased ? 1.5 : undefined} />
              <text x={w/2} y={h/2 + 4} textAnchor="middle" fontSize={11}>{n.label}</text>
              {n.kind === "obj" && (
                <text className="id-text" x={w/2} y={h - 3} textAnchor="middle">id{n.objId}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function buildGraph(step) {
  const nodes = [];
  const edges = [];
  if (!step) return { nodes, edges, adj: new Map() };
  const heap = step.heap || {};
  const stack = step.stack_to_render || [];
  const globals = step.globals || {};

  // Inbound counts to mark aliased
  const inbound = {};
  const visit = (v) => { if (Array.isArray(v) && v[0] === "REF") inbound[v[1]] = (inbound[v[1]] || 0) + 1; };
  for (const k in globals) visit(globals[k]);
  for (const f of stack) {
    const locals = f.encoded_locals || {};
    for (const k in locals) visit(locals[k]);
  }
  for (const id of Object.keys(heap)) {
    const obj = heap[id];
    if (!obj) continue;
    const t = obj[0];
    if (t === "LIST" || t === "TUPLE" || t === "SET") {
      for (let i = 1; i < obj.length; i++) visit(obj[i]);
    } else if (t === "DICT") {
      for (let i = 1; i < obj.length; i++) { visit(obj[i][0]); visit(obj[i][1]); }
    } else if (t === "INSTANCE") {
      for (let i = 2; i < obj.length; i++) visit(obj[i][1]);
    } else if (t === "INSTANCE_PPRINT") {
      for (let i = 3; i < obj.length; i++) visit(obj[i][1]);
    } else if (t === "CLASS") {
      for (let i = 3; i < obj.length; i++) visit(obj[i][1]);
    }
  }

  // object nodes (only reachable ones)
  const reachable = new Set();
  const queue = [];
  const enqueue = (v) => { if (Array.isArray(v) && v[0] === "REF") queue.push(v[1]); };
  for (const k in globals) enqueue(globals[k]);
  for (const f of stack) {
    const locals = f.encoded_locals || {};
    for (const k in locals) enqueue(locals[k]);
  }
  while (queue.length) {
    const id = queue.shift();
    if (reachable.has(id) || !heap[id]) continue;
    reachable.add(id);
    const obj = heap[id];
    const t = obj[0];
    if (t === "LIST" || t === "TUPLE" || t === "SET") for (let i = 1; i < obj.length; i++) enqueue(obj[i]);
    else if (t === "DICT") for (let i = 1; i < obj.length; i++) { enqueue(obj[i][0]); enqueue(obj[i][1]); }
    else if (t === "INSTANCE") for (let i = 2; i < obj.length; i++) enqueue(obj[i][1]);
    else if (t === "INSTANCE_PPRINT") for (let i = 3; i < obj.length; i++) enqueue(obj[i][1]);
    else if (t === "CLASS") for (let i = 3; i < obj.length; i++) enqueue(obj[i][1]);
  }

  for (const id of reachable) {
    nodes.push({
      id: "obj:" + id,
      objId: id,
      kind: "obj",
      label: labelForObj(heap[id], id).slice(0, 24),
      aliased: (inbound[id] || 0) > 1,
    });
  }

  // var nodes (one per (frame, name) — but to avoid clutter, only globals + top frame for now)
  const topFrame = stack.length ? stack[stack.length - 1] : null;
  const addVarNodes = (frameKey, locals, prefix) => {
    for (const k in locals) {
      const v = locals[k];
      if (Array.isArray(v) && v[0] === "REF") {
        const vid = `${frameKey}:${k}`;
        nodes.push({ id: vid, kind: "var", label: prefix + k });
        edges.push({ source: vid, target: "obj:" + v[1], kind: "ref" });
      }
    }
  };
  addVarNodes("g", globals, "");
  if (topFrame) addVarNodes("f" + topFrame.frame_id, topFrame.encoded_locals || {}, "");

  // Object → object refs
  for (const id of reachable) {
    const obj = heap[id];
    const src = "obj:" + id;
    const refsFrom = (v) => { if (Array.isArray(v) && v[0] === "REF") edges.push({ source: src, target: "obj:" + v[1], kind: "ref" }); };
    const t = obj[0];
    if (t === "LIST" || t === "TUPLE" || t === "SET") for (let i = 1; i < obj.length; i++) refsFrom(obj[i]);
    else if (t === "DICT") for (let i = 1; i < obj.length; i++) { refsFrom(obj[i][0]); refsFrom(obj[i][1]); }
    else if (t === "INSTANCE") for (let i = 2; i < obj.length; i++) refsFrom(obj[i][1]);
    else if (t === "INSTANCE_PPRINT") for (let i = 3; i < obj.length; i++) refsFrom(obj[i][1]);
    else if (t === "CLASS") for (let i = 3; i < obj.length; i++) refsFrom(obj[i][1]);
  }

  // Build adjacency for BFS
  const adj = new Map();
  for (const n of nodes) adj.set(n.id, new Set());
  for (const e of edges) {
    adj.get(e.source)?.add(e.target);
    adj.get(e.target)?.add(e.source);
  }
  return { nodes, edges, adj };
}

function bfs(graph, startId) {
  const dist = new Map();
  if (!graph.adj.has(startId)) return dist;
  dist.set(startId, 0);
  const q = [startId];
  while (q.length) {
    const u = q.shift();
    for (const v of graph.adj.get(u) || []) {
      if (!dist.has(v)) { dist.set(v, dist.get(u) + 1); q.push(v); }
    }
  }
  return dist;
}

// Simple force simulation step
function stepSim(graph, sim, size) {
  const { nodes, edges } = graph;
  const k = 0.04;          // spring stiffness
  const restLen = 80;      // ideal edge length
  const repel = 1200;      // node repulsion
  const damp = 0.82;
  const margin = 30;

  // repulsion
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    const pa = sim.pos.get(a.id); if (!pa) continue;
    let fx = 0, fy = 0;
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const b = nodes[j];
      const pb = sim.pos.get(b.id); if (!pb) continue;
      let dx = pa.x - pb.x, dy = pa.y - pb.y;
      let d2 = dx*dx + dy*dy + 0.1;
      const f = repel / d2;
      const d = Math.sqrt(d2);
      fx += (dx / d) * f;
      fy += (dy / d) * f;
    }
    // center pull
    fx += (size.w / 2 - pa.x) * 0.002;
    fy += (size.h / 2 - pa.y) * 0.002;
    const va = sim.vel.get(a.id);
    va.fx = fx; va.fy = fy;
  }
  // springs
  for (const e of edges) {
    const pa = sim.pos.get(e.source);
    const pb = sim.pos.get(e.target);
    if (!pa || !pb) continue;
    const dx = pb.x - pa.x, dy = pb.y - pa.y;
    const d = Math.sqrt(dx*dx + dy*dy) + 0.001;
    const force = (d - restLen) * k;
    const ux = dx / d, uy = dy / d;
    const va = sim.vel.get(e.source);
    const vb = sim.vel.get(e.target);
    va.fx = (va.fx || 0) + ux * force;
    va.fy = (va.fy || 0) + uy * force;
    vb.fx = (vb.fx || 0) - ux * force;
    vb.fy = (vb.fy || 0) - uy * force;
  }
  // integrate
  for (const n of nodes) {
    const p = sim.pos.get(n.id);
    const v = sim.vel.get(n.id);
    if (!p || !v) continue;
    v.x = (v.x + (v.fx || 0) * 0.05) * damp;
    v.y = (v.y + (v.fy || 0) * 0.05) * damp;
    p.x += v.x;
    p.y += v.y;
    // bounds
    p.x = Math.max(margin, Math.min(size.w - margin, p.x));
    p.y = Math.max(margin, Math.min(size.h - margin, p.y));
    v.fx = 0; v.fy = 0;
  }
}

window.NPTForceGraph = { ForceGraph };
