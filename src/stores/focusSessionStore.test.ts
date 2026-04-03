import { describe, expect, it, beforeEach } from 'vitest'
import { useFocusSessionStore } from './focusSessionStore'

describe('useFocusSessionStore', () => {
  beforeEach(() => {
    useFocusSessionStore.setState({ sessions: [] })
  })

  describe('addSession', () => {
    it('adds a new focus session', () => {
      const { addSession } = useFocusSessionStore.getState()

      const session = addSession({
        taskId: 'task-1',
        projectId: 'project-1',
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-01T10:00:00.000Z',
        completedAt: '2024-01-01T10:25:00.000Z',
      })

      expect(session.id).toBeDefined()
      expect(session.taskId).toBe('task-1')
      expect(session.projectId).toBe('project-1')
      expect(session.mode).toBe('pomodoro')
      expect(session.duration).toBe(1500)

      const { sessions } = useFocusSessionStore.getState()
      expect(sessions).toHaveLength(1)
      expect(sessions[0].id).toBe(session.id)
    })

    it('adds session with null taskId', () => {
      const { addSession } = useFocusSessionStore.getState()

      const session = addSession({
        taskId: null,
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-01T10:00:00.000Z',
        completedAt: '2024-01-01T10:25:00.000Z',
      })

      expect(session.taskId).toBeNull()
      expect(session.projectId).toBeNull()
    })
  })

  describe('getSessionsByDateRange', () => {
    it('returns sessions within date range', () => {
      const { addSession } = useFocusSessionStore.getState()

      addSession({
        taskId: 'task-1',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-15T10:00:00.000Z',
        completedAt: '2024-01-15T10:25:00.000Z',
      })

      addSession({
        taskId: 'task-2',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-20T10:00:00.000Z',
        completedAt: '2024-01-20T10:25:00.000Z',
      })

      addSession({
        taskId: 'task-3',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-02-01T10:00:00.000Z',
        completedAt: '2024-02-01T10:25:00.000Z',
      })

      const { getSessionsByDateRange } = useFocusSessionStore.getState()
      const results = getSessionsByDateRange(
        new Date('2024-01-01'),
        new Date('2024-01-31')
      )

      expect(results).toHaveLength(2)
      expect(results[0].taskId).toBe('task-1')
      expect(results[1].taskId).toBe('task-2')
    })

    it('returns empty array when no sessions in range', () => {
      const { addSession } = useFocusSessionStore.getState()

      addSession({
        taskId: 'task-1',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-15T10:00:00.000Z',
        completedAt: '2024-01-15T10:25:00.000Z',
      })

      const { getSessionsByDateRange } = useFocusSessionStore.getState()
      const results = getSessionsByDateRange(
        new Date('2024-02-01'),
        new Date('2024-02-28')
      )

      expect(results).toHaveLength(0)
    })
  })

  describe('deleteSession', () => {
    it('removes session by id', () => {
      const { addSession, deleteSession } = useFocusSessionStore.getState()

      const session = addSession({
        taskId: 'task-1',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-01T10:00:00.000Z',
        completedAt: '2024-01-01T10:25:00.000Z',
      })

      deleteSession(session.id)

      const { sessions } = useFocusSessionStore.getState()
      expect(sessions).toHaveLength(0)
    })

    it('does nothing when session id does not exist', () => {
      const { addSession, deleteSession } = useFocusSessionStore.getState()

      addSession({
        taskId: 'task-1',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-01T10:00:00.000Z',
        completedAt: '2024-01-01T10:25:00.000Z',
      })

      deleteSession('non-existent-id')

      const { sessions } = useFocusSessionStore.getState()
      expect(sessions).toHaveLength(1)
    })
  })

  describe('getSessionsByTask', () => {
    it('returns sessions for specific task', () => {
      const { addSession } = useFocusSessionStore.getState()

      addSession({
        taskId: 'task-1',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-01T10:00:00.000Z',
        completedAt: '2024-01-01T10:25:00.000Z',
      })

      addSession({
        taskId: 'task-2',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-02T10:00:00.000Z',
        completedAt: '2024-01-02T10:25:00.000Z',
      })

      addSession({
        taskId: 'task-1',
        projectId: null,
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-03T10:00:00.000Z',
        completedAt: '2024-01-03T10:25:00.000Z',
      })

      const { getSessionsByTask } = useFocusSessionStore.getState()
      const results = getSessionsByTask('task-1')

      expect(results).toHaveLength(2)
      expect(results[0].taskId).toBe('task-1')
      expect(results[1].taskId).toBe('task-1')
    })
  })

  describe('getSessionsByProject', () => {
    it('returns sessions for specific project', () => {
      const { addSession } = useFocusSessionStore.getState()

      addSession({
        taskId: 'task-1',
        projectId: 'project-1',
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-01T10:00:00.000Z',
        completedAt: '2024-01-01T10:25:00.000Z',
      })

      addSession({
        taskId: 'task-2',
        projectId: 'project-2',
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-02T10:00:00.000Z',
        completedAt: '2024-01-02T10:25:00.000Z',
      })

      addSession({
        taskId: 'task-3',
        projectId: 'project-1',
        mode: 'pomodoro',
        duration: 1500,
        startedAt: '2024-01-03T10:00:00.000Z',
        completedAt: '2024-01-03T10:25:00.000Z',
      })

      const { getSessionsByProject } = useFocusSessionStore.getState()
      const results = getSessionsByProject('project-1')

      expect(results).toHaveLength(2)
      expect(results[0].projectId).toBe('project-1')
      expect(results[1].projectId).toBe('project-1')
    })
  })
})
