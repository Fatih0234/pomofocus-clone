import { describe, expect, it } from 'vitest';
import { formatDate, formatTime, getStartOfDay, getWeekNumber, parseTime } from './time';

describe('time utilities', () => {
  describe('formatTime', () => {
    it('should format 1500 seconds as 25:00', () => {
      expect(formatTime(1500)).toBe('25:00');
    });

    it('should format 65 seconds as 01:05', () => {
      expect(formatTime(65)).toBe('01:05');
    });

    it('should format 0 seconds as 00:00', () => {
      expect(formatTime(0)).toBe('00:00');
    });

    it('should format 3599 seconds as 59:59', () => {
      expect(formatTime(3599)).toBe('59:59');
    });
  });

  describe('parseTime', () => {
    it('should parse 25:00 as 1500 seconds', () => {
      expect(parseTime('25:00')).toBe(1500);
    });

    it('should parse 01:05 as 65 seconds', () => {
      expect(parseTime('01:05')).toBe(65);
    });

    it('should parse 00:00 as 0 seconds', () => {
      expect(parseTime('00:00')).toBe(0);
    });
  });

  describe('formatDate', () => {
    it('should format date correctly', () => {
      const date = new Date('2026-04-03');
      expect(formatDate(date)).toBe('Apr 3, 2026');
    });
  });

  describe('getStartOfDay', () => {
    it('should return midnight UTC', () => {
      const date = new Date('2026-04-03T15:30:00Z');
      expect(getStartOfDay(date)).toBe(Date.UTC(2026, 3, 3));
    });
  });

  describe('getWeekNumber', () => {
    it('should return correct ISO week', () => {
      const date = new Date('2026-04-03');
      expect(getWeekNumber(date)).toBe(14);
    });
  });
});
