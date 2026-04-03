import { useEffect, useRef } from 'react'
import { useTaskStore, useTimerStore } from '@/stores'
import { formatTime } from '@/utils/time'

export const usePageTitle = () => {
  const { remainingSeconds, status } = useTimerStore()
  const { tasks, activeTaskId } = useTaskStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const activeTask = tasks.find((task) => task.id === activeTaskId)
  const taskName = activeTask?.name || 'Pomofocus Clone'

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    if (status === 'running') {
      document.title = `${formatTime(remainingSeconds)} - ${taskName}`

      intervalRef.current = setInterval(() => {
        const { remainingSeconds: current } = useTimerStore.getState()
        document.title = `${formatTime(current)} - ${taskName}`
      }, 1000)
    } else if (status === 'completed' || remainingSeconds === 0) {
      document.title = `Time's up! - ${taskName}`
    } else {
      document.title = 'Pomofocus Clone'
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [status, remainingSeconds, taskName])
}
