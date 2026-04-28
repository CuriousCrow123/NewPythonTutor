// Direction C — NOTEBOOK COLUMNS (Bret Victor lineage)
// Concept: code on the left, on the RIGHT every line gets a "gutter"
// showing what value it produced THIS step. Inline. No separate viz panel
// in the default view. You can expand any value to see structure. Scales
// great because you only see what's relevant on the line you're on.
// Heap is on-demand: click a value to "explode" it into a side panel.

function DirectionC() {
  return (
    <div className="sketch-box" style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      <ChromeBar title="C — Inline gutters, values live next to code" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', height: 'calc(100% - 80px)' }}>

        <div style={{ padding: 14, position: 'relative' }}>
          <div className="wf-hand" style={{ fontSize: 14, color: '#888', marginBottom: 6 }}>
            ← code · values inline →
          </div>

          {/* code with right gutter showing values */}
          <div style={{ fontFamily: 'JetBrains Mono', fontSize: 12, lineHeight: '22px' }}>
            {[
              { ln: 6, code: "fruits = ['apple', 'kiwi', 'mango']", val: "list#1 [3 items]" },
              { ln: 7, code: "aliases = fruits", val: "list#1  ⤴ same as fruits" },
              { ln: 8, code: "fruits.append('cherry')", val: "list#1 grew → 4 items", active: true },
              { ln: 9, code: "answer = factorial(4)", val: "(running…)" },
              { ln: 1, code: "def factorial(n):", val: "", indent: 0 },
              { ln: 2, code: "    if n <= 1:", val: "n=4 · False", indent: 1 },
              { ln: 4, code: "    return n * factorial(n-1)", val: "calls factorial(3)…", indent: 1 },
              { ln: 2, code: "    if n <= 1:", val: "n=3 · False", indent: 2 },
              { ln: 4, code: "    return n * factorial(n-1)", val: "calls factorial(2)…", indent: 2 },
            ].map((row, i) => (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '24px 1fr 220px',
                alignItems: 'center', gap: 10, padding: '0 8px',
                background: row.active ? 'rgba(232,93,58,0.12)' : 'transparent',
                borderLeft: row.active ? '2px solid var(--accent)' : '2px solid transparent',
                marginLeft: (row.indent || 0) * 14,
              }}>
                <span style={{ color: '#aaa', fontSize: 10 }}>{row.ln}</span>
                <span>{row.code}</span>
                <span className="wf-hand" style={{
                  fontSize: 14,
                  color: row.active ? 'var(--accent)' : '#666',
                  borderLeft: '2px dotted #ccc',
                  paddingLeft: 8,
                }}>
                  {row.val}
                </span>
              </div>
            ))}
          </div>

          <div className="wf-hand" style={{ position: 'absolute', right: 14, top: 14, fontSize: 14, color: '#888' }}>
            recursion depth visible<br/>by indentation ↘
          </div>
        </div>

        {/* on-demand expansion panel */}
        <div style={{ padding: 12, borderLeft: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.02)' }}>
          <div className="wf-hand" style={{ fontSize: 14, color: '#888', marginBottom: 4 }}>
            clicked: <span className="pill warm">list#1</span>
          </div>
          <div className="sketch-box thin" style={{ padding: 8, marginBottom: 10 }}>
            <div className="wf-mono" style={{ fontSize: 11 }}>
              ['apple', 'kiwi', 'mango', <span style={{ background: 'rgba(212,160,23,0.4)' }}>'cherry'</span>]
            </div>
            <div className="wf-hand" style={{ fontSize: 12, color: '#888', marginTop: 6 }}>
              referenced by:<br/>
              · fruits (module)<br/>
              · aliases (module)
            </div>
          </div>

          <div className="wf-hand" style={{ fontSize: 14, color: '#888', marginBottom: 4 }}>stdin / stdout</div>
          <div className="sketch-box dashed thin" style={{ padding: 8, fontFamily: 'JetBrains Mono', fontSize: 11, minHeight: 60 }}>
            answer = 24
          </div>

          <div className="wf-hand" style={{ fontSize: 14, color: '#888', margin: '12px 0 4px' }}>call stack</div>
          <div className="wf-mono" style={{ fontSize: 11, lineHeight: 1.7 }}>
            ▸ &lt;module&gt;<br/>
            &nbsp;&nbsp;▸ factorial(4)<br/>
            &nbsp;&nbsp;&nbsp;&nbsp;▸ factorial(3)<br/>
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;▸ factorial(2) ← here
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '6px 14px', borderTop: '1.5px dashed #1a1a1a', background: 'rgba(0,0,0,0.04)' }}>
        <Scrubber steps={47} current={31} />
      </div>
    </div>
  );
}

window.DirectionC = DirectionC;
