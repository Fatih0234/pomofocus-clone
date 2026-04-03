export interface Task {
  id: string;
  name: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  isActive: boolean;
  isCompleted: boolean;
  projectId?: string;
  notes?: string;
  lastCompletedSessionId?: string | null;
}

export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface ThemeColors {
  pomodoro: string;
  shortBreak: string;
  longBreak: string;
}

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  remainingSeconds: number;
  totalSeconds: number;
  activeTaskId: string | null;
}

export interface Settings {
  pomodoroDuration: number;  // Now allows float (0.1 = 6 sec)
  shortBreakDuration: number;
  longBreakDuration: number;
  timerRunningColor?: string;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  // Alarm sound fields
  alarmSound: 'bell' | 'digital' | 'none';
  alarmVolume: number;  // 0-100
  alarmRepeat: number;  // 1-5
  // Focus sound fields
  focusSound: 'none' | 'brown' | 'white' | 'pink';
  focusVolume: number;  // 0-100
  // Theme fields
  themeColors: ThemeColors;
  hourFormat: '12h' | '24h';
  darkModeWhenRunning: boolean;
  // Keep existing
  tickingSound: boolean;
  tickingVolume: number;
  desktopNotifications: boolean;
}

export const PRESET_COLORS = [
  { name: 'Red', value: '#BA4949' },
  { name: 'Teal', value: '#38858A' },
  { name: 'Blue', value: '#397097' },
  { name: 'Orange', value: '#D97706' },
  { name: 'Purple', value: '#7C3AED' },
  { name: 'Pink', value: '#DB2777' },
  { name: 'Green', value: '#059669' },
  { name: 'Gray', value: '#4B5563' },
] as const;

export interface Project {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Template {
  id: string;
  name: string;
  tasks: Array<{
    name: string;
    estimatedPomodoros: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  projectId: string | null;
  mode: TimerMode;
  duration: number;
  startedAt: string;
  completedAt: string;
}
