import IsoRoom from './components/IsoRoom.jsx';

export default function App() {
  return (
    <main className="app">
      <section className="workspace" aria-label="아이소메트릭 방">
        <div className="titleRow">
          <div>
            <p className="eyebrow">Canvas 2D</p>
            <h1>Isometric Room</h1>
          </div>
          <p className="hint">타일을 클릭해 캐릭터를 이동하세요.</p>
        </div>
        <IsoRoom />
      </section>
    </main>
  );
}
