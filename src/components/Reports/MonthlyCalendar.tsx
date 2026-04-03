import { useState, useMemo } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useFocusSessionStore } from '@/stores';

export const MonthlyCalendar = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { sessions } = useFocusSessionStore();

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const minutesPerDay = useMemo(() => {
    const map = new Map<string, number>();
    sessions
      .filter((s) => s.mode === 'pomodoro')
      .forEach((session) => {
        const date = session.completedAt.split('T')[0];
        const current = map.get(date) || 0;
        map.set(date, current + session.duration);
      });
    return map;
  }, [sessions]);

  const maxMinutes = useMemo(() => {
    return Math.max(...minutesPerDay.values(), 1);
  }, [minutesPerDay]);

  const getColorIntensity = (minutes: number) => {
    if (minutes === 0) return 'bg-white/5';
    const intensity = Math.min(minutes / maxMinutes, 1);
    if (intensity < 0.25) return 'bg-[#AF4949]/20';
    if (intensity < 0.5) return 'bg-[#AF4949]/40';
    if (intensity < 0.75) return 'bg-[#AF4949]/60';
    return 'bg-[#AF4949]/80';
  };

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const today = new Date();

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-medium text-white">
          {format(currentMonth, 'MMMM yyyy')}
        </span>
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-1">
        {weekDays.map((day) => (
          <div key={day} className="text-center text-xs text-white/40">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const minutes = minutesPerDay.get(dateStr) || 0;
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isToday = isSameDay(day, today);

          return (
            <div
              key={dateStr}
              className={`
                aspect-square rounded-lg p-1 text-center text-sm
                ${getColorIntensity(minutes)}
                ${isCurrentMonth ? 'text-white' : 'text-white/30'}
                ${isToday ? 'ring-2 ring-white' : ''}
                transition hover:scale-105
              `}
              title={`${format(day, 'MMM d')}: ${Math.floor(minutes / 60)}h ${minutes % 60}m`}
            >
              {format(day, 'd')}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 text-xs text-white/50">
        <span>Less</span>
        <div className="flex gap-1">
          <div className="h-3 w-3 rounded-sm bg-white/5" />
          <div className="h-3 w-3 rounded-sm bg-[#AF4949]/20" />
          <div className="h-3 w-3 rounded-sm bg-[#AF4949]/40" />
          <div className="h-3 w-3 rounded-sm bg-[#AF4949]/60" />
          <div className="h-3 w-3 rounded-sm bg-[#AF4949]/80" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
};
