import { useMemo, useState } from 'react';
import {
  format,
  startOfYear,
  endOfYear,
  eachMonthOfInterval,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  parseISO,
} from 'date-fns';
import { useFocusSessionStore } from '@/stores';
import { aggregateByDay, calculateStats, type DailyAggregation } from '@/utils/reports';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface YearlyReportProps {
  year?: number;
}

const HEATMAP_COLORS = {
  0: 'bg-white/5',
  1: 'bg-[#AF4949]/30',
  2: 'bg-[#AF4949]/50',
  3: 'bg-[#AF4949]/70',
  4: 'bg-[#AF4949]/85',
  5: 'bg-[#AF4949]',
};

const getHeatmapColor = (count: number): string => {
  if (count === 0) return HEATMAP_COLORS[0];
  if (count === 1) return HEATMAP_COLORS[1];
  if (count === 2) return HEATMAP_COLORS[2];
  if (count === 3 || count === 4) return HEATMAP_COLORS[3];
  return HEATMAP_COLORS[5];
};

export const YearlyReport = ({ year: initialYear }: YearlyReportProps = {}) => {
  const [selectedYear, setSelectedYear] = useState(initialYear ?? new Date().getFullYear());
  const sessions = useFocusSessionStore((state) => state.sessions);

  const yearData = useMemo(() => {
    const yearStart = startOfYear(new Date(selectedYear, 0, 1));
    const yearEnd = endOfYear(new Date(selectedYear, 0, 1));

    const dailyData = aggregateByDay(sessions, yearStart, yearEnd);
    const dayMap = new Map(dailyData.map((d) => [d.date, d]));

    const months = eachMonthOfInterval({ start: yearStart, end: yearEnd });

    const yearSessions = sessions.filter((session) => {
      const sessionDate = parseISO(session.completedAt);
      return sessionDate >= yearStart && sessionDate <= yearEnd && session.mode === 'pomodoro';
    });

    const stats = calculateStats(yearSessions);

    const sortedDays = dailyData
      .filter((d) => d.pomodoros > 0)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let currentStreak = 0;
    let maxStreak = 0;
    let streakCount = 0;

    for (let i = 0; i < sortedDays.length; i++) {
      if (i === 0) {
        currentStreak = 1;
      } else {
        const prevDate = new Date(sortedDays[i - 1].date);
        const currDate = new Date(sortedDays[i].date);
        const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          currentStreak++;
        } else {
          maxStreak = Math.max(maxStreak, currentStreak);
          currentStreak = 1;
        }
      }
      streakCount++;
    }
    maxStreak = Math.max(maxStreak, currentStreak);

    return {
      months,
      dayMap,
      stats: {
        ...stats,
        streakCount: maxStreak,
        activeDays: streakCount,
      },
    };
  }, [sessions, selectedYear]);

  const handlePrevYear = () => setSelectedYear((y) => y - 1);
  const handleNextYear = () => setSelectedYear((y) => y + 1);

  const canGoNext = selectedYear < new Date().getFullYear();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={handlePrevYear}
          className="rounded-full border border-white/10 bg-white/5 p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
          aria-label="Previous year"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="min-w-[100px] text-center text-xl font-semibold text-white">
          {selectedYear}
        </span>
        <button
          type="button"
          onClick={handleNextYear}
          disabled={!canGoNext}
          className="rounded-full border border-white/10 bg-white/5 p-2 text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Next year"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Total pomodoros" value={yearData.stats.totalPomodoros} />
        <StatCard label="Active days" value={yearData.stats.activeDays} />
        <StatCard label="Best streak" value={yearData.stats.streakCount} />
        <StatCard
          label="Best day"
          value={yearData.stats.bestDay ? yearData.stats.bestDay.pomodoros : 0}
          subtext={yearData.stats.bestDay ? format(parseISO(yearData.stats.bestDay.date), 'MMM d') : 'No data'}
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="mb-4 flex items-center justify-end gap-2 text-xs text-white/50">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="h-3 w-3 rounded-sm bg-white/5" />
            <div className="h-3 w-3 rounded-sm bg-[#AF4949]/30" />
            <div className="h-3 w-3 rounded-sm bg-[#AF4949]/50" />
            <div className="h-3 w-3 rounded-sm bg-[#AF4949]/70" />
            <div className="h-3 w-3 rounded-sm bg-[#AF4949]" />
          </div>
          <span>More</span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {yearData.months.map((month) => (
            <MonthHeatmap
              key={month.toISOString()}
              month={month}
              dayMap={yearData.dayMap}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

interface MonthHeatmapProps {
  month: Date;
  dayMap: Map<string, DailyAggregation>;
}

const MonthHeatmap = ({ month, dayMap }: MonthHeatmapProps) => {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const firstDayOfWeek = getDay(monthStart);
  const emptySlots = Array(firstDayOfWeek).fill(null);

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-white/80">
        {format(month, 'MMMM')}
      </h4>
      <div className="grid grid-cols-7 gap-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
          <div key={i} className="text-center text-[10px] text-white/40">
            {day}
          </div>
        ))}
        {emptySlots.map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}
        {days.map((day) => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const dayData = dayMap.get(dateKey);
          const count = dayData?.pomodoros ?? 0;

          return (
            <DayCell
              key={dateKey}
              date={day}
              count={count}
              minutes={dayData?.minutes ?? 0}
            />
          );
        })}
      </div>
    </div>
  );
};

interface DayCellProps {
  date: Date;
  count: number;
  minutes: number;
}

const DayCell = ({ date, count, minutes }: DayCellProps) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div
      className="relative aspect-square"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div
        className={`h-full w-full rounded-sm transition-all hover:scale-110 hover:ring-2 hover:ring-white/30 ${getHeatmapColor(
          count
        )}`}
      />
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-slate-900/95 px-3 py-2 text-xs text-white shadow-xl">
          <div className="font-medium">{format(date, 'MMM d, yyyy')}</div>
          <div className="text-white/70">
            {count === 0 ? 'No pomodoros' : `${count} pomodoro${count !== 1 ? 's' : ''}`}
          </div>
          {count > 0 && <div className="text-white/50">{minutes} minutes</div>}
          <div className="absolute bottom-0 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rotate-45 border-b border-r border-white/10 bg-slate-900/95" />
        </div>
      )}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
}

const StatCard = ({ label, value, subtext }: StatCardProps) => (
  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
    <p className="text-xs uppercase tracking-[0.28em] text-white/45">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    {subtext && <p className="mt-1 text-xs text-white/50">{subtext}</p>}
  </div>
);
