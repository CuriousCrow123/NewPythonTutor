// Direction F — CONSOLIDATED LAYOUT (the chosen one)
// Left column: Monaco editor (editable) stacked with stdin/stdout
// Right: tabbed visualization (Frames+Heap, Force Graph, ...more)
// Bottom: full-width timeline scrubber
// Goal: confirm the structural layout before going hi-fi dark/IDE.

function DirectionF() {
  const [tab, setTab] = React.useState('frames');
  const [leftCollapsed, setLeftCollapsed] = React.useState(false);
  return (
    <div className="sketch-box" style={{ width: '100%', height: '100%', overflow: 'hidden', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }}>
      <ChromeBar title="F — chosen layout · code+IO (collapsible) · tabbed viz · timeline" />

      {/* main row */}
      <div style={{ display: 'grid', gridTemplateColumns: leftCollapsed ? '32px 1fr' : '380px 1fr', flex: 1, minHeight: 0, transition: 'grid-template-columns 220ms ease' }}>

        {/* LEFT COLUMN: code + io stacked (collapsible) */}
        {leftCollapsed ? (
          <div
            onClick={() => setLeftCollapsed(false)}
            style={{
              borderRight: '1.5px dashed #1a1a1a',
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              padding: '10px 0', cursor: 'pointer', background: 'rgba(0,0,0,0.03)',
              gap: 12,
            }}
            title="expand code panel"
          >
            <span className="wf-mono" style={{ fontSize: 13, color: '#1a1a1a' }}>▸</span>
            <span className="wf-hand" style={{ fontSize: 14, color: '#666', writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
              code · i/o
            </span>
            <span className="pill warm" style={{ fontSize: 9 }}>L8</span>
          </div>
        ) : (
        <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1.5px dashed #1a1a1a', position: 'relative' }}>
          {/* collapse handle */}
          <button
            onClick={() => setLeftCollapsed(true)}
            style={{
              position: 'absolute', top: 8, right: 8, zIndex: 5,
              width: 22, height: 22, borderRadius: 4,
              border: '1.5px solid #1a1a1a', background: 'var(--paper)',
              cursor: 'pointer', fontFamily: 'JetBrains Mono', fontSize: 11,
              padding: 0, lineHeight: '18px',
            }}
            title="collapse code panel"
          >◂</button>
          {/* code (monaco) */}
          <div style={{ flex: 1.7, padding: 10, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span className="wf-hand" style={{ fontSize: 16 }}>code · monaco · editable</span>
              <span className="wf-mono" style={{ fontSize: 10, color: '#888' }}>main.py · py 3</span>
            </div>
            <div className="sketch-box thin" style={{ flex: 1, padding: '8px 6px', background: '#fff', minHeight: 0, overflow: 'hidden' }}>
              <CodeBlock activeLine={8} fontSize={12} />
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <span className="pill warm" style={{ fontSize: 11 }}>▶ run</span>
              <span className="pill" style={{ fontSize: 11 }}>↻ live</span>
              <span className="pill" style={{ fontSize: 11 }}>● breakpoint</span>
              <span className="pill" style={{ fontSize: 11, marginLeft: 'auto' }}>⤴ share</span>
            </div>
          </div>

          {/* io — stdin & stdout stacked or split */}
          <div style={{ flex: 1, padding: 10, borderTop: '1.5px dashed #1a1a1a', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="wf-hand" style={{ fontSize: 16, marginBottom: 4 }}>i/o</div>
            <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: 6, flex: 1, minHeight: 0 }}>
              <div className="sketch-box dashed thin" style={{ padding: 8, fontSize: 11, fontFamily: 'JetBrains Mono', background: '#fff', overflow: 'hidden' }}>
                <span style={{ color: '#888', fontSize: 10 }}>stdin ▸ editable</span><br/>
                4<br/>
              </div>
              <div className="sketch-box thin" style={{ padding: 8, fontSize: 11, fontFamily: 'JetBrains Mono', background: '#1f1e1c', color: '#f3f2ec', overflow: 'hidden' }}>
                <span style={{ color: '#888', fontSize: 10 }}>stdout ▸</span><br/>
                <span style={{ color: '#d4a017' }}>answer = 24</span>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* RIGHT: tabbed viz */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {/* tab bar */}
          <div style={{ display: 'flex', gap: 0, padding: '6px 10px 0', borderBottom: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.03)', alignItems: 'flex-end' }}>
            {[
              { id: 'frames', label: 'frames + heap', desc: 'classic-but-better' },
              { id: 'graph', label: 'force graph', desc: 'focus rings' },
              { id: 'history', label: 'history strip', desc: 'pinned · per-object' },
              { id: 'inline', label: 'inline gutter', desc: 'values next to code' },
              { id: 'add', label: '＋', desc: '' },
            ].map(t => (
              <div key={t.id}
                onClick={() => t.id !== 'add' && setTab(t.id)}
                style={{
                  padding: '7px 14px 8px', cursor: 'pointer',
                  borderTopLeftRadius: 4, borderTopRightRadius: 4,
                  border: '1.5px solid #1a1a1a',
                  borderBottom: tab === t.id ? '1.5px solid var(--paper)' : '1.5px solid #1a1a1a',
                  background: tab === t.id ? 'var(--paper)' : 'rgba(0,0,0,0.04)',
                  marginBottom: '-1.5px', marginRight: 4,
                  fontSize: 12, fontFamily: 'Inter, sans-serif',
                  fontWeight: tab === t.id ? 600 : 400,
                  color: tab === t.id ? '#1a1a1a' : '#666',
                }}>
                {t.label}
                {t.desc && <span className="wf-hand" style={{ marginLeft: 6, color: '#888', fontSize: 12, fontWeight: 400 }}>{t.desc}</span>}
              </div>
            ))}
            <div style={{ flex: 1 }} />
            <span className="wf-hand" style={{ fontSize: 13, color: '#888', paddingBottom: 6 }}>tabs are user-pickable views ↑</span>
          </div>

          {/* tab content */}
          <div style={{ flex: 1, padding: 14, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
            {tab === 'frames' && <FramesAndHeapPreview />}
            {tab === 'graph' && <ForceGraphPreview />}
            {tab === 'history' && <HistoryStripPreview />}
            {tab === 'inline' && <InlineGutterPreview />}
          </div>
        </div>
      </div>

      {/* BOTTOM: full-width timeline */}
      <div style={{ borderTop: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.04)', padding: '8px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="pill" style={{ fontSize: 12 }}>⏮</span>
          <span className="pill" style={{ fontSize: 12 }}>◀</span>
          <span className="pill warm" style={{ fontSize: 12 }}>▶</span>
          <span className="pill" style={{ fontSize: 12 }}>▶▶</span>
          <span className="pill" style={{ fontSize: 12 }}>⏭</span>
          <div style={{ flex: 1 }}>
            <Scrubber steps={47} current={23} label="step 23 / 47 · line 8 · factorial(n=2) · 'cherry' just appended" />
          </div>
          <span className="wf-mono" style={{ fontSize: 10, color: '#888' }}>1×</span>
        </div>
      </div>
    </div>
  );
}

// ---- preview content for each tab ----

function FramesAndHeapPreview() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 14, height: '100%' }}>
      <div>
        <div className="wf-hand" style={{ fontSize: 14, color: '#888' }}>frames</div>
        <div className="sketch-box thin" style={{ padding: 8, marginTop: 4 }}>
          <div className="wf-mono" style={{ fontSize: 10, color: '#888' }}>&lt;module&gt;</div>
          <div className="wf-mono" style={{ fontSize: 11, lineHeight: 1.7 }}>
            fruits → <span className="pill warm" style={{ fontSize: 9 }}>L1</span><br/>
            aliases → <span className="pill warm" style={{ fontSize: 9 }}>L1</span><br/>
            answer → 24
          </div>
        </div>
        <div className="sketch-box thin" style={{ padding: 8, marginTop: 6, borderColor: 'var(--accent)', borderWidth: 2 }}>
          <div className="wf-mono" style={{ fontSize: 10, color: 'var(--accent)' }}>factorial(n=2) ←</div>
          <div className="wf-mono" style={{ fontSize: 11 }}>n → 2</div>
        </div>
      </div>
      <div>
        <div className="wf-hand" style={{ fontSize: 14, color: '#888' }}>heap</div>
        <div className="sketch-box thin" style={{ padding: 8, marginTop: 4 }}>
          <span className="pill warm" style={{ fontSize: 9 }}>L1</span> <span className="wf-mono" style={{ fontSize: 10, color: '#888' }}>list · 2 refs</span>
          <div className="wf-mono" style={{ fontSize: 11, marginTop: 4 }}>
            ['apple','kiwi','mango', <span style={{ background: 'rgba(212,160,23,0.4)' }}>'cherry'</span>]
          </div>
        </div>
      </div>
    </div>
  );
}

function ForceGraphPreview() {
  return (
    <svg viewBox="0 0 600 320" style={{ width: '100%', height: '100%' }}>
      <circle cx="300" cy="160" r="55" fill="none" stroke="rgba(232,93,58,0.4)" strokeDasharray="3 3" />
      <circle cx="300" cy="160" r="120" fill="none" stroke="rgba(0,0,0,0.15)" strokeDasharray="3 3" />
      <text x="300" y="50" fill="#888" fontFamily="Caveat" fontSize="13" textAnchor="middle">2 hops · dimmed</text>
      <text x="300" y="100" fill="#666" fontFamily="Caveat" fontSize="13" textAnchor="middle">1 hop</text>
      <rect x="245" y="145" width="110" height="32" rx="4" fill="#fff" stroke="var(--accent)" strokeWidth="2" />
      <text x="300" y="166" fill="#1a1a1a" fontFamily="JetBrains Mono" fontSize="11" textAnchor="middle">list L1</text>
      <HandArrow x1={150} y1={130} x2={245} y2={150} color="var(--accent)" label="aliased" />
      <rect x="80" y="115" width="80" height="26" rx="3" fill="#fff" stroke="#1a1a1a" />
      <text x="120" y="133" fill="#1a1a1a" fontFamily="JetBrains Mono" fontSize="11" textAnchor="middle">aliases</text>
      <rect x="80" y="170" width="80" height="26" rx="3" fill="#fff" stroke="#1a1a1a" />
      <text x="120" y="188" fill="#1a1a1a" fontFamily="JetBrains Mono" fontSize="11" textAnchor="middle">fruits</text>
      <HandArrow x1={150} y1={185} x2={245} y2={170} color="var(--accent)" />
      {[{x:430,y:120,t:"'apple'"},{x:460,y:160,t:"'kiwi'"},{x:445,y:210,t:"'mango'"},{x:400,y:235,t:"'cherry'",g:true}].map((n,i)=>(
        <g key={i}>
          <HandArrow x1={355} y1={161} x2={n.x-22} y2={n.y} color={n.g?"var(--accent)":"#888"} dashed={!n.g} width={1} />
          <rect x={n.x-26} y={n.y-9} width="52" height="18" rx="3" fill={n.g?"rgba(232,93,58,0.15)":"#fff"} stroke={n.g?"var(--accent)":"#666"} />
          <text x={n.x} y={n.y+4} fontFamily="JetBrains Mono" fontSize="9" textAnchor="middle">{n.t}</text>
        </g>
      ))}
    </svg>
  );
}

function HistoryStripPreview() {
  return (
    <div>
      <div className="wf-hand" style={{ fontSize: 14, color: '#888', marginBottom: 6 }}>
        pinned <span className="pill warm" style={{ fontSize: 10 }}>L1</span> · every mutation it ever had
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          { s: 5, v: "[]", e: "created" },
          { s: 6, v: "['apple','kiwi','mango']", e: "literal" },
          { s: 12, v: "['apple','kiwi','mango']", e: "alias bound" },
          { s: 23, v: "['apple','kiwi','mango','cherry']", e: ".append('cherry')", now: true },
        ].map((h, i) => (
          <div key={i} className="sketch-box thin" style={{
            padding: 8, fontSize: 11, minWidth: 180,
            borderColor: h.now ? 'var(--accent)' : '#1a1a1a',
            borderWidth: h.now ? 2 : 1,
          }}>
            <div className="wf-mono" style={{ fontSize: 9, color: '#888' }}>step {h.s} · {h.e}</div>
            <div className="wf-mono" style={{ fontSize: 11, marginTop: 2 }}>{h.v}</div>
            {h.now && <div className="wf-hand" style={{ fontSize: 12, color: 'var(--accent)' }}>← now</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function InlineGutterPreview() {
  return (
    <div className="wf-mono" style={{ fontSize: 11, lineHeight: '22px' }}>
      {[
        { ln: 6, c: "fruits = ['apple','kiwi','mango']", v: "→ list L1 [3]" },
        { ln: 7, c: "aliases = fruits", v: "→ list L1  same" },
        { ln: 8, c: "fruits.append('cherry')", v: "→ list L1 grew", a: true },
        { ln: 9, c: "answer = factorial(4)", v: "(running)" },
      ].map((r, i) => (
        <div key={i} style={{
          display: 'grid', gridTemplateColumns: '24px 1fr 200px', gap: 10,
          background: r.a ? 'rgba(232,93,58,0.1)' : 'transparent',
          borderLeft: r.a ? '2px solid var(--accent)' : '2px solid transparent',
          padding: '0 8px',
        }}>
          <span style={{ color: '#aaa' }}>{r.ln}</span>
          <span>{r.c}</span>
          <span className="wf-hand" style={{ fontSize: 14, color: r.a ? 'var(--accent)' : '#888', borderLeft: '2px dotted #ccc', paddingLeft: 8 }}>{r.v}</span>
        </div>
      ))}
    </div>
  );
}

window.DirectionF = DirectionF;
