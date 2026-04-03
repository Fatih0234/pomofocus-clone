import { create } from 'zustand'

type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak'

type TimerState = {
  mode: TimerMode
  remainingSeconds: number
  sessionsCompleted: number
  setMode: (mode: TimerMode) => void
}

export const useTimerStore = create<TimerState>((set) => ({
  mode: 'pomodoro',
  remainingSeconds: 25 * 60,
  sessionsCompleted: 0,
  setMode: (mode) =>
    set(() => ({
      mode,
      remainingSeconds: mode === 'longBreak' ? 15 * 60 : mode === 'shortBreak' ? 5 * 60 : 25 * 60,
    })),
}))
