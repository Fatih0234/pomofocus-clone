import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subWeeks, subMonths, isWithinInterval, parseISO } from 'date-fns';
import type { FocusSession } from '../types';

export interface DailyAggregation {
  date: string;
  pomodoros: number;
  minutes: number;
}

export interface WeeklyAggregation {
  week: string;
  pomodoros: number;
  minutes: number;
}

export interface MonthlyAggregation {
  month: string;
  pomodoros: number;
  minutes: number;
}

export interface StatsResult {
  totalPomodoros: number;
  totalMinutes: number;
  dailyAverage: number;
  bestDay: DailyAggregation | null;
}

/**
 * Get completed pomodoro sessions only
 */
const getCompletedPomodoros = (sessions: FocusSession[]): FocusSession[] => {
  return sessions.filter(s => s.mode === 'pomodoro');
};

/**
 * Parse date string to Date object and normalize to local midnight
 */
const parseSessionDate = (dateString: string): Date => {
  const date = parseISO(dateString);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

/**
 * Format date to YYYY-MM-DD string
 */
const formatDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Normalize a date to midnight for consistent comparison
 */
const normalizeDate = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

/**
 * Format week to "Week X, YYYY" string
 */
const formatWeekKey = (date: Date): string => {
  const weekNum = format(date, 'w');
  const year = format(date, 'yyyy');
  return `Week ${weekNum}, ${year}`;
};

/**
 * Format month to "Month YYYY" string
 */
const formatMonthKey = (date: Date): string => {
  return format(date, 'MMMM yyyy');
};

/**
 * Aggregate sessions by day for a date range
 * Returns array of {date, pomodoros, minutes} for each day in range
 */
export const aggregateByDay = (
  sessions: FocusSession[],
  startDate: Date,
  endDate: Date
): DailyAggregation[] => {
  const completedSessions = getCompletedPomodoros(sessions);
  
  const normalizedStart = normalizeDate(startDate);
  const normalizedEnd = normalizeDate(endDate);
  
  const result: DailyAggregation[] = [];
  const currentDate = new Date(normalizedStart);
  
  while (currentDate <= normalizedEnd) {
    const dateKey = formatDateKey(currentDate);
    result.push({ date: dateKey, pomodoros: 0, minutes: 0 });
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  completedSessions.forEach(session => {
    const sessionDate = parseSessionDate(session.completedAt);
    
    if (sessionDate >= normalizedStart && sessionDate <= normalizedEnd) {
      const dateKey = formatDateKey(sessionDate);
      const dayEntry = result.find(d => d.date === dateKey);
      
      if (dayEntry) {
        dayEntry.pomodoros += 1;
        dayEntry.minutes += session.duration;
      }
    }
  });
  
  return result;
};

/**
 * Aggregate sessions by week
 * Returns array of {week, pomodoros, minutes} for the last N weeks
 */
export const aggregateByWeek = (
  sessions: FocusSession[],
  weekCount: number
): WeeklyAggregation[] => {
  const completedSessions = getCompletedPomodoros(sessions);
  
  if (weekCount <= 0) {
    return [];
  }
  
  const now = new Date();
  const result: WeeklyAggregation[] = [];
  
  // Initialize weeks
  for (let i = weekCount - 1; i >= 0; i--) {
    const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 }); // Monday start
    const weekKey = formatWeekKey(weekStart);
    result.push({ week: weekKey, pomodoros: 0, minutes: 0 });
  }
  
  // Aggregate sessions into weeks
  completedSessions.forEach(session => {
    const sessionDate = parseSessionDate(session.completedAt);
    
    // Find which week this session belongs to
    for (let i = 0; i < weekCount; i++) {
      const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      
      if (isWithinInterval(sessionDate, { start: weekStart, end: weekEnd })) {
        const weekKey = formatWeekKey(weekStart);
        const weekEntry = result.find(w => w.week === weekKey);
        
        if (weekEntry) {
          weekEntry.pomodoros += 1;
          weekEntry.minutes += session.duration;
        }
        break;
      }
    }
  });
  
  return result.reverse(); // Most recent last for charts
};

/**
 * Aggregate sessions by month
 * Returns array of {month, pomodoros, minutes} for the last N months
 */
export const aggregateByMonth = (
  sessions: FocusSession[],
  monthCount: number
): MonthlyAggregation[] => {
  const completedSessions = getCompletedPomodoros(sessions);
  
  if (monthCount <= 0) {
    return [];
  }
  
  const now = new Date();
  const result: MonthlyAggregation[] = [];
  
  // Initialize months
  for (let i = monthCount - 1; i >= 0; i--) {
    const monthStart = startOfMonth(subMonths(now, i));
    const monthKey = formatMonthKey(monthStart);
    result.push({ month: monthKey, pomodoros: 0, minutes: 0 });
  }
  
  // Aggregate sessions into months
  completedSessions.forEach(session => {
    const sessionDate = parseSessionDate(session.completedAt);
    
    // Find which month this session belongs to
    for (let i = 0; i < monthCount; i++) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = endOfMonth(monthStart);
      
      if (isWithinInterval(sessionDate, { start: monthStart, end: monthEnd })) {
        const monthKey = formatMonthKey(monthStart);
        const monthEntry = result.find(m => m.month === monthKey);
        
        if (monthEntry) {
          monthEntry.pomodoros += 1;
          monthEntry.minutes += session.duration;
        }
        break;
      }
    }
  });
  
  return result.reverse(); // Most recent last for charts
};

/**
 * Calculate overall statistics from sessions
 */
export const calculateStats = (sessions: FocusSession[]): StatsResult => {
  const completedSessions = getCompletedPomodoros(sessions);
  
  if (completedSessions.length === 0) {
    return {
      totalPomodoros: 0,
      totalMinutes: 0,
      dailyAverage: 0,
      bestDay: null
    };
  }
  
  // Calculate totals
  const totalPomodoros = completedSessions.length;
  const totalMinutes = completedSessions.reduce((sum, s) => sum + s.duration, 0);
  
  // Group by day for daily average and best day
  const dayMap = new Map<string, DailyAggregation>();
  
  completedSessions.forEach(session => {
    const sessionDate = parseSessionDate(session.completedAt);
    const dateKey = formatDateKey(sessionDate);
    
    const existing = dayMap.get(dateKey);
    if (existing) {
      existing.pomodoros += 1;
      existing.minutes += session.duration;
    } else {
      dayMap.set(dateKey, {
        date: dateKey,
        pomodoros: 1,
        minutes: session.duration
      });
    }
  });
  
  const dailyAggregations = Array.from(dayMap.values());
  
  // Calculate daily average (pomodoros per day)
  const dailyAverage = totalPomodoros / dailyAggregations.length;
  
  // Find best day (most pomodoros, tie-break by minutes)
  const bestDay = dailyAggregations.reduce((best, current) => {
    if (!best) return current;
    if (current.pomodoros > best.pomodoros) return current;
    if (current.pomodoros === best.pomodoros && current.minutes > best.minutes) {
      return current;
    }
    return best;
  }, null as DailyAggregation | null);
  
  return {
    totalPomodoros,
    totalMinutes,
    dailyAverage: Math.round(dailyAverage * 10) / 10, // Round to 1 decimal
    bestDay
  };
};
