import { useEffect, useReducer, type ReactNode } from 'react';
import type { RoomSession } from '../../net/room';
import Lobby from './Lobby';
import MultiPlay from './MultiPlay';
import Podium from './Podium';

interface Props {
  session: RoomSession;
  onExit: () => void;
}

export default function MultiRoom({ session, onExit }: Props) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const off = session.subscribe(redraw);
    redraw();
    try {
      window.history.replaceState(null, '', `?sala=${session.code}`);
    } catch {
      /* sin historial */
    }
    return () => {
      off();
    };
  }, [session]);

  const leave = () => {
    void session.leave();
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      /* sin historial */
    }
    onExit();
  };

  const { state, me } = session;
  if (!state) return <Centered>Conectando a la sala {session.code}…</Centered>;

  return (
    <>
      {!session.online && (
        <div className="fixed inset-x-0 top-0 z-50 bg-rose-600 py-1 text-center text-xs font-bold text-white">
          Conexión perdida — reconectando…
        </div>
      )}
      {state.phase === 'lobby' ? (
        <Lobby state={state} me={me} session={session} onLeave={leave} />
      ) : state.phase === 'final' ? (
        <Podium state={state} me={me} session={session} onLeave={leave} />
      ) : (
        <MultiPlay state={state} me={me} session={session} onLeave={leave} />
      )}
    </>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#04070d] p-6 text-center text-sm text-slate-300">
      {children}
    </div>
  );
}
