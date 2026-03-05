import { Analytics } from '@vercel/analytics/react';
import { TopBar } from './components/TopBar';
import { Canvas } from './components/Canvas';
import { SidePanel } from './components/SidePanel';

const App: React.FC = () => {
  return (
    <div className="app-root">
      <TopBar />
      <main className="main-layout">
        <div className="main-center">
          <Canvas />
        </div>
        <SidePanel />
      </main>
      <Analytics />
    </div>
  );
};

export default App;

