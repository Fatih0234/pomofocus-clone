import { useState } from 'react';
import { useTaskStore } from '@/stores';
import { TaskItem } from './TaskItem';
import { AddTask } from './AddTask';
import { TemplateSelector } from './TemplateSelector';
import { TemplateBuilder } from './TemplateBuilder';
import { ProjectManager } from './ProjectManager';
import { Trash2, Folder, MoreVertical, LayoutTemplate, GripVertical } from 'lucide-react';
import type { Task } from '@/types';
import type { Template } from '@/types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableTaskItemProps {
  task: Task;
  index: number;
  onEdit: (task: Task) => void;
}

const SortableTaskItem = ({ task, index, onEdit }: SortableTaskItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab active:cursor-grabbing"
    >
      <TaskItem
        task={task}
        index={index}
        onEdit={onEdit}
        dragHandle={<GripVertical className="h-4 w-4 text-white/40" />}
      />
    </div>
  );
};

export const TaskList = () => {
  const { tasks, clearCompletedTasks, loadTasks, reorderTasks } = useTaskStore();
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [showTaskMenu, setShowTaskMenu] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [showTemplateBuilder, setShowTemplateBuilder] = useState(false);
  const [showProjectManager, setShowProjectManager] = useState(false);

  const completedCount = tasks.filter((t) => t.isCompleted).length;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = tasks.findIndex((t) => t.id === active.id);
      const newIndex = tasks.findIndex((t) => t.id === over.id);
      reorderTasks(oldIndex, newIndex);
    }
  };

  const handleSelectTemplate = (template: Template) => {
    const newTasks: Task[] = template.tasks.map((task, index) => ({
      id: crypto.randomUUID(),
      name: task.name,
      estimatedPomodoros: task.estimatedPomodoros,
      completedPomodoros: 0,
      isActive: index === 0,
      isCompleted: false,
    }));
    loadTasks(newTasks);
  };

  const handleCreateNewTemplate = () => {
    setShowTemplateBuilder(true);
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3 px-4">
      <div className="flex gap-2">
        <button
          onClick={() => {
            setEditingTask(null);
            setShowTaskModal(true);
          }}
          className="flex-1 rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
        >
          + Add Task
        </button>
        <div className="relative">
          <button
            onClick={() => setShowTaskMenu(!showTaskMenu)}
            className="flex h-full min-h-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 px-3 text-white/80 transition hover:bg-white/20 hover:text-white"
            aria-label="Task options"
            aria-expanded={showTaskMenu}
          >
            <MoreVertical className="h-5 w-5" />
          </button>
          {showTaskMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowTaskMenu(false)}
              />
              <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-white/10 bg-slate-900 py-1 shadow-lg">
                <button
                  onClick={() => {
                    setShowTaskMenu(false);
                    setShowTemplateSelector(true);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10"
                >
                  <LayoutTemplate className="h-4 w-4" />
                  Use Template
                </button>
                <button
                  onClick={() => {
                    setShowTaskMenu(false);
                    setShowProjectManager(true);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10"
                >
                  <Folder className="h-4 w-4" />
                  Manage Projects
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task, index) => (
            <SortableTaskItem
              key={task.id}
              task={task}
              index={index}
              onEdit={(taskToEdit) => {
                setEditingTask(taskToEdit);
                setShowTaskModal(true);
              }}
            />
          ))}
        </SortableContext>
      </DndContext>
      {completedCount > 0 && (
        <button
          onClick={clearCompletedTasks}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <Trash2 className="h-4 w-4" />
          Clear all finished ({completedCount})
        </button>
      )}

      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg border border-white/10 bg-slate-900 p-6">
            <h3 className="text-lg font-semibold text-white">Cannot Delete Project</h3>
            <p className="mt-2 text-sm text-white/60">
              This project has tasks assigned to it. Please remove or reassign those tasks before deleting the project.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setProjectToDelete(null)}
                className="flex-1 rounded-lg bg-white/20 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/30"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      <AddTask
        isOpen={showTaskModal}
        task={editingTask}
        onClose={() => {
          setShowTaskModal(false);
          setEditingTask(null);
        }}
        onAddProject={() => setShowProjectManager(true)}
      />

      <TemplateSelector
        isOpen={showTemplateSelector}
        onClose={() => setShowTemplateSelector(false)}
        onSelectTemplate={handleSelectTemplate}
        onCreateNew={handleCreateNewTemplate}
      />

      <TemplateBuilder
        isOpen={showTemplateBuilder}
        onClose={() => setShowTemplateBuilder(false)}
        onSave={() => setShowTemplateSelector(true)}
      />

      <ProjectManager
        isOpen={showProjectManager}
        onClose={() => setShowProjectManager(false)}
      />
    </div>
  );
};
