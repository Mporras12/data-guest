import { useState } from 'react';
import Menu from './components/Menu';
import Play from './components/Play';
import Summary from './components/Summary';
import Ranking from './components/Ranking';
import MultiEntry from './components/multi/MultiEntry';
import MultiRoom from './components/multi/MultiRoom';
import { roomFromUrl } from './net/client';
import type { RoomSession } from './net/room';
import type { RoundResult } from './game/scoring';
import type { Settings } from './types';

type Screen = 'menu' | 'play' | 'summary' | 'ranking' | 'multi-entry' | 'multi-room';

export default function App() {
  // Si llegan con un enlace ?sala=XXXX, se va directo a la entrada multijugador.
  const [screen, setScreen] = useState<Screen>(() => (roomFromUrl() ? 'multi-entry' : 'menu'));
  const [settings, setSettings] = useState<Settings>({
    difficulty: 'normal',
    pool: 'mixto',
    timer: 60,
    mode: 'game',
  });
  const [results, setResults] = useState<RoundResult[]>([]);
  const [runId, setRunId] = useState(0);
  const [multi, setMulti] = useState<RoomSession | null>(null);

  const start = (mode: Settings['mode']) => {
    setSettings((s) => ({ ...s, mode }));
    setRunId((n) => n + 1);
    setScreen('play');
  };

  if (screen === 'multi-entry')
    return (
      <MultiEntry
        onBack={() => setScreen('menu')}
        onEnter={(session) => {
          setMulti(session);
          setScreen('multi-room');
        }}
      />
    );

  if (screen === 'multi-room' && multi)
    return <MultiRoom session={multi} onExit={() => setScreen('menu')} />;

  if (screen === 'ranking') return <Ranking onBack={() => setScreen('menu')} />;

  if (screen === 'play')
    return (
      <Play
        key={runId}
        settings={settings}
        onExit={() => setScreen('menu')}
        onFinish={(r) => {
          setResults(r);
          setScreen('summary');
        }}
      />
    );

  if (screen === 'summary')
    return <Summary results={results} settings={settings} onReplay={() => start('game')} onMenu={() => setScreen('menu')} />;

  return (
    <Menu
      settings={settings}
      onChange={setSettings}
      onStart={start}
      onMulti={() => setScreen('multi-entry')}
      onRanking={() => setScreen('ranking')}
    />
  );
}
