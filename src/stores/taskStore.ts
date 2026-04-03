import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Task } from '../types';
import { saveToStorage, loadFromStorage } from '../utils/storage';

interface TaskState {
  tasks: Task[];
  activeTaskId: string | null;
}

interface TaskActions {
  addTask: (name: string, estimatedPomodoros?: number, projectId?: string, notes?: string) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  completeTask: (id: string) => void;
  toggleTaskCompletion: (id: string) => void;
  setActiveTask: (id: string | null) => void;
  clearCompletedTasks: () => void;
  incrementPomodoro: (id: string, sessionId?: string | null) => void;
  loadTasks: (tasks: Array<{ name: string; estimatedPomodoros: number }>) => void;
  clearAllTasks: () => void;
  reorderTasks: (oldIndex: number, newIndex: number) => void;
}

export const useTaskStore = create<TaskState & TaskActions>()(
  immer((set) => ({
    tasks: loadFromStorage('pomofocus-tasks', 1, []),
    activeTaskId: null,

    addTask: (name, estimatedPomodoros = 1, projectId, notes) => {
      const newTask: Task = {
        id: crypto.randomUUID(),
        name,
        estimatedPomodoros,
        completedPomodoros: 0,
        isActive: false,
        isCompleted: false,
        projectId,
        notes,
        lastCompletedSessionId: null,
      };
      set((state) => {
        state.tasks.push(newTask);
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    updateTask: (id, updates) => {
      set((state) => {
        const task = state.tasks.find((t) => t.id === id);
        if (task) Object.assign(task, updates);
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    deleteTask: (id) => {
      set((state) => {
        state.tasks = state.tasks.filter((t) => t.id !== id);
        if (state.activeTaskId === id) state.activeTaskId = null;
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    completeTask: (id) => {
      set((state) => {
        const task = state.tasks.find((t) => t.id === id);
        if (task) {
          task.isCompleted = !task.isCompleted;
          if (task.isCompleted) {
            task.isActive = false;
          }
        }
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    toggleTaskCompletion: (id) => {
      set((state) => {
        const task = state.tasks.find((t) => t.id === id);
        if (task) {
          task.isCompleted = !task.isCompleted;
          if (task.isCompleted) {
            task.isActive = false;
          }
        }
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    setActiveTask: (id) => {
      set((state) => {
        state.tasks.forEach((t) => { t.isActive = t.id === id; });
        state.activeTaskId = id;
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    clearCompletedTasks: () => {
      set((state) => {
        state.tasks = state.tasks.filter((t) => !t.isCompleted);
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    incrementPomodoro: (id, sessionId) => {
      set((state) => {
        const task = state.tasks.find((t) => t.id === id);
        if (task) {
          if (sessionId && task.lastCompletedSessionId === sessionId) {
            return;
          }

          task.completedPomodoros += 1;
          task.lastCompletedSessionId = sessionId ?? null;
          if (task.completedPomodoros >= task.estimatedPomodoros) {
            task.isCompleted = true;
          }
        }
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    loadTasks: (newTasks) => {
      set((state) => {
        state.tasks = newTasks.map((taskData) => ({
          id: crypto.randomUUID(),
          name: taskData.name,
          estimatedPomodoros: taskData.estimatedPomodoros,
          completedPomodoros: 0,
          isActive: false,
          isCompleted: false,
          lastCompletedSessionId: null,
        }));
        state.activeTaskId = null;
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    clearAllTasks: () => {
      set((state) => {
        state.tasks = [];
        state.activeTaskId = null;
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },

    reorderTasks: (oldIndex, newIndex) => {
      set((state) => {
        const [movedTask] = state.tasks.splice(oldIndex, 1);
        state.tasks.splice(newIndex, 0, movedTask);
        saveToStorage('pomofocus-tasks', state.tasks, 1);
      });
    },
  }))
);
