import { describe, it, expect } from 'vitest';
import {
  aggregateByDay,
  aggregateByWeek,
  aggregateByMonth,
  calculateStats,
} from './reports';
import type { FocusSession } from '../types';

const createSession = (
  id: string,
  completedAt: string,
  duration: number = 25,
  mode: 'pomodoro' | 'shortBreak' | 'longBreak' = 'pomodoro'
): FocusSession => ({
  id,
  taskId: 'task-1',
  projectId: null,
  mode,
  duration,
  startedAt: completedAt,
  completedAt
});

describe('aggregateByDay', () => {
  it('returns empty array for empty sessions', () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-03');
    const result = aggregateByDay([], startDate, endDate);
    
    expect(result).toHaveLength(3);
    expect(result.every(d => d.pomodoros === 0 && d.minutes === 0)).toBe(true);
  });

  it('aggregates single session correctly', () => {
    const sessions = [createSession('1', '2024-01-15T10:00:00Z', 25)];
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');
    
    const result = aggregateByDay(sessions, startDate, endDate);
    const day15 = result.find(d => d.date === '2024-01-15');
    
    expect(day15).toEqual({ date: '2024-01-15', pomodoros: 1, minutes: 25 });
  });

  it('aggregates multiple sessions on same day', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25),
      createSession('2', '2024-01-15T14:00:00Z', 25),
      createSession('3', '2024-01-15T16:00:00Z', 25)
    ];
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');
    
    const result = aggregateByDay(sessions, startDate, endDate);
    const day15 = result.find(d => d.date === '2024-01-15');
    
    expect(day15).toEqual({ date: '2024-01-15', pomodoros: 3, minutes: 75 });
  });

  it('ignores sessions outside date range', () => {
    const sessions = [
      createSession('1', '2024-01-10T10:00:00Z', 25),
      createSession('2', '2024-01-15T10:00:00Z', 25),
      createSession('3', '2024-01-20T10:00:00Z', 25)
    ];
    const startDate = new Date('2024-01-12');
    const endDate = new Date('2024-01-18');
    
    const result = aggregateByDay(sessions, startDate, endDate);
    
    expect(result.find(d => d.date === '2024-01-10')).toBeUndefined();
    expect(result.find(d => d.date === '2024-01-15')?.pomodoros).toBe(1);
    expect(result.find(d => d.date === '2024-01-20')).toBeUndefined();
  });

  it('ignores non-pomodoro sessions', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25, 'pomodoro'),
      createSession('2', '2024-01-15T10:30:00Z', 5, 'shortBreak'),
      createSession('3', '2024-01-15T11:00:00Z', 15, 'longBreak')
    ];
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');
    
    const result = aggregateByDay(sessions, startDate, endDate);
    const day15 = result.find(d => d.date === '2024-01-15');
    
    expect(day15).toEqual({ date: '2024-01-15', pomodoros: 1, minutes: 25 });
  });

  it('handles single day range', () => {
    const sessions = [createSession('1', '2024-01-15T10:00:00Z', 25)];
    const startDate = new Date('2024-01-15');
    const endDate = new Date('2024-01-15');
    
    const result = aggregateByDay(sessions, startDate, endDate);
    
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ date: '2024-01-15', pomodoros: 1, minutes: 25 });
  });
});

describe('aggregateByWeek', () => {
  it('returns empty array for weekCount <= 0', () => {
    expect(aggregateByWeek([], 0)).toEqual([]);
    expect(aggregateByWeek([], -1)).toEqual([]);
  });

  it('returns initialized weeks with zero counts for empty sessions', () => {
    const result = aggregateByWeek([], 4);
    
    expect(result).toHaveLength(4);
    expect(result.every(w => w.pomodoros === 0 && w.minutes === 0)).toBe(true);
  });

  it('aggregates sessions into correct weeks', () => {
    const now = new Date();
    const thisWeek = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    
    const sessions = [
      createSession('1', thisWeek.toISOString(), 25),
      createSession('2', thisWeek.toISOString(), 25),
      createSession('3', thisWeek.toISOString(), 25)
    ];
    
    const result = aggregateByWeek(sessions, 1);
    
    expect(result).toHaveLength(1);
    expect(result[0].pomodoros).toBe(3);
    expect(result[0].minutes).toBe(75);
  });

  it('ignores non-pomodoro sessions', () => {
    const now = new Date();
    const thisWeek = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    
    const sessions = [
      createSession('1', thisWeek.toISOString(), 25, 'pomodoro'),
      createSession('2', thisWeek.toISOString(), 5, 'shortBreak')
    ];
    
    const result = aggregateByWeek(sessions, 1);
    
    expect(result[0].pomodoros).toBe(1);
    expect(result[0].minutes).toBe(25);
  });

  it('handles sessions across multiple weeks', () => {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    
    const sessions = [
      createSession('1', now.toISOString(), 25),
      createSession('2', oneWeekAgo.toISOString(), 25),
      createSession('3', twoWeeksAgo.toISOString(), 25)
    ];
    
    const result = aggregateByWeek(sessions, 3);
    
    expect(result).toHaveLength(3);
    const totalPomodoros = result.reduce((sum, w) => sum + w.pomodoros, 0);
    expect(totalPomodoros).toBe(3);
  });
});

