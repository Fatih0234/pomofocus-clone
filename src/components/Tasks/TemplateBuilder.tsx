import { useState, useRef, useEffect, useCallback } from 'react';
import { useTemplateStore } from '@/stores';
import { X, Plus, Trash2, Clock, Edit2 } from 'lucide-react';

interface TemplateTask {
  id: string;
  name: string;
  estimatedPomodoros: number;
}

interface TemplateBuilderProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const TemplateBuilder = ({ isOpen, onClose, onSave }: TemplateBuilderProps) => {
  const { templates, addTemplate } = useTemplateStore();
  const [templateName, setTemplateName] = useState('');
  const [tasks, setTasks] = useState<TemplateTask[]>([]);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskName, setEditingTaskName] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskPomodoros, setNewTaskPomodoros] = useState(1);
  const [error, setError] = useState<string | null>(null);
  
  const modalRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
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
    if (isOpen) {
      lastFocusedElement.current = document.activeElement as HTMLElement;
      const defaultName = `Template ${templates.length + 1}`;
      setTemplateName(defaultName);
      setTasks([]);
      setError(null);
      setShowAddTask(false);
      setNewTaskName('');
      setNewTaskPomodoros(1);
      setTimeout(() => nameInputRef.current?.focus(), 0);
    }
  }, [isOpen, templates.length]);

  useEffect(() => {
    if (isOpen && modalRef.current) {
      const cleanup = trapFocus(modalRef.current);
      return cleanup;
    }
  }, [isOpen, trapFocus, showAddTask]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAddTask) {
          setShowAddTask(false);
          setNewTaskName('');
          setNewTaskPomodoros(1);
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
  }, [isOpen, onClose, showAddTask]);

  const handleAddTask = () => {
    if (!newTaskName.trim()) return;
    
    const newTask: TemplateTask = {
      id: crypto.randomUUID(),
      name: newTaskName.trim(),
      estimatedPomodoros: newTaskPomodoros,
    };
    
    setTasks([...tasks, newTask]);
    setNewTaskName('');
    setNewTaskPomodoros(1);
    setShowAddTask(false);
    setError(null);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(tasks.filter(t => t.id !== taskId));
  };

  const handleUpdateTaskPomodoros = (taskId: string, delta: number) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          estimatedPomodoros: Math.max(1, Math.min(10, t.estimatedPomodoros + delta))
        };
      }
      return t;
    }));
  };

  const handleStartEditingTask = (task: TemplateTask) => {
    setEditingTaskId(task.id);
    setEditingTaskName(task.name);
  };

  const handleSaveTaskEdit = () => {
    if (!editingTaskName.trim()) return;
    
    setTasks(tasks.map(t => {
      if (t.id === editingTaskId) {
        return { ...t, name: editingTaskName.trim() };
      }
      return t;
    }));
    
    setEditingTaskId(null);
    setEditingTaskName('');
  };

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      setError('Template name is required');
      return;
    }
    
    if (tasks.length === 0) {
      setError('Add at least one task to the template');
      return;
    }

    const templateTasks = tasks.map(task => ({
      name: task.name,
      estimatedPomodoros: task.estimatedPomodoros,
    }));

    addTemplate(templateName.trim(), templateTasks);
    onSave();
    onClose();
    lastFocusedElement.current?.focus();
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        ref={modalRef}
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-builder-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 
            id="template-builder-title" 
            className="text-lg font-semibold text-gray-800"
          >
            CREATE TEMPLATE
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4">
          <label htmlFor="template-name" className="mb-1 block text-sm font-medium text-gray-700">
            Template Name
          </label>
          <input
            ref={nameInputRef}
            id="template-name"
            type="text"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Tasks</span>
            <span className="text-sm text-gray-500">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</span>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
            {tasks.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500">No tasks added yet</p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-lg bg-white p-3 shadow-sm"
                >
                  <div className="flex flex-1 items-center gap-3">
                    {editingTaskId === task.id ? (
                      <input
                        type="text"
                        value={editingTaskName}
                        onChange={(e) => setEditingTaskName(e.target.value)}
                        onBlur={handleSaveTaskEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveTaskEdit();
                          if (e.key === 'Escape') {
                            setEditingTaskId(null);
                            setEditingTaskName('');
                          }
                        }}
                        className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm text-gray-800 focus:border-blue-500 focus:outline-none"
                        autoFocus
                      />
                    ) : (
                      <span 
                        className="flex-1 text-sm text-gray-800 cursor-pointer"
                        onClick={() => handleStartEditingTask(task)}
                      >
                        {task.name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1">
                      <button
                        onClick={() => handleUpdateTaskPomodoros(task.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded text-gray-600 hover:bg-gray-200"
                        disabled={task.estimatedPomodoros <= 1}
                      >
                        -
                      </button>
                      <div className="flex items-center gap-1 text-sm text-gray-700">
                        <Clock className="h-3 w-3" />
                        <span>{task.estimatedPomodoros}</span>
                      </div>
                      <button
                        onClick={() => handleUpdateTaskPomodoros(task.id, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded text-gray-600 hover:bg-gray-200"
                        disabled={task.estimatedPomodoros >= 10}
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => handleStartEditingTask(task)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {showAddTask ? (
          <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <input
              type="text"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              placeholder="What are you working on?"
              className="mb-3 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddTask();
              }}
              autoFocus
            />
            <div className="mb-3 flex items-center gap-3">
              <span className="text-sm text-gray-600">Est Pomodoros:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setNewTaskPomodoros(Math.max(1, newTaskPomodoros - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
                >
                  -
                </button>
                <span className="w-8 text-center text-lg font-semibold text-gray-800">{newTaskPomodoros}</span>
                <button
                  onClick={() => setNewTaskPomodoros(Math.min(10, newTaskPomodoros + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowAddTask(false);
                  setNewTaskName('');
                  setNewTaskPomodoros(1);
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAddTask}
                disabled={!newTaskName.trim()}
                className="flex-1 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Task
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowAddTask(true)}
            className="mb-6 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white py-3 text-gray-600 transition hover:border-gray-400 hover:bg-gray-50 hover:text-gray-800"
          >
            <Plus className="h-5 w-5" />
            Add Task
          </button>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveTemplate}
            className="flex-1 rounded-lg bg-gray-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-900"
          >
            Save Template
          </button>
        </div>
      </div>
    </div>
  );
};
