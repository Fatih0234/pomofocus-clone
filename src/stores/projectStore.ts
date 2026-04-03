import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { Project } from '../types';

export const PROJECT_COLORS = {
  Red: '#AF4949',
  Teal: '#38858A',
  Blue: '#397097',
  Purple: '#7B68EE',
  Green: '#4CAF50',
  Orange: '#FF9800',
  Pink: '#E91E63',
  Gray: '#9E9E9E',
} as const;

export type ProjectColor = keyof typeof PROJECT_COLORS;

interface ProjectState {
  projects: Project[];
}

interface ProjectActions {
  createProject: (name: string, color: ProjectColor) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => { success: boolean; error?: string };
  getProjectById: (id: string | undefined) => Project | undefined;
  getProjectByName: (name: string) => Project | undefined;
  hasTasksAssigned: (id: string) => boolean;
}

export const useProjectStore = create<ProjectState & ProjectActions>()(
  persist(
    immer((set, get) => ({
      projects: [],

      createProject: (name, color) => {
        const now = new Date().toISOString();
        const newProject: Project = {
          id: crypto.randomUUID(),
          name: name.trim(),
          color: PROJECT_COLORS[color],
          createdAt: now,
          updatedAt: now,
        };
        set((state) => { state.projects.push(newProject); });
        return newProject;
      },

      updateProject: (id, updates) => {
        const now = new Date().toISOString();
        set((state) => {
          const project = state.projects.find((p) => p.id === id);
          if (project) {
            Object.assign(project, { ...updates, updatedAt: now });
          }
        });
      },

      deleteProject: (id) => {
        const { hasTasksAssigned } = get();
        
        if (hasTasksAssigned(id)) {
          return { success: false, error: 'Cannot delete project with assigned tasks' };
        }

        set((state) => {
          state.projects = state.projects.filter((p) => p.id !== id);
        });
        return { success: true };
      },

      getProjectById: (id) => {
        if (!id) return undefined;
        return get().projects.find((p) => p.id === id);
      },

      getProjectByName: (name) => {
        const trimmedName = name.trim().toLowerCase();
        return get().projects.find((p) => p.name.toLowerCase() === trimmedName);
      },

      hasTasksAssigned: () => false,
    })),
    {
      name: 'pomofocus-projects',
      version: 1,
    }
  )
);
