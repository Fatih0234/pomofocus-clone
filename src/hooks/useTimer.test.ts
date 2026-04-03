import { describe, expect, it } from 'vitest'
import {
  calculateElapsedSeconds,
  calculateRemainingSeconds,
  getRecoveredRemainingSeconds,
  hasSystemTimeJumped,
} from './useTimer'

describe('useTimer math', () => {
  it('calculates elapsed seconds from Date.now diff', () => {
    const start = 1_000
    const now = 4_550

    expect(calculateElapsedSeconds(start, now)).toBe(3)
  })

  it('returns zero after full duration elapsed', () => {
    const start = 1_000
    const now = start + 300_000

    expect(calculateRemainingSeconds(300, start, now)).toBe(0)
  })

  it('decreases remaining time with partial elapsed duration', () => {
    const start = 2_000
    const now = start + 92_000

    expect(calculateRemainingSeconds(300, start, now)).toBe(208)
  })

  it('detects forward and backward system clock jumps', () => {
    expect(hasSystemTimeJumped(1_000, 62_000)).toBe(true)
    expect(hasSystemTimeJumped(2_000, 1_500)).toBe(true)
    expect(hasSystemTimeJumped(2_000, 40_000)).toBe(false)
  })

  it('recovers running timer from backup using backup timestamp', () => {
    const now = 1_000_000

    expect(
      getRecoveredRemainingSeconds(
        {
          remainingSeconds: 1_500,
          totalSeconds: 1_500,
          status: 'running',
          startTime: now - 100_000,
          pausedAt: null,
          updatedAt: now - 10_000,
          sessionStartTime: now - 100_000,
          sessionId: null,
        },
        now,
      ),
    ).toBe(1_490)
  })
})
