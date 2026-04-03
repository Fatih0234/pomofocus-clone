import { useState, useRef, useEffect, useCallback } from 'react';
import { useProjectStore, useTaskStore, PROJECT_COLORS, type ProjectColor } from '@/stores';
import { X, Plus, Trash2 } from 'lucide-react';

interface ProjectManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

const colorOptions: ProjectColor[] = ['Red', 'Teal', 'Blue', 'Purple', 'Green', 'Orange', 'Pink', 'Gray'];

export const ProjectManager = ({ isOpen, onClose }: ProjectManagerProps) => {
  const { projects, createProject, deleteProject, hasTasksAssigned } = useProjectStore();
  const { tasks } = useTaskStore();
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectColor, setNewProjectColor] = useState<ProjectColor>('Blue');
  const [projectError, setProjectError] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const lastFocusedElement = useRef<HTMLElement | null>(null);

  const trapFocus = useCallback((element: HTMLElement | null) => {
    if (!element) return;

    const focusableElements = element.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    element.addEventListener('keydown', handleTabKey);
    firstElement?.focus();

    return () => {
      element.removeEventListener('keydown', handleTabKey);
    };
  }, []);

  useEffect(() => {
    if (isOpen && modalRef.current) {
      lastFocusedElement.current = document.activeElement as HTMLElement;
      const cleanup = trapFocus(modalRef.current);
      return cleanup;
    }
  }, [isOpen, trapFocus]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (projectToDelete) {
          setProjectToDelete(null);
        } else if (showCreateForm) {
          setShowCreateForm(false);
          setProjectError(null);
          setNewProjectName('');
        } else {
          onClose();
          lastFocusedElement.current?.focus();
        }
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose, projectToDelete, showCreateForm]);

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    setProjectError(null);

    const trimmedName = newProjectName.trim();
    if (!trimmedName) {
      setProjectError('Project name is required');
      return;
    }

    const existingProject = projects.find(
      (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (existingProject) {
      setProjectError('A project with this name already exists');
      return;
    }

    createProject(trimmedName, newProjectColor);
    setNewProjectName('');
    setNewProjectColor('Blue');
    setShowCreateForm(false);
    setProjectError(null);
  };

  const handleDeleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteProject(id);
    setProjectToDelete(null);
  };

  const getTaskCountForProject = (projectId: string) => {
    return tasks.filter((t) => t.projectId === projectId).length;
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        ref={modalRef}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-manager-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 
            id="project-manager-title" 
            className="text-lg font-semibold text-gray-800"
          >
            Manage Projects
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="py-4 text-center">
            <p className="text-gray-500">No projects yet.</p>
          </div>
        ) : (
          <div className="mb-6 max-h-60 overflow-y-auto space-y-2">
            {projects.map((project) => {
              const taskCount = getTaskCountForProject(project.id);
              const canDelete = !hasTasksAssigned(project.id);
              
              return (
                <div
                  key={project.id}
                  className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <div>
                      <p className="font-medium text-gray-800">{project.name}</p>
                      <p className="text-sm text-gray-500">{taskCount} task{taskCount !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  {canDelete && (
                    <button
                      onClick={() => setProjectToDelete(project.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                      aria-label={`Delete project "${project.name}"`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!showCreateForm ? (
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white py-3 text-gray-600 transition hover:border-gray-400 hover:bg-gray-50 hover:text-gray-800"
          >
            <Plus className="h-5 w-5" />
            Create New Project
          </button>
        ) : (
          <form onSubmit={handleCreateProject} className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div>
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Project name"
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                autoFocus
              />
            </div>
            <div className="flex gap-2">
              {colorOptions.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewProjectColor(color)}
                  className={`h-8 w-8 rounded-full transition ${
                    newProjectColor === color ? 'ring-2 ring-gray-400 ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: PROJECT_COLORS[color] }}
                  title={color}
                />
              ))}
            </div>
            {projectError && (
              <p className="text-xs text-red-500">{projectError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setProjectError(null);
                  setNewProjectName('');
                }}
                className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded bg-blue-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-600"
              >
                Create
              </button>
            </div>
          </form>
        )}

        {projectToDelete && (
          <div 
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setProjectToDelete(null)}
          >
            <div 
              className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-800">Delete Project?</h3>
              <p className="mt-2 text-sm text-gray-600">
                This action cannot be undone. The project will be permanently removed.
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => setProjectToDelete(null)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={(e) => handleDeleteProject(projectToDelete, e)}
                  className="flex-1 rounded-lg bg-red-500 px-4 py-2 text-sm text-white transition hover:bg-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
