// Direction D — FORCE-GRAPH WITH FOCUS RINGS (your novel pick, scaled up)
// Concept: heap is a real force-directed graph in a dark canvas. But anti-
// spaghetti rules: arrows only render for the FOCUSED subgraph (one click
// from the active variable). Other refs collapse to small dots/badges.
// Concentric "rings of relevance": frame center → reachable in 1 hop → 2 hops.

function DirectionD() {
  return (
    <div className="sketch-box dark" style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#1a1a1a', color: '#f3f2ec' }}>
      <ChromeBar title="D — Force graph + focus rings (no spaghetti)" />

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', height: 'calc(100% - 80px)' }}>
        <div style={{ padding: 12, borderRight: '1px dashed rgba(255,255,255,0.2)' }}>
          <div className="wf-hand" style={{ fontSize: 14, color: '#aaa', marginBottom: 6 }}>code</div>
          <div className="wf-mono" style={{ fontSize: 11, lineHeight: 1.7 }}>
            {SAMPLE_CODE.map(l => (
              <div key={l.ln} style={{ color: l.ln === 8 ? '#fff' : '#888',
                background: l.ln === 8 ? 'rgba(232,93,58,0.2)' : 'none' }}>
                <span style={{ color: '#555' }}>{l.ln}</span> {l.txt}
              </div>
            ))}
          </div>
          <div className="wf-hand" style={{ fontSize: 14, color: '#aaa', margin: '14px 0 4px' }}>focus</div>
          <div className="pill warm" style={{ fontSize: 12 }}>fruits</div>
          <div className="wf-hand" style={{ fontSize: 12, color: '#888', marginTop: 8 }}>
            click any node →<br/>refocus the graph
          </div>
        </div>

        {/* graph canvas */}
        <div style={{ position: 'relative' }}>
          <svg viewBox="0 0 600 360" style={{ width: '100%', height: '100%' }}>
            {/* concentric rings */}
            <circle cx="300" cy="180" r="60" fill="none" stroke="rgba(232,93,58,0.4)" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="300" cy="180" r="130" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="300" cy="180" r="200" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="3 3" />

            <text x="300" y="50" fill="#888" fontFamily="Caveat" fontSize="14" textAnchor="middle">2 hops away (dimmed)</text>
            <text x="300" y="115" fill="#aaa" fontFamily="Caveat" fontSize="14" textAnchor="middle">1 hop</text>
            <text x="300" y="150" fill="var(--accent)" fontFamily="Caveat" fontSize="16" textAnchor="middle" fontWeight="600">focus</text>

            {/* center: focused list */}
            <g>
              <rect x="245" y="165" width="110" height="34" rx="4" fill="#2a2a28" stroke="var(--accent)" strokeWidth="2" />
              <text x="300" y="178" fill="#fff" fontFamily="JetBrains Mono" fontSize="10" textAnchor="middle">list #L1</text>
              <text x="300" y="192" fill="#d4a017" fontFamily="JetBrains Mono" fontSize="10" textAnchor="middle">[4 items]</text>
            </g>

            {/* 1-hop: aliases (variable bound), and items (strings) */}
            <HandArrow x1={170} y1={150} x2={245} y2={172} color="var(--accent)" width={1.8} label="aliased" />
            <g>
              <rect x="100" y="135" width="80" height="26" rx="3" fill="#2a2a28" stroke="#aaa" />
              <text x="140" y="153" fill="#aaa" fontFamily="JetBrains Mono" fontSize="10" textAnchor="middle">aliases</text>
            </g>

            <HandArrow x1={170} y1={210} x2={245} y2={188} color="var(--accent)" width={1.8} />
            <g>
              <rect x="100" y="195" width="80" height="26" rx="3" fill="#2a2a28" stroke="#aaa" />
              <text x="140" y="213" fill="#aaa" fontFamily="JetBrains Mono" fontSize="10" textAnchor="middle">fruits</text>
            </g>

            {/* item nodes - small */}
            {[
              { x: 410, y: 130, t: "'apple'" },
              { x: 450, y: 175, t: "'kiwi'" },
              { x: 440, y: 230, t: "'mango'" },
              { x: 395, y: 255, t: "'cherry'", glow: true },
            ].map((n, i) => (
              <g key={i}>
                <HandArrow x1={355} y1={182 + (i - 1.5) * 4} x2={n.x - 18} y2={n.y} color={n.glow ? "var(--accent)" : "rgba(255,255,255,0.3)"} width={1} dashed={!n.glow} />
                <rect x={n.x - 26} y={n.y - 9} width="52" height="18" rx="3"
                  fill={n.glow ? "rgba(232,93,58,0.2)" : "#2a2a28"}
                  stroke={n.glow ? "var(--accent)" : "#666"} />
                <text x={n.x} y={n.y + 4} fill={n.glow ? "#fff" : "#aaa"} fontFamily="JetBrains Mono" fontSize="9" textAnchor="middle">{n.t}</text>
              </g>
            ))}

            {/* dimmed 2-hop nodes - just dots */}
            {[
              { x: 80, y: 60, t: "answer" }, { x: 540, y: 80, t: "factorial" },
              { x: 540, y: 290, t: "n" }, { x: 80, y: 310, t: "<module>" },
            ].map((n, i) => (
              <g key={i} opacity="0.4">
                <circle cx={n.x} cy={n.y} r="4" fill="#888" />
                <text x={n.x + 8} y={n.y + 4} fill="#888" fontFamily="JetBrains Mono" fontSize="9">{n.t}</text>
              </g>
            ))}

            {/* focus glow on cherry */}
            <text x="395" y="280" fill="var(--accent)" fontFamily="Caveat" fontSize="13" textAnchor="middle">just appended</text>
          </svg>

          <div style={{ position: 'absolute', top: 8, right: 12 }} className="wf-mono" >
            <span style={{ fontSize: 10, color: '#888' }}>filters: </span>
            <span className="pill" style={{ background: '#2a2a28', color: '#aaa', borderColor: '#666', fontSize: 10 }}>1 hop</span>
            <span className="pill" style={{ background: '#2a2a28', color: '#aaa', borderColor: '#666', marginLeft: 4, fontSize: 10 }}>hide builtins</span>
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '6px 14px', borderTop: '1px dashed rgba(255,255,255,0.2)' }}>
        <div style={{ filter: 'invert(0.95) hue-rotate(180deg)' }}><Scrubber /></div>
      </div>
    </div>
  );
}

window.DirectionD = DirectionD;
