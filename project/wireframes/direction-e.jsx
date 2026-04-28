// Direction E — EXCALIDRAW WHITEBOARD
// Concept: the visualization IS an infinite whiteboard. Frames and heap
// objects are draggable cards. Arrows are hand-drawn-style. User can pin,
// rearrange, hide things — the system suggests a layout but you can override.
// "Stack as physical cards that slide" — call/return animates a card flying in.

function DirectionE() {
  return (
    <div className="sketch-box" style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#fafaf2' }}>
      <ChromeBar title="E — Excalidraw whiteboard, draggable everything" />

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', height: 'calc(100% - 80px)' }}>
        <div style={{ padding: 12, borderRight: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.02)' }}>
          <div className="wf-hand" style={{ fontSize: 14, color: '#888', marginBottom: 6 }}>code</div>
          <CodeBlock activeLine={4} fontSize={11} />
          <div className="wf-hand" style={{ fontSize: 13, color: '#888', marginTop: 14 }}>
            stdout
          </div>
          <div className="sketch-box dashed thin" style={{ padding: 8, marginTop: 4, fontFamily: 'JetBrains Mono', fontSize: 10, minHeight: 50 }}>
            (empty)
          </div>
        </div>

        {/* whiteboard */}
        <div style={{ position: 'relative', overflow: 'hidden',
          background: 'radial-gradient(circle, rgba(0,0,0,0.06) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}>
          {/* recursion stack as physical cards */}
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{
              position: 'absolute',
              left: 30 + i * 14,
              top: 30 + i * 22,
              width: 200,
              padding: 8,
              background: i === 3 ? '#fff' : '#f5f3eb',
              border: i === 3 ? '2px solid var(--accent)' : '1.5px solid #1a1a1a',
              borderRadius: 6,
              transform: `rotate(${(i - 1.5) * 1.4}deg)`,
              boxShadow: `${2 + i}px ${2 + i}px 0 rgba(0,0,0,0.12)`,
              zIndex: i + 1,
            }}>
              <div className="wf-mono" style={{ fontSize: 10, color: '#888' }}>
                {i === 0 ? '<module>' : `factorial(n=${4 - i + 1})`}
              </div>
              <div className="wf-mono" style={{ fontSize: 11, marginTop: 4 }}>
                {i === 0 ? "fruits, aliases, answer" : `n = ${4 - i + 1}`}
              </div>
              {i === 3 && <div className="wf-hand" style={{ fontSize: 13, color: 'var(--accent)', marginTop: 4 }}>← active</div>}
            </div>
          ))}

          <div className="label-tag" style={{ left: 200, top: 18 }}>stack as cards</div>

          {/* heap area */}
          <div style={{
            position: 'absolute', left: 320, top: 100,
            width: 150, padding: 10,
            background: '#fffce8',
            border: '1.5px solid #1a1a1a',
            borderRadius: 6,
            transform: 'rotate(-1deg)',
          }}>
            <div className="wf-hand" style={{ fontSize: 14, color: 'var(--accent)' }}>list</div>
            <div className="wf-mono" style={{ fontSize: 10, marginTop: 4 }}>
              ['apple',<br/>
              &nbsp;'kiwi',<br/>
              &nbsp;'mango']
            </div>
          </div>

          {/* hand-drawn arrows */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 600 280">
            <HandArrow x1={230} y1={50} x2={325} y2={120} color="var(--accent-2)" width={1.8} label="fruits →" />
            <HandArrow x1={230} y1={66} x2={325} y2={130} color="var(--accent-2)" width={1.8} dashed label="aliases →" />
          </svg>

          <div className="label-tag" style={{ left: 340, top: 70, transform: 'rotate(2deg)', background: '#cde7ff' }}>
            two names, same list!
          </div>

          {/* small toolbar */}
          <div style={{ position: 'absolute', right: 14, top: 14, display: 'flex', gap: 6 }}>
            {['✋', '🖊', '↻', '⊕'].map((g, i) => (
              <div key={i} className="sketch-box thin" style={{
                width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: '#fff', fontSize: 14,
              }}>{g}</div>
            ))}
          </div>

          <div className="wf-hand" style={{ position: 'absolute', bottom: 14, right: 18, fontSize: 12, color: '#888' }}>
            drag · pin · hide · auto-layout
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '6px 14px', borderTop: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.04)' }}>
        <Scrubber />
      </div>
    </div>
  );
}

window.DirectionE = DirectionE;
