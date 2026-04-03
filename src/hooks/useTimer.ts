import { useCallback, useEffect, useRef } from 'react'
import { useTimerStore } from '@/stores'
import { loadFromStorage, saveToStorage } from '@/utils/storage'

const TIMER_BACKUP_KEY = 'pomofocus-timer-backup'
const BACKUP_INTERVAL = 10_000
const TIME_JUMP_THRESHOLD_MS = 60_000

type TimerStatus = 'idle' | 'running' | 'paused'

interface TimerBackup {
  remainingSeconds: number
  totalSeconds: number
  status: TimerStatus
  startTime: number | null
  pausedAt: number | null
  updatedAt: number
}

interface UseTimerOptions {
  onComplete?: () => void
}

export const calculateElapsedSeconds = (startTimeMs: number, nowMs: number): number =>
  Math.max(0, Math.floor((nowMs - startTimeMs) / 1000))

export const calculateRemainingSeconds = (
  totalSeconds: number,
  startTimeMs: number,
  nowMs: number,
): number => Math.max(0, totalSeconds - calculateElapsedSeconds(startTimeMs, nowMs))

export const hasSystemTimeJumped = (
  previousNowMs: number,
  nowMs: number,
  thresholdMs: number = TIME_JUMP_THRESHOLD_MS,
): boolean => nowMs < previousNowMs || nowMs - previousNowMs > thresholdMs

export const getRecoveredRemainingSeconds = (backup: TimerBackup, nowMs: number): number => {
  if (backup.status !== 'running') {
    return Math.max(0, backup.remainingSeconds)
  }

  const elapsedSinceBackup = Math.max(0, Math.floor((nowMs - backup.updatedAt) / 1000))
  return Math.max(0, backup.remainingSeconds - elapsedSinceBackup)
}

export const useTimer = (options: UseTimerOptions = {}) => {
  const { onComplete } = options
  const {
    mode,
    status,
    remainingSeconds,
    totalSeconds,
    setRemainingSeconds,
    startTimer,
    pauseTimer,
    resetTimer,
  } = useTimerStore()

  const startTimeRef = useRef<number | null>(null)
  const pausedAtRef = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const backupIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastSyncRef = useRef<number>(Date.now())
  const remainingSecondsRef = useRef<number>(remainingSeconds)
  const onCompleteRef = useRef<UseTimerOptions['onComplete']>(onComplete)
  const completionFiredRef = useRef<boolean>(false)

  useEffect(() => {
    remainingSecondsRef.current = remainingSeconds
  }, [remainingSeconds])

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const finishTimer = useCallback(() => {
    if (completionFiredRef.current) {
      return
    }

    completionFiredRef.current = true
    setRemainingSeconds(0)
    pauseTimer()
    onCompleteRef.current?.()
  }, [pauseTimer, setRemainingSeconds])

  const syncTick = useCallback(() => {
    const startTime = startTimeRef.current

    if (!startTime) {
      return
    }

    const now = Date.now()

    if (hasSystemTimeJumped(lastSyncRef.current, now, TIME_JUMP_THRESHOLD_MS)) {
      console.warn('System time change detected, recalibrating timer start')
      startTimeRef.current = now - (totalSeconds - remainingSecondsRef.current) * 1000
      lastSyncRef.current = now
      return
    }

    lastSyncRef.current = now

    const nextRemaining = calculateRemainingSeconds(totalSeconds, startTime, now)

    if (nextRemaining !== remainingSecondsRef.current) {
      setRemainingSeconds(nextRemaining)
    }

    if (nextRemaining === 0) {
      finishTimer()
    }
  }, [finishTimer, setRemainingSeconds, totalSeconds])

  useEffect(() => {
    const backup = loadFromStorage<TimerBackup | null>(TIMER_BACKUP_KEY, 1, null)

    if (!backup) {
      return
    }

    completionFiredRef.current = false
    setRemainingSeconds(Math.max(0, backup.remainingSeconds))

    if (backup.status === 'running') {
      const recoveredRemaining = getRecoveredRemainingSeconds(backup, Date.now())
      setRemainingSeconds(recoveredRemaining)

      if (recoveredRemaining === 0) {
        finishTimer()
        return
      }

      startTimeRef.current = Date.now() - (backup.totalSeconds - recoveredRemaining) * 1000
      lastSyncRef.current = Date.now()
      startTimer()
      return
    }

    if (backup.status === 'paused') {
      startTimeRef.current = backup.startTime
      pausedAtRef.current = backup.pausedAt
      pauseTimer()
      return
    }

    startTimeRef.current = null
    pausedAtRef.current = null
  }, [finishTimer, pauseTimer, setRemainingSeconds, startTimer])

  useEffect(() => {
    if (status !== 'running') {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    if (!startTimeRef.current) {
      startTimeRef.current = Date.now() - (totalSeconds - remainingSecondsRef.current) * 1000
    }

    completionFiredRef.current = false
    lastSyncRef.current = Date.now()
    intervalRef.current = setInterval(syncTick, 100)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [status, syncTick, totalSeconds])

  useEffect(() => {
    if (status !== 'running') {
      if (backupIntervalRef.current) {
        clearInterval(backupIntervalRef.current)
        backupIntervalRef.current = null
      }
      return
    }

    backupIntervalRef.current = setInterval(() => {
      saveToStorage<TimerBackup>(
        TIMER_BACKUP_KEY,
        {
          remainingSeconds: remainingSecondsRef.current,
          totalSeconds,
          status,
          startTime: startTimeRef.current,
          pausedAt: pausedAtRef.current,
          updatedAt: Date.now(),
        },
        1,
      )
    }, BACKUP_INTERVAL)

    return () => {
      if (backupIntervalRef.current) {
        clearInterval(backupIntervalRef.current)
        backupIntervalRef.current = null
      }
    }
  }, [status, totalSeconds])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pausedAtRef.current = Date.now()
        return
      }

      if (status === 'running') {
        if (pausedAtRef.current && startTimeRef.current) {
          const hiddenDurationMs = Date.now() - pausedAtRef.current
          startTimeRef.current += hiddenDurationMs
        }

        pausedAtRef.current = null
        lastSyncRef.current = Date.now()
        syncTick()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [status, syncTick])

  const start = useCallback(() => {
    if (status !== 'idle' && status !== 'paused') {
      return
    }

    startTimeRef.current = Date.now() - (totalSeconds - remainingSecondsRef.current) * 1000
    pausedAtRef.current = null
    completionFiredRef.current = false
    lastSyncRef.current = Date.now()
    startTimer()
  }, [startTimer, status, totalSeconds])

  const pause = useCallback(() => {
    if (status !== 'running') {
      return
    }

    pausedAtRef.current = Date.now()
    pauseTimer()
  }, [pauseTimer, status])

  const reset = useCallback(() => {
    startTimeRef.current = null
    pausedAtRef.current = null
    completionFiredRef.current = false
    lastSyncRef.current = Date.now()
    resetTimer()
    saveToStorage(TIMER_BACKUP_KEY, null, 1)
  }, [resetTimer])

  return {
    remainingSeconds,
    status,
    mode,
    start,
    pause,
    reset,
  }
}