describe('aggregateByMonth', () => {
  it('returns empty array for monthCount <= 0', () => {
    expect(aggregateByMonth([], 0)).toEqual([]);
    expect(aggregateByMonth([], -1)).toEqual([]);
  });

  it('returns initialized months with zero counts for empty sessions', () => {
    const result = aggregateByMonth([], 3);
    
    expect(result).toHaveLength(3);
    expect(result.every(m => m.pomodoros === 0 && m.minutes === 0)).toBe(true);
  });

  it('aggregates sessions into correct months', () => {
    const now = new Date();
    const thisMonth = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    
    const sessions = [
      createSession('1', thisMonth.toISOString(), 25),
      createSession('2', thisMonth.toISOString(), 25),
      createSession('3', thisMonth.toISOString(), 25)
    ];
    
    const result = aggregateByMonth(sessions, 1);
    
    expect(result).toHaveLength(1);
    expect(result[0].pomodoros).toBe(3);
    expect(result[0].minutes).toBe(75);
  });

  it('ignores non-pomodoro sessions', () => {
    const now = new Date();
    const thisMonth = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    
    const sessions = [
      createSession('1', thisMonth.toISOString(), 25, 'pomodoro'),
      createSession('2', thisMonth.toISOString(), 5, 'shortBreak'),
      createSession('3', thisMonth.toISOString(), 15, 'longBreak')
    ];
    
    const result = aggregateByMonth(sessions, 1);
    
    expect(result[0].pomodoros).toBe(1);
    expect(result[0].minutes).toBe(25);
  });

  it('handles sessions across month boundaries', () => {
    const now = new Date();
    const thisMonth = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(now.getTime() - 32 * 24 * 60 * 60 * 1000);
    
    const sessions = [
      createSession('1', thisMonth.toISOString(), 25),
      createSession('2', lastMonth.toISOString(), 25)
    ];
    
    const result = aggregateByMonth(sessions, 2);
    
    expect(result).toHaveLength(2);
    const totalPomodoros = result.reduce((sum, m) => sum + m.pomodoros, 0);
    expect(totalPomodoros).toBe(2);
  });
});

describe('calculateStats', () => {
  it('returns zero stats for empty sessions', () => {
    const result = calculateStats([]);
    
    expect(result).toEqual({
      totalPomodoros: 0,
      totalMinutes: 0,
      dailyAverage: 0,
      bestDay: null
    });
  });

  it('calculates stats for single session', () => {
    const sessions = [createSession('1', '2024-01-15T10:00:00Z', 25)];
    
    const result = calculateStats(sessions);
    
    expect(result.totalPomodoros).toBe(1);
    expect(result.totalMinutes).toBe(25);
    expect(result.dailyAverage).toBe(1);
    expect(result.bestDay).toEqual({
      date: '2024-01-15',
      pomodoros: 1,
      minutes: 25
    });
  });

  it('calculates stats for multiple sessions on same day', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25),
      createSession('2', '2024-01-15T14:00:00Z', 25),
      createSession('3', '2024-01-15T16:00:00Z', 25)
    ];
    
    const result = calculateStats(sessions);
    
    expect(result.totalPomodoros).toBe(3);
    expect(result.totalMinutes).toBe(75);
    expect(result.dailyAverage).toBe(3); // 3 pomodoros / 1 day
    expect(result.bestDay?.pomodoros).toBe(3);
  });

  it('calculates daily average across multiple days', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25),
      createSession('2', '2024-01-16T10:00:00Z', 25),
      createSession('3', '2024-01-16T14:00:00Z', 25),
      createSession('4', '2024-01-17T10:00:00Z', 25)
    ];
    
    const result = calculateStats(sessions);
    
    expect(result.totalPomodoros).toBe(4);
    expect(result.dailyAverage).toBeCloseTo(1.3, 1); // 4 pomodoros / 3 days
  });

  it('finds best day correctly with tie-breaker', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25),
      createSession('2', '2024-01-15T14:00:00Z', 30),
      createSession('3', '2024-01-16T10:00:00Z', 25),
      createSession('4', '2024-01-16T14:00:00Z', 25)
    ];
    
    const result = calculateStats(sessions);
    
    // Both days have 2 pomodoros, but Jan 15 has more minutes (55 vs 50)
    expect(result.bestDay?.date).toBe('2024-01-15');
    expect(result.bestDay?.pomodoros).toBe(2);
    expect(result.bestDay?.minutes).toBe(55);
  });

  it('ignores non-pomodoro sessions in stats', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25, 'pomodoro'),
      createSession('2', '2024-01-15T10:30:00Z', 5, 'shortBreak'),
      createSession('3', '2024-01-15T11:00:00Z', 15, 'longBreak')
    ];
    
    const result = calculateStats(sessions);
    
    expect(result.totalPomodoros).toBe(1);
    expect(result.totalMinutes).toBe(25);
  });

  it('handles sessions with different durations', () => {
    const sessions = [
      createSession('1', '2024-01-15T10:00:00Z', 25),
      createSession('2', '2024-01-15T14:00:00Z', 30),
      createSession('3', '2024-01-15T16:00:00Z', 20)
    ];
    
    const result = calculateStats(sessions);
    
    expect(result.totalPomodoros).toBe(3);
    expect(result.totalMinutes).toBe(75);
  });
});
