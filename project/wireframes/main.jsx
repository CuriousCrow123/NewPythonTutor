// Mounts the design canvas with all five directions

function App() {
  return (
    <DesignCanvas title="NewPythonTutor — wireframe explorations" subtitle="chosen layout (F) up top · earlier explorations below">
      <DCSection id="chosen" title="F · chosen layout · confirm before hi-fi">
        <DCArtboard id="dir-f" label="F · code+io · tabbed viz · timeline" width={1280} height={720}>
          <DirectionF />
        </DCArtboard>
      </DCSection>

      <DCSection id="intro" title="overview">
        <DCArtboard id="intro" label="overview & principles" width={900} height={420}>
          <IntroCard />
        </DCArtboard>
      </DCSection>

      <DCSection id="directions" title="earlier explorations · A–E">
        <DCArtboard id="dir-a" label="A · inline badges (anti-arrow)" width={1100} height={620}>
          <DirectionA />
        </DCArtboard>
        <DCArtboard id="dir-b" label="B · timeline-first" width={1100} height={620}>
          <DirectionB />
        </DCArtboard>
        <DCArtboard id="dir-c" label="C · notebook columns (Bret Victor)" width={1100} height={620}>
          <DirectionC />
        </DCArtboard>
        <DCArtboard id="dir-d" label="D · force graph + focus rings" width={1100} height={620}>
          <DirectionD />
        </DCArtboard>
        <DCArtboard id="dir-e" label="E · excalidraw whiteboard" width={1100} height={620}>
          <DirectionE />
        </DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
