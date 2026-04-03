import { useTimerStore } from '@/stores';
import type { TimerMode } from '@/types';

const MODES: { value: TimerMode; label: string }[] = [
  { value: 'pomodoro', label: 'Pomodoro' },
  { value: 'shortBreak', label: 'Short Break' },
  { value: 'longBreak', label: 'Long Break' },
];

export const ModeSelector = () => {
  const { mode, setMode } = useTimerStore();

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const direction = e.key === 'ArrowLeft' ? -1 : 1;
      const newIndex = (index + direction + MODES.length) % MODES.length;
      setMode(MODES[newIndex].value);
    }
  };

  return (
    <div 
      className="flex gap-2 rounded-lg bg-black/20 p-1"
      role="radiogroup"
      aria-label="Timer mode"
    >
      {MODES.map(({ value, label }, index) => (
        <button
          key={value}
          onClick={() => setMode(value)}
          onKeyDown={(e) => handleKeyDown(e, index)}
          className={`rounded px-3 py-1 text-[16px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${
            mode === value
              ? 'bg-black/30 text-white'
              : 'bg-transparent text-white/80 hover:bg-black/20'
          }`}
          role="radio"
          aria-checked={mode === value}
          tabIndex={mode === value ? 0 : -1}
        >
          {label}
        </button>
      ))}
    </div>
  );
};
