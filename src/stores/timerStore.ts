import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { TimerMode, TimerStatus } from '../types';
import { useSettingsStore } from './settingsStore';

interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  remainingSeconds: number;
  totalSeconds: number;
  activeTaskId: string | null;
}

interface TimerActions {
  setMode: (mode: TimerMode) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  setRemainingSeconds: (seconds: number) => void;
  setActiveTaskId: (taskId: string | null) => void;
  syncDurationFromSettings: () => void;
}

const DEFAULT_TIMES = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

const getModeSeconds = (mode: TimerMode): number => {
  const settings = useSettingsStore.getState();

  if (mode === 'pomodoro') return settings.pomodoroDuration * 60;
  if (mode === 'shortBreak') return settings.shortBreakDuration * 60;
  if (mode === 'longBreak') return settings.longBreakDuration * 60;

  return DEFAULT_TIMES[mode];
};

export const useTimerStore = create<TimerState & TimerActions>()(
  immer((set) => ({
    mode: 'pomodoro',
    status: 'idle',
    remainingSeconds: DEFAULT_TIMES.pomodoro,
    totalSeconds: DEFAULT_TIMES.pomodoro,
    activeTaskId: null,

    setMode: (mode) => {
      set((state) => {
        const nextDuration = getModeSeconds(mode);
        state.mode = mode;
        state.remainingSeconds = nextDuration;
        state.totalSeconds = nextDuration;
        state.status = 'idle';
      });
    },

    startTimer: () => set((state) => { state.status = 'running'; }),
    pauseTimer: () => set((state) => { state.status = 'paused'; }),
    resetTimer: () => set((state) => {
      const currentModeDuration = getModeSeconds(state.mode);
      state.status = 'idle';
      state.totalSeconds = currentModeDuration;
      state.remainingSeconds = currentModeDuration;
    }),
    setRemainingSeconds: (seconds) => set((state) => { state.remainingSeconds = seconds; }),
    setActiveTaskId: (taskId) => set((state) => { state.activeTaskId = taskId; }),
    syncDurationFromSettings: () => set((state) => {
      const nextDuration = getModeSeconds(state.mode);

      if (state.status === 'running') {
        const elapsed = state.totalSeconds - state.remainingSeconds;
        state.totalSeconds = nextDuration;
        state.remainingSeconds = Math.max(0, nextDuration - elapsed);
        return;
      }

      state.totalSeconds = nextDuration;
      state.remainingSeconds = nextDuration;
    }),
  }))
);
