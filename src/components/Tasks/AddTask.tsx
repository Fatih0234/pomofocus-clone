import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Minus, Plus, StickyNote } from 'lucide-react';
import { useTaskStore, useProjectStore } from '@/stores';
import type { Task } from '@/types';

type AddTaskProps = {
  isOpen: boolean;
  onClose: () => void;
  task?: Task | null;
  onAddProject?: () => void;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const AddTask = ({ isOpen, onClose, task, onAddProject }: AddTaskProps) => {
  const isEditMode = Boolean(task);
  const { addTask, updateTask } = useTaskStore();
  const { projects } = useProjectStore();

  const [name, setName] = useState('');
  const [estimatedPomodoros, setEstimatedPomodoros] = useState(1);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const projectButtonRef = useRef<HTMLButtonElement>(null);

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId),
    [projects, selectedProjectId],
  );

  useEffect(() => {
    if (!isOpen) return;

    setName(task?.name ?? '');
    setEstimatedPomodoros(clamp(task?.estimatedPomodoros ?? 1, 1, 10));
    setSelectedProjectId(task?.projectId ?? null);
    setNotes(task?.notes ?? '');
    setShowNotes(Boolean(task?.notes));
    setShowProjectDropdown(false);
  }, [isOpen, task]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showProjectDropdown) {
          setShowProjectDropdown(false);
          return;
        }
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, showProjectDropdown]);

  useEffect(() => {
    if (!isOpen) return;
    firstInputRef.current?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (isEditMode && task) {
      updateTask(task.id, {
        name: trimmedName,
        estimatedPomodoros,
        projectId: selectedProjectId ?? undefined,
        notes: notes.trim() ? notes.trim() : undefined,
      });
    } else {
      addTask(
        trimmedName,
        estimatedPomodoros,
        selectedProjectId ?? undefined,
        notes.trim() ? notes.trim() : undefined,
      );
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        ref={modalRef}
        className="w-full max-w-xl rounded-2xl border border-white/20 bg-slate-900 p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="task-modal-title" className="text-xl font-semibold text-white">
          {isEditMode ? 'Edit Task' : 'Add Task'}
        </h3>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          <input
            ref={firstInputRef}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="What are you working on?"
            className="min-h-11 w-full rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 focus:border-white/40 focus:outline-none"
            aria-label="Task name"
          />

          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-sm text-white/70">Est Pomodoros</div>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEstimatedPomodoros((current) => clamp(current - 1, 1, 10))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white/80 transition hover:bg-white/10"
                aria-label="Decrease estimated pomodoros"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-10 text-center text-lg font-semibold text-white">{estimatedPomodoros}</span>
              <button
                type="button"
                onClick={() => setEstimatedPomodoros((current) => clamp(current + 1, 1, 10))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white/80 transition hover:bg-white/10"
                aria-label="Increase estimated pomodoros"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-sm text-white/70">Project</div>
            <button
              ref={projectButtonRef}
              type="button"
              onClick={() => setShowProjectDropdown((current) => !current)}
              className="mt-2 flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-white/80"
              aria-expanded={showProjectDropdown}
              aria-haspopup="listbox"
            >
              <span className="flex items-center gap-2">
                {selectedProject ? (
                  <>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selectedProject.color }} />
                    <span>{selectedProject.name}</span>
                  </>
                ) : (
                  <span>No project</span>
                )}
              </span>
              <ChevronDown className="h-4 w-4" />
            </button>

            {showProjectDropdown && (
              <div className="absolute left-3 right-3 top-[88px] z-10 rounded-lg border border-white/10 bg-slate-900 py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(null);
                    setShowProjectDropdown(false);
                    projectButtonRef.current?.focus();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10"
                >
                  <span className="h-2.5 w-2.5 rounded-full border border-white/40" />
                  No project
                </button>
                {projects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(project.id);
                      setShowProjectDropdown(false);
                      projectButtonRef.current?.focus();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10"
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: project.color }} />
                    {project.name}
                  </button>
                ))}
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setShowProjectDropdown(false);
                    onClose();
                    onAddProject?.();
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-brand transition hover:bg-white/10"
                >
                  + Add Project
                </button>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            {!showNotes && (
              <button
                type="button"
                onClick={() => setShowNotes(true)}
                className="text-sm text-white/70 transition hover:text-white"
              >
                + Add Note
              </button>
            )}

            {showNotes && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <StickyNote className="h-4 w-4" />
                  Notes
                </div>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={4}
                  placeholder="Add notes about this task..."
                  className="w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 focus:border-white/40 focus:outline-none"
                  aria-label="Task notes"
                />
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-white/20 px-4 py-3 text-sm text-white/80 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-white/20 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/30"
            >
              {isEditMode ? 'Save Task' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
