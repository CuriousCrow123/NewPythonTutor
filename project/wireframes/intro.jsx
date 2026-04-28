// Intro card - scope, system principles, what to look at

function IntroCard() {
  return (
    <div className="sketch-box muted" style={{ width: '100%', height: '100%', overflow: 'hidden', padding: 22 }}>
      <div className="wf-hand" style={{ fontSize: 38, lineHeight: 1, color: '#1a1a1a' }}>
        rough wireframes
      </div>
      <div className="wf-hand" style={{ fontSize: 22, color: 'var(--accent)', marginTop: 4 }}>
        five directions, pick one (or mix)
      </div>

      <div className="dotted-h" style={{ margin: '16px 0' }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <div className="wf-hand" style={{ fontSize: 18, marginBottom: 4 }}>shared principles</div>
          <ul className="wf-ui" style={{ fontSize: 12, margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
            <li>Monaco editor + stdin/stdout + scrubbable timeline</li>
            <li>Anti-arrow-spaghetti: every direction handles many vars differently</li>
            <li>Diff highlight on every step (additions glow, removals fade)</li>
            <li>Per-object history (pin → see all mutations)</li>
            <li>Focus mode: hide everything not relevant</li>
            <li>Step controls + auto-play; live mode secondary</li>
          </ul>
        </div>
        <div>
          <div className="wf-hand" style={{ fontSize: 18, marginBottom: 4 }}>what each direction tries</div>
          <ul className="wf-ui" style={{ fontSize: 12, margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
            <li><b>A</b> Inline badges replace arrows · <span style={{ color: '#888' }}>scales best</span></li>
            <li><b>B</b> Timeline-first · sparklines per variable · <span style={{ color: '#888' }}>video metaphor</span></li>
            <li><b>C</b> Bret Victor · values inline next to code · <span style={{ color: '#888' }}>density</span></li>
            <li><b>D</b> Force graph + focus rings · <span style={{ color: '#888' }}>only your novel pick</span></li>
            <li><b>E</b> Excalidraw whiteboard · <span style={{ color: '#888' }}>drag everything</span></li>
          </ul>
        </div>
      </div>

      <div className="dotted-h" style={{ margin: '16px 0' }} />

      <div className="wf-hand" style={{ fontSize: 16, color: '#888' }}>
        all are b&w sketches. once we pick, hi-fi turns dark/IDE.
      </div>
      <div className="wf-hand" style={{ fontSize: 16, color: 'var(--accent)', marginTop: 4 }}>
        ↓ scroll · click any artboard's ⛶ to focus
      </div>
    </div>
  );
}

window.IntroCard = IntroCard;
