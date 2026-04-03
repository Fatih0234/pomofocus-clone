import { useState, useRef, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useTaskStore, useProjectStore } from '@/stores';
import type { Task } from '@/types';
import { MoreVertical, Check, Trash2, Edit3, StickyNote } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface TaskItemProps {
  task: Task;
  index: number;
  onEdit: (task: Task) => void;
  dragHandle?: ReactNode;
}

export const TaskItem = ({ task, index, onEdit, dragHandle }: TaskItemProps) => {
  const { setActiveTask, toggleTaskCompletion, deleteTask, activeTaskId } = useTaskStore();
  const { getProjectById } = useProjectStore();
  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showNotes, setShowNotes] = useState(Boolean(task.notes));
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMenuItemRef = useRef<HTMLButtonElement>(null);

  const isActive = task.id === activeTaskId;
  const project = getProjectById(task.projectId);

  useEffect(() => {
    if (showMenu && firstMenuItemRef.current) {
      firstMenuItemRef.current.focus();
    }
  }, [showMenu]);

  useEffect(() => {
    setShowNotes(Boolean(task.notes));
  }, [task.notes]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showDeleteConfirm) {
          setShowDeleteConfirm(false);
          menuButtonRef.current?.focus();
        } else if (showMenu) {
          setShowMenu(false);
          menuButtonRef.current?.focus();
        }
      }
    };

    if (showMenu || showDeleteConfirm) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [showMenu, showDeleteConfirm]);

  const handleComplete = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    toggleTaskCompletion(task.id);
  };

  const handleDelete = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    if (isActive) {
      setShowDeleteConfirm(true);
    } else {
      deleteTask(task.id);
    }
    setShowMenu(false);
  };

  const confirmDelete = () => {
    deleteTask(task.id);
    setShowDeleteConfirm(false);
  };

  const handleEdit = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    onEdit(task);
    setShowMenu(false);
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setShowMenu(!showMenu);
    }
  };

  const handleMenuItemKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  const markdownComponents = {
    ul: ({ children }: { children?: ReactNode }) => (
      <ul className="ml-4 list-disc space-y-1">{children}</ul>
    ),
    ol: ({ children }: { children?: ReactNode }) => (
      <ol className="ml-4 list-decimal space-y-1">{children}</ol>
    ),
    p: ({ children }: { children?: ReactNode }) => (
      <p className="text-sm leading-relaxed text-white/80">{children}</p>
    ),
    strong: ({ children }: { children?: ReactNode }) => (
      <strong className="font-semibold text-white">{children}</strong>
    ),
    em: ({ children }: { children?: ReactNode }) => (
      <em className="italic text-white/80">{children}</em>
    ),
    li: ({ children }: { children?: ReactNode }) => (
      <li className="text-sm leading-relaxed text-white/80">{children}</li>
    ),
  };

  return (
    <>
      <div
        onClick={() => setActiveTask(task.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setActiveTask(task.id);
          }
        }}
        role="button"
        tabIndex={0}
        className={`cursor-pointer rounded-lg border p-4 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${
          isActive
            ? 'border-white/30 bg-white/10'
            : 'border-white/10 bg-white/5 hover:bg-white/10'
        } ${task.isCompleted ? 'opacity-60' : ''}`}
        aria-pressed={isActive}
        aria-label={`${task.name}, ${task.isCompleted ? 'completed' : 'not completed'}, ${task.completedPomodoros} of ${task.estimatedPomodoros} pomodoros${project ? `, project: ${project.name}` : ''}`}
      >
        <div className="flex items-center gap-3">
          {dragHandle && (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center text-white/40" aria-hidden="true">
              {dragHandle}
            </span>
          )}
            <button
              onClick={handleComplete}
              onKeyDown={(e) => handleMenuItemKeyDown(e, () => toggleTaskCompletion(task.id))}
              className={`flex h-5 w-5 items-center justify-center rounded border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-transparent ${
                task.isCompleted
                  ? 'border-white/40 bg-white/20'
                : 'border-white/30 hover:border-white/50'
            }`}
            aria-label={task.isCompleted ? 'Mark task as incomplete' : 'Mark task as complete'}
            aria-pressed={task.isCompleted}
          >
            {task.isCompleted && <Check className="h-3 w-3 text-white" aria-hidden="true" />}
          </button>

          {isActive && !task.isCompleted && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">
              #{index + 1}
            </span>
          )}

          <div className="flex flex-1 flex-col gap-1">
            <span className={`${task.isCompleted ? 'line-through opacity-50' : ''}`}>
              {task.name}
            </span>
            {project && (
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                <span className="text-xs text-white/60">{project.name}</span>
              </div>
            )}
            {task.notes && (
              <div className="mt-2 rounded-md border border-white/10 bg-black/10 px-3 py-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowNotes((prev) => !prev);
                  }}
                  className="mb-2 flex items-center gap-1.5 text-xs text-white/70 transition hover:text-white"
                  aria-expanded={showNotes}
                  aria-label={showNotes ? 'Collapse notes' : 'Expand notes'}
                >
                  <StickyNote className="h-3 w-3" aria-hidden="true" />
                  <span>{showNotes ? 'Hide notes' : 'Show notes'}</span>
                </button>

                {showNotes && (
                  <div className="space-y-2">
                    <ReactMarkdown components={markdownComponents}>
                      {task.notes}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            )}
          </div>

          <span className="text-sm text-white/60">
            Pomos: {task.completedPomodoros}/{task.estimatedPomodoros}
          </span>

          <div className="relative">
            <button
              ref={menuButtonRef}
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              onKeyDown={handleMenuKeyDown}
              className="flex h-8 w-8 items-center justify-center rounded text-white/60 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-transparent"
              aria-label="Task options"
              aria-expanded={showMenu}
              aria-haspopup="true"
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <div 
                  className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border border-white/10 bg-slate-900 py-1 shadow-lg"
                  role="menu"
                >
                  <button
                    ref={firstMenuItemRef}
                    onClick={(e) => handleComplete(e)}
                    onKeyDown={(e) => handleMenuItemKeyDown(e, () => toggleTaskCompletion(task.id))}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10 focus:outline-none focus-visible:bg-white/10"
                    role="menuitem"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {task.isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
                  </button>
                  <button
                    onClick={handleEdit}
                    onKeyDown={(e) => handleMenuItemKeyDown(e, () => handleEdit(e))}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10 focus:outline-none focus-visible:bg-white/10"
                    role="menuitem"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    onClick={handleDelete}
                    onKeyDown={(e) => handleMenuItemKeyDown(e, () => handleDelete(e))}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-400 transition hover:bg-white/10 focus:outline-none focus-visible:bg-white/10"
                    role="menuitem"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-task-title"
        >
          <div className="w-full max-w-sm rounded-lg border border-white/10 bg-slate-900 p-6">
            <h3 id="delete-task-title" className="text-lg font-semibold text-white">Delete Active Task?</h3>
            <p className="mt-2 text-sm text-white/60">
              This task is currently active. Deleting it will stop tracking pomodoros for this task.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  menuButtonRef.current?.focus();
                }}
                onKeyDown={(e) => handleMenuItemKeyDown(e, () => {
                  setShowDeleteConfirm(false);
                  menuButtonRef.current?.focus();
                })}
                className="flex-1 rounded-lg border border-white/10 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                onKeyDown={(e) => handleMenuItemKeyDown(e, confirmDelete)}
                className="flex-1 rounded-lg bg-red-500 px-4 py-2 text-sm text-white transition hover:bg-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
