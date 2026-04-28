import { useRef, useEffect } from "react";

export function SettingsPanel({ open, onClose, settings, setSetting, palettes, fonts, onReset }) {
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
            Editor font size <span className="settings-value">{settings.fontSize}px</span>
          </label>
          <div className="settings-font-size">
            <button className="settings-size-btn" onClick={() => setSetting("fontSize", Math.max(8, settings.fontSize - 1))}>−</button>
            <span className="settings-size-value">{settings.fontSize}</span>
            <button className="settings-size-btn" onClick={() => setSetting("fontSize", Math.min(24, settings.fontSize + 1))}>+</button>
          </div>
        </div>

        <div className="settings-section">
          <label className="settings-label">
            Viz font size <span className="settings-value">{settings.vizFontSize}px</span>
          </label>
          <div className="settings-font-size">
            <button className="settings-size-btn" onClick={() => setSetting("vizFontSize", Math.max(8, settings.vizFontSize - 1))}>−</button>
            <span className="settings-size-value">{settings.vizFontSize}</span>
            <button className="settings-size-btn" onClick={() => setSetting("vizFontSize", Math.min(20, settings.vizFontSize + 1))}>+</button>
          </div>
        </div>

        <div className="settings-section">
          <button className="settings-reset" onClick={onReset}>↺ Reset settings</button>
        </div>
      </div>
    </div>
  );
}
