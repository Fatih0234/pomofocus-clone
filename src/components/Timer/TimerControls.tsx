import { useTimer } from '@/hooks/useTimer';
import { useTimerStore } from '@/stores';
import { RotateCcw } from 'lucide-react';

export const TimerControls = () => {
  const { status } = useTimerStore();

  const { start, pause, reset } = useTimer();

  const isRunning = status === 'running';

  const handleKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  return (
    <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
      <button
        onClick={isRunning ? pause : start}
        onKeyDown={(e) => handleKeyDown(e, isRunning ? pause : start)}
        className="min-h-11 w-full rounded px-6 py-3 text-lg font-bold transition-all active:translate-y-[6px] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent sm:w-auto sm:px-8 sm:text-xl"
        style={{
          backgroundColor: 'white',
          color: 'rgb(175, 73, 73)',
          boxShadow: '0 6px 0 rgb(235, 235, 235)',
        }}
        aria-label={isRunning ? 'Pause timer' : 'Start timer'}
        aria-pressed={isRunning}
      >
        {isRunning ? 'PAUSE' : 'START'}
      </button>

      <button
        onClick={reset}
        onKeyDown={(e) => handleKeyDown(e, reset)}
        className="flex min-h-11 w-full items-center justify-center rounded bg-white/20 px-4 py-3 text-white transition hover:bg-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent sm:w-[55px] sm:px-0 sm:py-0"
        aria-label="Reset timer"
      >
        <RotateCcw className="h-6 w-6" aria-hidden="true" />
      </button>
    </div>
  );
};
