import { useCallback, useEffect, useRef } from 'react'
import { useTimerStore, useFocusSessionStore, useTaskStore, useSettingsStore } from '@/stores'
import { loadFromStorage, saveToStorage } from '@/utils/storage'
import { initAudioContext, playAlarm, playClickSound } from '@/utils/audio'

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
  sessionStartTime: number | null
  sessionId: string | null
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
  const { addSession } = useFocusSessionStore()
  const { tasks, activeTaskId, incrementPomodoro } = useTaskStore()
  const { alarmSound, alarmVolume, alarmRepeat } = useSettingsStore()

  const startTimeRef = useRef<number | null>(null)
  const pausedAtRef = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const backupIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastSyncRef = useRef<number>(Date.now())
  const remainingSecondsRef = useRef<number>(remainingSeconds)
  const onCompleteRef = useRef<UseTimerOptions['onComplete']>(onComplete)
  const completionFiredRef = useRef<boolean>(false)
  const sessionStartTimeRef = useRef<number | null>(null)
  const sessionIdRef = useRef<string | null>(null)

  useEffect(() => {
    remainingSecondsRef.current = remainingSeconds
  }, [remainingSeconds])

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const logFocusSession = useCallback((completedAt: number) => {
    if (mode !== 'pomodoro') return

    const activeTask = tasks.find((t) => t.id === activeTaskId)
    const sessionStartTime = sessionStartTimeRef.current

    if (!sessionStartTime) return

    addSession({
      taskId: activeTaskId,
      projectId: activeTask?.projectId ?? null,
      mode: 'pomodoro',
      duration: totalSeconds,
      startedAt: new Date(sessionStartTime).toISOString(),
      completedAt: new Date(completedAt).toISOString(),
    })

    if (activeTaskId) {
      incrementPomodoro(activeTaskId, sessionIdRef.current)
    }
  }, [mode, activeTaskId, tasks, totalSeconds, addSession, incrementPomodoro])

  const finishTimer = useCallback(() => {
    if (completionFiredRef.current) {
      return
    }

    completionFiredRef.current = true
    const completedAt = Date.now()
    setRemainingSeconds(0)
    pauseTimer()
    logFocusSession(completedAt)
    
    initAudioContext()
    playAlarm(alarmSound, alarmVolume, alarmRepeat)
    
    onCompleteRef.current?.()
    resetTimer()
    sessionIdRef.current = null
    sessionStartTimeRef.current = null
  }, [pauseTimer, setRemainingSeconds, logFocusSession, resetTimer, alarmSound, alarmVolume, alarmRepeat])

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

    if (backup.status === 'running' && !backup.startTime) {
      saveToStorage(TIMER_BACKUP_KEY, null, 1)
      return
    }

    const now = Date.now()
    const backupAge = now - backup.updatedAt
    const MAX_BACKUP_AGE = 24 * 60 * 60 * 1000
    if (backupAge > MAX_BACKUP_AGE) {
      saveToStorage(TIMER_BACKUP_KEY, null, 1)
      return
    }

    setRemainingSeconds(Math.max(0, backup.remainingSeconds))

    if (backup.status === 'running') {
      const recoveredRemaining = getRecoveredRemainingSeconds(backup, now)
      setRemainingSeconds(recoveredRemaining)

      if (recoveredRemaining === 0) {
        if (!completionFiredRef.current) {
          finishTimer()
        }
        saveToStorage(TIMER_BACKUP_KEY, null, 1)
        return
      }

      startTimeRef.current = now - (backup.totalSeconds - recoveredRemaining) * 1000
      sessionStartTimeRef.current = backup.sessionStartTime ?? startTimeRef.current
      sessionIdRef.current = backup.sessionId ?? null
      lastSyncRef.current = now
      startTimer()
      return
    }

    if (backup.status === 'paused') {
      startTimeRef.current = backup.startTime
      pausedAtRef.current = backup.pausedAt
      sessionStartTimeRef.current = backup.sessionStartTime ?? null
      sessionIdRef.current = backup.sessionId ?? null
      pauseTimer()
      saveToStorage(TIMER_BACKUP_KEY, null, 1)
      return
    }

    saveToStorage(TIMER_BACKUP_KEY, null, 1)
    startTimeRef.current = null
    pausedAtRef.current = null
    sessionStartTimeRef.current = null
    sessionIdRef.current = null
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

    if (mode === 'pomodoro' && !sessionStartTimeRef.current) {
      sessionStartTimeRef.current = startTimeRef.current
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
  }, [status, syncTick, totalSeconds, mode])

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
          sessionStartTime: sessionStartTimeRef.current,
          sessionId: sessionIdRef.current,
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
      if (!document.hidden && status === 'running') {
        // Sync immediately when tab becomes visible to catch up
        lastSyncRef.current = Date.now()
        syncTick()
      }
      // When hidden, timer continues in background via Date.now() diff
      // No special handling needed - time naturally advances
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
    initAudioContext()
    playClickSound(alarmVolume)

    if (mode === 'pomodoro' && !sessionStartTimeRef.current) {
      sessionStartTimeRef.current = startTimeRef.current
      sessionIdRef.current = crypto.randomUUID()
    }

    startTimer()
  }, [startTimer, status, totalSeconds, mode, alarmVolume])

  const pause = useCallback(() => {
    if (status !== 'running') {
      return
    }

    initAudioContext()
    playClickSound(alarmVolume)

    pausedAtRef.current = Date.now()
    pauseTimer()
  }, [pauseTimer, status, alarmVolume])

  const reset = useCallback(() => {
    startTimeRef.current = null
    pausedAtRef.current = null
    sessionStartTimeRef.current = null
    sessionIdRef.current = null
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
