import { format, parseISO } from 'date-fns';
import type { FocusSession, Project, Task } from '../types';

const CSV_HEADERS = ['Date', 'Task Name', 'Project', 'Duration (min)', 'Completed'];

const escapeCsvField = (value: string | number | boolean | null | undefined): string => {
  const stringValue = value == null ? '' : String(value);
  return /[",\r\n]/.test(stringValue) ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
};

const getTaskName = (taskId: string | null, tasks: Task[]): string => {
  if (!taskId) return 'Unassigned';
  return tasks.find((task) => task.id === taskId)?.name ?? 'Unknown task';
};

const getProjectName = (projectId: string | null, projects: Project[]): string => {
  if (!projectId) return 'Unassigned';
  return projects.find((project) => project.id === projectId)?.name ?? 'Unknown project';
};

export const exportSessionsToCSV = (sessions: FocusSession[], tasks: Task[], projects: Project[]): string => {
  const pomodoroSessions = sessions.filter((session) => session.mode === 'pomodoro');

  const rows = pomodoroSessions.map((session) => [
    format(parseISO(session.completedAt), 'yyyy-MM-dd HH:mm'),
    getTaskName(session.taskId, tasks),
    getProjectName(session.projectId, projects),
    session.duration,
    session.completedAt ? 'Yes' : 'No',
  ]);

  return [CSV_HEADERS, ...rows].map((row) => row.map(escapeCsvField).join(',')).join('\r\n');
};

export const downloadCSV = (csvContent: string, filename: string): void => {
  if (typeof window === 'undefined') return;

  const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};
