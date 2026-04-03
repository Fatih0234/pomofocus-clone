import { useState, useMemo } from 'react';
import { useFocusSessionStore, useProjectStore, useTaskStore } from '@/stores';
import { format, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { exportSessionsToCSV, downloadCSV } from '@/utils/csvExport';

const ITEMS_PER_PAGE = 10;

export const DetailTab = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const { sessions } = useFocusSessionStore();
  const { projects } = useProjectStore();
  const { tasks } = useTaskStore();

  const sortedSessions = useMemo(() => {
    return [...sessions]
      .filter((s) => s.mode === 'pomodoro')
      .sort(
        (a, b) =>
          new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
  }, [sessions]);

  const totalPages = Math.ceil(sortedSessions.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedSessions = sortedSessions.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  const getProjectInfo = (projectId: string | null) => {
    if (!projectId) return { name: 'No Project', color: '#9CA3AF' };
    const project = projects.find((p) => p.id === projectId);
    return project
      ? { name: project.name, color: project.color }
      : { name: 'No Project', color: '#9CA3AF' };
  };

  const getTaskName = (taskId: string | null) => {
    if (!taskId) return 'Untitled';
    const task = tasks.find((t) => t.id === taskId);
    return task?.name || 'Untitled';
  };

  const handleExportCSV = () => {
    if (sortedSessions.length === 0) {
      window.alert('No pomodoro sessions to export yet.');
      return;
    }

    const csvContent = exportSessionsToCSV(sortedSessions, tasks, projects);
    const filename = `focus-history-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    downloadCSV(csvContent, filename);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-[0.28em] text-white/60">
          Focus Time Detail
        </h3>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            disabled={sortedSessions.length === 0}
            className="flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-white/80 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3 w-3" />
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-2 text-xs text-white/40">
        <div className="col-span-3">DATE</div>
        <div className="col-span-4">PROJECT / TASK</div>
        <div className="col-span-3">DURATION</div>
        <div className="col-span-2"></div>
      </div>

      <div className="space-y-2">
        {paginatedSessions.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-white/5 p-8 text-center text-sm text-white/60">
            No focus sessions yet
          </div>
        ) : (
          paginatedSessions.map((session) => {
            const project = getProjectInfo(session.projectId);
            const taskName = getTaskName(session.taskId);
            const startTime = parseISO(session.startedAt);
            const endTime = parseISO(session.completedAt);

            return (
              <div
                key={session.id}
                className="grid grid-cols-12 items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm"
              >
                <div className="col-span-3">
                  <div className="text-white/80">
                    {format(startTime, 'd-MMM-yyyy')}
                  </div>
                  <div className="text-xs text-white/40">
                    {format(startTime, 'HH:mm')} ~ {format(endTime, 'HH:mm')}
                  </div>
                </div>
                <div className="col-span-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-xs"
                      style={{
                        backgroundColor: `${project.color}30`,
                        color: project.color,
                      }}
                    >
                      {project.name}
                    </span>
                  </div>
                  <div className="mt-1 text-white/80">{taskName}</div>
                </div>
                <div className="col-span-3 text-white/80">
                  {Math.floor(session.duration / 60)}:
                  {String(session.duration % 60).padStart(2, '0')}
                </div>
                <div className="col-span-2 text-right">
                  <button className="text-white/40 hover:text-white">
                    <span className="sr-only">Options</span>
                    <svg
                      className="h-4 w-4"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-4">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="rounded-lg border border-white/20 bg-white/5 p-2 text-white/60 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm text-white/60">
            {currentPage} / {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="rounded-lg border border-white/20 bg-white/5 p-2 text-white/60 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
