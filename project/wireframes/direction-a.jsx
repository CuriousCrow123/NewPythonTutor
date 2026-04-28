// Direction A — INLINE-HEAP BADGES (anti-arrow approach)
// Concept: instead of arrows from variables to heap, give every heap object
// a SHORT colored badge name (e.g. #L1, #L2). Variables show the badge inline.
// Aliasing becomes obvious: two variables show the same #L1 badge.
// Hovering or clicking a badge highlights every reference. No arrow spaghetti.

function DirectionA() {
  return (
    <div className="sketch-box" style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      <ChromeBar title="A — Inline badges, no arrows" />

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr 280px', height: 'calc(100% - 38px)' }}>

        {/* CODE */}
        <div style={{ padding: 12, borderRight: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.02)' }}>
          <div className="wf-hand" style={{ fontSize: 16, color: '#888', marginBottom: 6 }}>code (monaco)</div>
          <CodeBlock activeLine={8} />
          <div style={{ marginTop: 18 }}>
            <div className="wf-hand" style={{ fontSize: 16, color: '#888', marginBottom: 4 }}>stdin / stdout</div>
            <div className="sketch-box dashed thin" style={{ padding: 8, fontFamily: 'JetBrains Mono', fontSize: 11, height: 70 }}>
              &gt; 4<br/>output: 24
            </div>
          </div>
        </div>

        {/* MIDDLE - frames + heap */}
        <div style={{ padding: 14, position: 'relative' }}>
          <div className="wf-hand" style={{ fontSize: 18, marginBottom: 8 }}>frames</div>

          <div className="sketch-box thin" style={{ padding: 8, marginBottom: 8 }}>
            <div className="wf-mono" style={{ fontSize: 11, color: '#888' }}>&lt;module&gt;</div>
            <div className="wf-mono" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.7 }}>
              fruits  → <span className="pill warm">#L1</span><br/>
              aliases → <span className="pill warm">#L1</span> <span className="wf-hand" style={{ color: '#e85d3a', fontSize: 14 }}>same!</span><br/>
              answer  → <span className="pill cool">24</span>
            </div>
          </div>

          <div className="sketch-box thin" style={{ padding: 8, marginBottom: 8, borderColor: 'var(--accent)', borderWidth: 2 }}>
            <div className="wf-mono" style={{ fontSize: 11, color: 'var(--accent)' }}>factorial(n=4)  ← active</div>
            <div className="wf-mono" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.7 }}>
              n      → <span className="pill cool">4</span><br/>
              return → <span className="pill cool">24</span>
            </div>
          </div>

          <div className="dotted-h" style={{ margin: '14px 0' }} />

          <div className="wf-hand" style={{ fontSize: 18, marginBottom: 8 }}>heap (badges, not arrows)</div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="sketch-box thin" style={{ padding: 8, minWidth: 200 }}>
              <span className="pill warm">#L1</span> <span className="wf-mono" style={{ fontSize: 11, color: '#888' }}>list · 2 refs</span>
              <div className="wf-mono" style={{ fontSize: 12, marginTop: 6 }}>
                ['apple', 'kiwi', 'mango', <span style={{ background: 'rgba(212, 160, 23, 0.4)' }}>'cherry'</span>]
              </div>
              <div className="wf-hand" style={{ fontSize: 13, color: 'var(--accent)', marginTop: 4 }}>
                ↳ just appended (diff highlight)
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT - history strip */}
        <div style={{ padding: 12, borderLeft: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.02)' }}>
          <div className="wf-hand" style={{ fontSize: 16, marginBottom: 6 }}>pinned: <span className="pill warm">#L1</span></div>
          <div className="wf-mono" style={{ fontSize: 10, color: '#888', marginBottom: 8 }}>history through time →</div>
          {[
            "['apple','kiwi','mango']",
            "['apple','kiwi','mango']",
            "['apple','kiwi','mango','cherry']",
            "['apple','kiwi','mango','cherry']",
          ].map((s, i) => (
            <div key={i} className="wf-mono" style={{
              fontSize: 10, padding: '4px 6px', marginBottom: 3,
              background: i === 2 ? 'rgba(232,93,58,0.15)' : 'transparent',
              border: i === 2 ? '1px solid var(--accent)' : '1px solid #ccc',
              borderRadius: 3,
            }}>
              <span style={{ color: '#888' }}>step {i*3 + 5}</span> {s}
            </div>
          ))}
        </div>
      </div>

      {/* timeline */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '6px 14px', borderTop: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.04)' }}>
        <Scrubber />
      </div>
    </div>
  );
}

window.DirectionA = DirectionA;
