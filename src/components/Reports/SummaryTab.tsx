import { useState, useMemo } from 'react';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
} from 'date-fns';
import { Clock, Calendar, Flame } from 'lucide-react';
import { useFocusSessionStore, useProjectStore } from '@/stores';
import { MonthlyCalendar } from './MonthlyCalendar';
import { YearlyReport } from './YearlyReport';

export const SummaryTab = () => {
  const [viewMode, setViewMode] = useState<'week' | 'month' | 'year'>('week');
  const {
    getTotalHoursFocused,
    getUniqueDaysAccessed,
    getCurrentStreak,
    getProjectBreakdown,
  } = useFocusSessionStore();
  const { projects } = useProjectStore();

  const hoursFocused = getTotalHoursFocused();
  const daysAccessed = getUniqueDaysAccessed();
  const streak = getCurrentStreak();
  const projectBreakdownRaw = getProjectBreakdown();

  const projectBreakdown = useMemo(() => {
    return projectBreakdownRaw.map((item) => {
      const project = item.projectId
        ? projects.find((p) => p.id === item.projectId)
        : null;
      return {
        ...item,
        projectName: project?.name || 'No Project',
        color: project?.color || '#9CA3AF',
      };
    });
  }, [projectBreakdownRaw, projects]);

  const totalMinutes = projectBreakdown.reduce(
    (sum, p) => sum + p.minutes,
    0
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <ActivityCard
          icon={<Clock className="h-5 w-5" />}
          value={hoursFocused}
          label="hours focused"
          color="text-rose-500"
        />
        <ActivityCard
          icon={<Calendar className="h-5 w-5" />}
          value={daysAccessed}
          label="days accessed"
          color="text-amber-500"
        />
        <ActivityCard
          icon={<Flame className="h-5 w-5" />}
          value={streak}
          label="day streak"
          color="text-orange-500"
        />
      </div>

      <div className="flex justify-center gap-2">
        <ViewToggleButton
          active={viewMode === 'week'}
          onClick={() => setViewMode('week')}
        >
          Week
        </ViewToggleButton>
        <ViewToggleButton
          active={viewMode === 'month'}
          onClick={() => setViewMode('month')}
        >
          Month
        </ViewToggleButton>
        <ViewToggleButton
          active={viewMode === 'year'}
          onClick={() => setViewMode('year')}
        >
          Year
        </ViewToggleButton>
      </div>

      {viewMode === 'week' && <WeeklyBarChart />}
      {viewMode === 'month' && <MonthlyCalendar />}
      {viewMode === 'year' && <YearlyReport />}

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.28em] text-white/60">
          Project Breakdown
        </h3>
        <div className="space-y-2">
          {projectBreakdown.map((project) => (
            <div
              key={project.projectId || 'none'}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                <span className="text-sm text-white/80">
                  {project.projectName}
                </span>
              </div>
              <span className="text-sm text-white/60">
                {Math.floor(project.minutes / 60)}:
                {String(project.minutes % 60).padStart(2, '0')}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-sm text-white/60">Total</span>
          <span className="text-sm font-semibold text-white/80">
            {Math.floor(totalMinutes / 60)}:
            {String(totalMinutes % 60).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );
};

const ActivityCard = ({
  icon,
  value,
  label,
  color,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  color: string;
}) => (
  <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
    <div
      className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ${color}`}
    >
      {icon}
    </div>
    <div className="text-2xl font-bold text-white">{value}</div>
    <div className="text-xs text-white/60">{label}</div>
  </div>
);

const ViewToggleButton = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
      active
        ? 'bg-white/20 text-white'
        : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white/80'
    }`}
  >
    {children}
  </button>
);

const WeeklyBarChart = () => {
  const { sessions } = useFocusSessionStore();

  const weekData = useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

    const minutesPerDay = new Map<string, number>();
    sessions
      .filter((s) => s.mode === 'pomodoro')
      .forEach((session) => {
        const date = session.completedAt.split('T')[0];
        const current = minutesPerDay.get(date) || 0;
        minutesPerDay.set(date, current + session.duration);
      });

    return days.map((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const minutes = minutesPerDay.get(dateStr) || 0;
      return {
        day: format(day, 'EEE'),
        date: dateStr,
        minutes,
        hours: Math.round((minutes / 60) * 10) / 10,
      };
    });
  }, [sessions]);

  const maxMinutes = Math.max(...weekData.map((d) => d.minutes), 1);
  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.28em] text-white/60">
        This Week
      </h3>
      <div className="flex items-end justify-between gap-2">
        {weekData.map((day) => {
          const heightPercent = Math.min((day.minutes / maxMinutes) * 100, 100);
          const isToday = day.date === today;

          return (
            <div key={day.date} className="flex flex-1 flex-col items-center">
              <div className="relative w-full">
                <div
                  className="w-full rounded-t-lg bg-rose-500/80 transition-all hover:bg-rose-500"
                  style={{ height: `${Math.max(heightPercent, 4)}px` }}
                />
                {day.minutes > 0 && (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] text-white/60">
                    {day.hours}h
                  </div>
                )}
              </div>
              <div
                className={`mt-2 text-xs ${
                  isToday ? 'font-semibold text-white' : 'text-white/50'
                }`}
              >
                {day.day}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
