import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist } from 'zustand/middleware';
import type { FocusSession } from '../types';

interface FocusSessionState {
  sessions: FocusSession[];
}

interface FocusSessionActions {
  addSession: (session: Omit<FocusSession, 'id'>) => FocusSession;
  getSessionsByDateRange: (startDate: Date, endDate: Date) => FocusSession[];
  deleteSession: (id: string) => void;
  getSessionsByTask: (taskId: string) => FocusSession[];
  getSessionsByProject: (projectId: string) => FocusSession[];
  getTotalHoursFocused: () => number;
  getUniqueDaysAccessed: () => number;
  getCurrentStreak: () => number;
  getProjectBreakdown: () => Array<{ projectId: string | null; projectName: string; color: string; minutes: number }>;
}

export const useFocusSessionStore = create<FocusSessionState & FocusSessionActions>()(
  persist(
    immer((set, get) => ({
      sessions: [],

      addSession: (sessionData) => {
        const newSession: FocusSession = {
          id: crypto.randomUUID(),
          ...sessionData,
        };

        set((state) => {
          state.sessions.push(newSession);
        });

        return newSession;
      },

      getSessionsByDateRange: (startDate, endDate) => {
        const { sessions } = get();
        const start = startDate.getTime();
        const end = endDate.getTime();

        return sessions.filter((session) => {
          const sessionStart = new Date(session.startedAt).getTime();
          return sessionStart >= start && sessionStart <= end;
        });
      },

      deleteSession: (id) => {
        set((state) => {
          state.sessions = state.sessions.filter((s) => s.id !== id);
        });
      },

      getSessionsByTask: (taskId) => {
        const { sessions } = get();
        return sessions.filter((session) => session.taskId === taskId);
      },

      getSessionsByProject: (projectId) => {
        const { sessions } = get();
        return sessions.filter((session) => session.projectId === projectId);
      },

      getTotalHoursFocused: () => {
        const sessions = get().sessions;
        const totalMinutes = sessions
          .filter((s) => s.mode === 'pomodoro')
          .reduce((sum, s) => sum + s.duration, 0);
        return Math.round((totalMinutes / 60) * 10) / 10;
      },

      getUniqueDaysAccessed: () => {
        const sessions = get().sessions;
        const uniqueDays = new Set(
          sessions
            .filter((s) => s.mode === 'pomodoro')
            .map((s) => s.completedAt.split('T')[0])
        );
        return uniqueDays.size;
      },

      getCurrentStreak: () => {
        const sessions = get().sessions;
        const pomodoroSessions = sessions.filter((s) => s.mode === 'pomodoro');
        if (pomodoroSessions.length === 0) return 0;

        const dates = [
          ...new Set(pomodoroSessions.map((s) => s.completedAt.split('T')[0])),
        ].sort();
        const today = new Date().toISOString().split('T')[0];

        let streak = 0;
        let checkDate = new Date();

        while (true) {
          const dateStr = checkDate.toISOString().split('T')[0];
          if (dates.includes(dateStr)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else if (dateStr === today && !dates.includes(dateStr)) {
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }

        return streak;
      },

      getProjectBreakdown: () => {
        const { sessions } = get();
        const pomodoroSessions = sessions.filter((s) => s.mode === 'pomodoro');

        const breakdown = new Map<string | null, number>();

        pomodoroSessions.forEach((session) => {
          const current = breakdown.get(session.projectId) || 0;
          breakdown.set(session.projectId, current + session.duration);
        });

        return Array.from(breakdown.entries())
          .map(([projectId, minutes]) => {
            return {
              projectId,
              projectName: 'Unknown',
              color: '#9CA3AF',
              minutes,
            };
          })
          .sort((a, b) => b.minutes - a.minutes);
      },
    })),
    {
      name: 'pomofocus-focus-sessions',
      version: 1,
    }
  )
);
