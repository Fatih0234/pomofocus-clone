import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { Template, Task } from '../types';

interface TemplateState {
  templates: Template[];
}

interface TemplateActions {
  addTemplate: (name: string, tasks: Template['tasks']) => boolean;
  saveTemplate: (name: string, currentTasks: Task[]) => { success: boolean; error?: string };
  loadTemplate: (id: string) => Template | null;
  updateTemplate: (id: string, updates: Partial<Template>) => void;
  deleteTemplate: (id: string) => void;
  getTemplateCount: () => number;
}

export const useTemplateStore = create<TemplateState & TemplateActions>()(
  persist(
    immer((set, get) => ({
      templates: [],

      addTemplate: (name, tasks) => {
        const now = new Date().toISOString();
        const newTemplate: Template = {
          id: crypto.randomUUID(),
          name,
          tasks,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => { state.templates.push(newTemplate); });
        return true;
      },

      saveTemplate: (name, currentTasks) => {
        if (!name.trim()) {
          return { success: false, error: 'Template name is required.' };
        }
        
        if (currentTasks.length === 0) {
          return { success: false, error: 'Cannot save empty task list as template.' };
        }
        
        // Convert full tasks to template task format (without ids, completion status)
        const templateTasks = currentTasks.map(task => ({
          name: task.name,
          estimatedPomodoros: task.estimatedPomodoros,
        }));
        
        const now = new Date().toISOString();
        const newTemplate: Template = {
          id: crypto.randomUUID(),
          name: name.trim(),
          tasks: templateTasks,
          createdAt: now,
          updatedAt: now,
        };
        
        set((state) => { state.templates.push(newTemplate); });
        return { success: true };
      },

      loadTemplate: (id) => {
        const template = get().templates.find((t) => t.id === id);
        return template || null;
      },

      updateTemplate: (id, updates) => {
        set((state) => {
          const template = state.templates.find((t) => t.id === id);
          if (template) {
            Object.assign(template, updates, { updatedAt: new Date().toISOString() });
          }
        });
      },

      deleteTemplate: (id) => {
        set((state) => {
          state.templates = state.templates.filter((t) => t.id !== id);
        });
      },

      getTemplateCount: () => get().templates.length,
    })),
    {
      name: 'pomofocus-templates',
      version: 1,
    }
  )
);
