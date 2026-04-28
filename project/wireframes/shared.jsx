// Shared sketchy primitives used across all five directions.

const SAMPLE_CODE = [
  { ln: 1, txt: "def factorial(n):" },
  { ln: 2, txt: "    if n <= 1:" },
  { ln: 3, txt: "        return 1" },
  { ln: 4, txt: "    return n * factorial(n-1)" },
  { ln: 5, txt: "" },
  { ln: 6, txt: "fruits = ['apple', 'kiwi', 'mango']" },
  { ln: 7, txt: "aliases = fruits         # alias!" },
  { ln: 8, txt: "fruits.append('cherry')" },
  { ln: 9, txt: "answer = factorial(4)" },
];

// hand-drawn-feeling sketch arrow (jittered cubic)
function HandArrow({ x1, y1, x2, y2, color = "#1a1a1a", width = 1.5, dashed = false, label }) {
  const mx = (x1 + x2) / 2 + (Math.sin(x1 * 0.13) * 6);
  const my = (y1 + y2) / 2 + (Math.cos(y1 * 0.17) * 6);
  const angle = Math.atan2(y2 - my, x2 - mx);
  const ah = 7;
  const a1x = x2 - ah * Math.cos(angle - 0.4);
  const a1y = y2 - ah * Math.sin(angle - 0.4);
  const a2x = x2 - ah * Math.cos(angle + 0.4);
  const a2y = y2 - ah * Math.sin(angle + 0.4);
  return (
    <g>
      <path d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
        stroke={color} strokeWidth={width} fill="none"
        strokeLinecap="round" strokeDasharray={dashed ? "4 3" : "none"} />
      <path d={`M ${a1x} ${a1y} L ${x2} ${y2} L ${a2x} ${a2y}`}
        stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
      {label && (
        <text x={mx + 8} y={my - 4} fontFamily="Caveat, cursive" fontSize="14" fill={color}>
          {label}
        </text>
      )}
    </g>
  );
}

// bounding-box-like sketchy rect (4-corner ticks, not a real rect)
function SketchTickFrame({ x, y, w, h, color = "#1a1a1a" }) {
  const t = 8;
  return (
    <g stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round">
      <path d={`M ${x} ${y + t} L ${x} ${y} L ${x + t} ${y}`} />
      <path d={`M ${x + w - t} ${y} L ${x + w} ${y} L ${x + w} ${y + t}`} />
      <path d={`M ${x + w} ${y + h - t} L ${x + w} ${y + h} L ${x + w - t} ${y + h}`} />
      <path d={`M ${x + t} ${y + h} L ${x} ${y + h} L ${x} ${y + h - t}`} />
    </g>
  );
}

function CodeBlock({ activeLine = 4, lines = SAMPLE_CODE, height, fontSize = 13 }) {
  return (
    <div className="wf-mono" style={{ fontSize, lineHeight: '20px', height }}>
      {lines.map((l) => (
        <div
          key={l.ln}
          className={"code-line " + (l.ln === activeLine ? "active" : "")}
          style={{ fontSize }}
        >
          <span className="ln">{l.ln}</span>
          <span>{l.txt || " "}</span>
        </div>
      ))}
    </div>
  );
}

// caption underneath each artboard - what the direction is about
function DirectionCaption({ name, bullets }) {
  return (
    <div className="wf-ui" style={{ marginTop: 14, fontSize: 12, color: '#4a4a4a', lineHeight: 1.5 }}>
      <div className="wf-hand" style={{ fontSize: 22, color: '#1a1a1a', marginBottom: 4 }}>{name}</div>
      <ul style={{ margin: 0, paddingLeft: 16 }}>
        {bullets.map((b, i) => <li key={i}>{b}</li>)}
      </ul>
    </div>
  );
}

// Timeline scrubber (used by several directions)
function Scrubber({ steps = 47, current = 23, ticks = true, label = "step 23 / 47" }) {
  return (
    <div style={{ position: 'relative', height: 38, padding: '4px 0' }}>
      <div style={{ position: 'relative', height: 16, marginTop: 6 }}>
        <div style={{
          position: 'absolute', top: 6, left: 0, right: 0, height: 3,
          background: '#dcd9cf', borderRadius: 2,
        }} />
        <div style={{
          position: 'absolute', top: 6, left: 0, width: `${(current/steps)*100}%`,
          height: 3, background: '#1a1a1a', borderRadius: 2,
        }} />
        {ticks && Array.from({length: 8}).map((_, i) => {
          const isActive = i / 7 < current / steps;
          return <div key={i} style={{
            position: 'absolute', top: 2, left: `${(i/7)*100}%`,
            width: 1, height: 11,
            background: isActive ? '#1a1a1a' : '#aaa',
          }} />;
        })}
        <div style={{
          position: 'absolute', top: 0, left: `calc(${(current/steps)*100}% - 7px)`,
          width: 14, height: 14, borderRadius: '50%',
          background: 'var(--accent)', border: '2px solid #1a1a1a',
        }} />
      </div>
      <div className="wf-mono" style={{ fontSize: 10, color: '#888', marginTop: 6 }}>
        {label}
      </div>
    </div>
  );
}

// little chrome bar (window-like) used at the top of each artboard
function ChromeBar({ title }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '6px 10px', borderBottom: '1.5px dashed #1a1a1a',
      background: 'rgba(0,0,0,0.03)',
    }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', border: '1px solid #1a1a1a' }} />
      <div style={{ width: 8, height: 8, borderRadius: '50%', border: '1px solid #1a1a1a' }} />
      <div style={{ width: 8, height: 8, borderRadius: '50%', border: '1px solid #1a1a1a' }} />
      <div className="wf-hand" style={{ marginLeft: 10, fontSize: 14, color: '#4a4a4a' }}>
        {title}
      </div>
      <div style={{ flex: 1 }} />
      <div className="wf-mono" style={{ fontSize: 10, color: '#888' }}>NewPythonTutor</div>
    </div>
  );
}

Object.assign(window, {
  SAMPLE_CODE, HandArrow, SketchTickFrame, CodeBlock, DirectionCaption,
  Scrubber, ChromeBar,
});
