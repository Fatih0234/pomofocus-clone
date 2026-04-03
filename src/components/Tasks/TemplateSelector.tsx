import { useState, useRef, useEffect, useCallback } from 'react';
import { useTemplateStore } from '@/stores';
import { X, Plus, Trash2, FileText, Clock } from 'lucide-react';
import type { Template } from '@/types';

interface TemplateSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: Template) => void;
  onCreateNew: () => void;
}

export const TemplateSelector = ({ isOpen, onClose, onSelectTemplate, onCreateNew }: TemplateSelectorProps) => {
  const { templates, deleteTemplate } = useTemplateStore();
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);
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
        if (templateToDelete) {
          setTemplateToDelete(null);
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
  }, [isOpen, onClose, templateToDelete]);

  const handleSelectTemplate = (template: Template) => {
    onSelectTemplate(template);
    onClose();
    lastFocusedElement.current?.focus();
  };

  const handleDeleteTemplate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteTemplate(id);
    setTemplateToDelete(null);
  };

  const handleCreateNew = () => {
    onCreateNew();
    onClose();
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
        aria-labelledby="template-selector-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 
            id="template-selector-title" 
            className="text-lg font-semibold text-gray-800"
          >
            SELECT A TEMPLATE
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {templates.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-gray-500">No template has been created yet.</p>
          </div>
        ) : (
          <div className="mb-6 max-h-80 overflow-y-auto space-y-2">
            {templates.map((template) => (
              <div
                key={template.id}
                onClick={() => handleSelectTemplate(template)}
                className="group flex cursor-pointer items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-3 transition hover:border-gray-300 hover:bg-gray-100"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-800">{template.name}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span>{template.tasks.length} tasks</span>
                      <span>•</span>
                      <span>{new Date(template.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setTemplateToDelete(template.id);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                  aria-label={`Delete template "${template.name}"`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={handleCreateNew}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white py-3 text-gray-600 transition hover:border-gray-400 hover:bg-gray-50 hover:text-gray-800"
        >
          <Plus className="h-5 w-5" />
          Create New
        </button>

        {templateToDelete && (
          <div 
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setTemplateToDelete(null)}
          >
            <div 
              className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-800">Delete Template?</h3>
              <p className="mt-2 text-sm text-gray-600">
                This action cannot be undone. The template will be permanently removed.
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => setTemplateToDelete(null)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={(e) => handleDeleteTemplate(templateToDelete, e)}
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
