import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { Settings } from '../types';

const DEFAULT_SETTINGS: Settings = {
  pomodoroDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  autoStartBreaks: false,
  autoStartPomodoros: false,
  // Alarm sound settings
  alarmSound: 'bell',
  alarmVolume: 50,
  alarmRepeat: 3,
  // Focus sound settings
  focusSound: 'none',
  focusVolume: 50,
  // Theme settings
  themeColors: {
    pomodoro: '#BA4949',
    shortBreak: '#38858A',
    longBreak: '#397097',
  },
  hourFormat: '12h',
  darkModeWhenRunning: false,
  // Existing settings
  tickingSound: false,
  tickingVolume: 50,
  desktopNotifications: true,
};

export const useSettingsStore = create<Settings>()(
  persist(
    immer(() => DEFAULT_SETTINGS),
    {
      name: 'pomofocus-settings',
      version: 2,
      migrate: (persistedState: any, version: number) => {
        if (version === 1 && persistedState.colorTheme) {
          const colorMap: Record<string, string> = {
            red: '#BA4949',
            teal: '#38858A',
            blue: '#397097',
          };
          persistedState.themeColors = {
            pomodoro: colorMap[persistedState.colorTheme] || '#BA4949',
            shortBreak: '#38858A',
            longBreak: '#397097',
          };
          delete persistedState.colorTheme;
        }
        return persistedState;
      },
    }
  )
);
