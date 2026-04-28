import { useRef, useEffect } from "react";

export function SettingsPanel({ open, onClose, settings, setSetting, palettes, fonts }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    const onClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div ref={panelRef} className="settings-panel">
      <div className="settings-header">
        <span className="settings-title">Settings</span>
        <button className="settings-close" onClick={onClose}>✕</button>
      </div>

      <div className="settings-body">
        <div className="settings-section">
          <label className="settings-label">Theme</label>
          <select
            className="settings-select"
            value={settings.palette}
            onChange={(e) => setSetting("palette", e.target.value)}
          >
            {palettes.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>

        <div className="settings-section">
          <label className="settings-label">Font</label>
          <div className="settings-radio-group">
            {fonts.map(f => (
              <button
                key={f.id}
                className={"settings-radio" + (settings.fontFamily === f.id ? " active" : "")}
                onClick={() => setSetting("fontFamily", f.id)}
              >
                {f.id}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <label className="settings-label">
            Line height <span className="settings-value">{settings.lineHeight.toFixed(2)}</span>
          </label>
          <input
            type="range"
            className="settings-slider"
            min={1.2} max={2.0} step={0.05}
            value={settings.lineHeight}
            onChange={(e) => setSetting("lineHeight", Number(e.target.value))}
          />
        </div>

        <div className="settings-section">
          <label className="settings-label">Pointer style</label>
          <div className="settings-radio-group">
            {[
              { value: "arrow", label: "arrows" },
              { value: "inline", label: "inline" },
              { value: "text", label: "text" },
            ].map(o => (
              <button
                key={o.value}
                className={"settings-radio" + (settings.pointerStyle === o.value ? " active" : "")}
                onClick={() => setSetting("pointerStyle", o.value)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <label className="settings-label">
            Diff intensity <span className="settings-value">{settings.diffIntensity.toFixed(1)}</span>
          </label>
          <input
            type="range"
            className="settings-slider"
            min={0} max={2} step={0.1}
            value={settings.diffIntensity}
            onChange={(e) => setSetting("diffIntensity", Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}
