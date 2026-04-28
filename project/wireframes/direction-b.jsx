// Direction B — TIMELINE-FIRST FILMSTRIP
// Concept: the timeline scrubber is THE primary navigation. Below it, a
// horizontal "filmstrip" of mini-snapshots. Variables get sparkline strips
// showing every value over time. Pin a variable to see its full history.
// Heap is small/secondary; you scrub through changes like a video.

function DirectionB() {
  return (
    <div className="sketch-box" style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#1f1e1c', color: '#f3f2ec' }}>
      <ChromeBar title="B — Timeline-first, sparklines per variable" />

      <div style={{ padding: 14, height: 'calc(100% - 38px)', display: 'flex', flexDirection: 'column', gap: 10 }}>

        {/* hero scrubber */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '10px 14px', borderRadius: 4, border: '1.5px dashed rgba(255,255,255,0.4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span className="wf-hand" style={{ fontSize: 22 }}>▶</span>
            <span className="wf-hand" style={{ fontSize: 18, color: '#d4a017' }}>scrub through execution like a video</span>
          </div>
          <div style={{ filter: 'invert(0.95) hue-rotate(180deg)' }}>
            <Scrubber steps={47} current={31} label="step 31 of 47 · line 8 · factorial(n=2)" />
          </div>
        </div>

        {/* filmstrip - mini snapshots */}
        <div>
          <div className="wf-hand" style={{ fontSize: 14, color: '#aaa', marginBottom: 4 }}>filmstrip</div>
          <div style={{ display: 'flex', gap: 4, overflow: 'hidden' }}>
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} style={{
                width: 56, height: 50, flexShrink: 0,
                background: i === 11 ? 'rgba(232,93,58,0.3)' : 'rgba(255,255,255,0.04)',
                border: i === 11 ? '1.5px solid var(--accent)' : '1px solid rgba(255,255,255,0.15)',
                borderRadius: 3, position: 'relative',
              }}>
                <div className="wf-mono" style={{ fontSize: 8, color: '#888', padding: 2 }}>{i+14}</div>
                <div className="scribble" style={{ position: 'absolute', inset: 8, opacity: 0.5 }} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 10, flex: 1 }}>
          {/* left - code */}
          <div className="sketch-box thin dark" style={{ padding: 10 }}>
            <div className="wf-hand" style={{ fontSize: 14, color: '#aaa', marginBottom: 4 }}>code</div>
            <div className="wf-mono" style={{ fontSize: 12, lineHeight: 1.7 }}>
              {SAMPLE_CODE.slice(0, 8).map(l => (
                <div key={l.ln} style={{
                  color: l.ln === 4 ? '#fff' : '#888',
                  background: l.ln === 4 ? 'rgba(232,93,58,0.2)' : 'none',
                  borderLeft: l.ln === 4 ? '2px solid var(--accent)' : '2px solid transparent',
                  padding: '0 6px',
                }}>
                  <span style={{ color: '#666' }}>{String(l.ln).padStart(2,' ')}</span> {l.txt}
                </div>
              ))}
            </div>
          </div>

          {/* right - sparklines per var */}
          <div>
            <div className="wf-hand" style={{ fontSize: 14, color: '#aaa', marginBottom: 4 }}>variables × time (sparklines)</div>
            {[
              { name: 'fruits', kind: 'list', shape: 'flat-then-grow' },
              { name: 'aliases', kind: 'list (alias of fruits)', shape: 'late-flat' },
              { name: 'answer', kind: 'int', shape: 'late-spike' },
              { name: 'n', kind: 'int (in factorial)', shape: 'pulse' },
            ].map((v, i) => (
              <div key={v.name} style={{
                display: 'grid', gridTemplateColumns: '120px 1fr 60px',
                alignItems: 'center', gap: 10,
                padding: '6px 8px', borderBottom: '1px dashed rgba(255,255,255,0.15)',
              }}>
                <div className="wf-mono" style={{ fontSize: 12 }}>
                  <div>{v.name}</div>
                  <div style={{ fontSize: 9, color: '#888' }}>{v.kind}</div>
                </div>
                {/* sparkline placeholder */}
                <svg viewBox="0 0 200 24" style={{ width: '100%', height: 24 }}>
                  <line x1="0" y1="20" x2="200" y2="20" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />
                  {v.shape === 'flat-then-grow' && (
                    <path d="M 0 18 L 80 18 L 90 14 L 130 14 L 140 9 L 200 9" stroke="#d4a017" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                  )}
                  {v.shape === 'late-flat' && (
                    <path d="M 70 18 L 200 18" stroke="#d4a017" strokeWidth="1.5" fill="none" strokeDasharray="3 2" />
                  )}
                  {v.shape === 'late-spike' && (
                    <path d="M 180 20 L 195 6" stroke="#2a6fdb" strokeWidth="1.5" fill="none" />
                  )}
                  {v.shape === 'pulse' && (
                    <path d="M 100 20 L 110 8 L 120 16 L 130 4 L 140 12 L 150 20" stroke="#2d8a5f" strokeWidth="1.5" fill="none" />
                  )}
                  {/* marker for current step */}
                  <line x1="124" y1="0" x2="124" y2="24" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 2" />
                </svg>
                <div className="wf-mono" style={{ fontSize: 11, color: '#d4a017' }}>
                  {v.name === 'fruits' ? "[…,'cherry']" :
                   v.name === 'aliases' ? "(same)" :
                   v.name === 'answer' ? "—" : "2"}
                </div>
              </div>
            ))}
            <div className="wf-hand" style={{ fontSize: 12, color: '#888', marginTop: 8 }}>
              click a row → focus mode (only this var)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

window.DirectionB = DirectionB;
