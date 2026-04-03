import { useState, useMemo, useEffect } from 'react';
import { format } from 'date-fns';
import { Settings, BarChart3, CheckCircle2 } from 'lucide-react';
import { TimerDisplay, TimerControls, ModeSelector } from '@/components/Timer';
import { TaskList } from '@/components/Tasks';
import { SettingsModal } from '@/components/Settings';
import { ReportsView } from '@/components/Reports';
import { useTimerStore, useTaskStore, useSettingsStore } from '@/stores';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAudio } from '@/hooks/useAudio';

function App() {
  usePageTitle();
  useAudio();
  
  const { mode, status } = useTimerStore();
  const { timerRunningColor, themeColors, darkModeWhenRunning, hourFormat } = useSettingsStore();
  const { tasks, activeTaskId } = useTaskStore();
  const [showSettings, setShowSettings] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  const today = format(currentTime, 'EEEE, MMMM d');
  const timeString = hourFormat === '12h' 
    ? format(currentTime, 'h:mm a')
    : format(currentTime, 'HH:mm');
  
  const currentColor = mode === 'pomodoro'
    ? themeColors.pomodoro
    : mode === 'shortBreak'
      ? themeColors.shortBreak
      : themeColors.longBreak;
    
  const backgroundColor = status === 'running' && timerRunningColor
    ? timerRunningColor
    : currentColor;
  
  const isRunning = status === 'running';
  const showDarkOverlay = isRunning && darkModeWhenRunning;
  
  const completedPomodoros = useMemo(() => {
    return tasks.filter(t => t.isCompleted).reduce((sum, t) => sum + (t.completedPomodoros || 0), 0);
  }, [tasks]);
  
  const activeTasksCount = tasks.filter(t => !t.isCompleted).length;
  const activeTask = tasks.find(t => t.id === activeTaskId && !t.isCompleted);
  const activeTaskIndex = activeTask ? tasks.filter(t => !t.isCompleted).findIndex(t => t.id === activeTaskId) : -1;

  return (
    <div 
      className="relative min-h-screen transition-colors duration-500 ease-in-out"
      style={{ backgroundColor }}
    >
      {showDarkOverlay && (
        <div 
          className="pointer-events-none fixed inset-0 z-10 bg-black/30 transition-opacity duration-500"
          aria-hidden="true"
        />
      )}
      <main className="relative z-0 mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {isRunning ? 'Timer running' : 'Timer paused'}
        </div>

        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-white" aria-hidden="true" />
            <h1 className="text-xl font-bold text-white">Pomofocus</h1>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReports(true)}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              aria-label="View reports"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Reports</span>
            </button>
            
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              aria-label="Open settings"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-2xl">
          <section 
            className="rounded-3xl border border-white/10 bg-white/10 p-6 shadow-xl backdrop-blur-sm sm:p-8"
            aria-label="Timer"
          >
            <div className="mb-6 flex justify-center">
              <ModeSelector />
            </div>
            
            <div className="mb-6">
              <TimerDisplay />
            </div>
            
            <div className="flex justify-center">
              <TimerControls />
            </div>
          </section>
        </div>

        {activeTasksCount > 0 && (
          <div className="text-center text-white/80">
            <p className="text-sm">
              {activeTask ? (
                <>
                  <span className="font-semibold">Task {activeTaskIndex + 1}:</span> {activeTask.name}
                  <span className="mx-2">•</span>
                  {activeTasksCount} remaining
                </>
              ) : (
                <>{activeTasksCount} task{activeTasksCount !== 1 ? 's' : ''} remaining</>
              )}
            </p>
          </div>
        )}

        <section aria-label="Tasks">
          <TaskList />
        </section>

        <footer className="mt-auto pt-6 text-center text-sm text-white/60">
          <p>{today} • {timeString}</p>
          {completedPomodoros > 0 && (
            <p className="mt-1">
              {completedPomodoros} pomodoro{completedPomodoros !== 1 ? 's' : ''} completed today
            </p>
          )}
        </footer>

        <SettingsModal 
          isOpen={showSettings} 
          onClose={() => setShowSettings(false)} 
        />

        {showReports && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Reports</h2>
                <button
                  type="button"
                  onClick={() => setShowReports(false)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                  aria-label="Close reports"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <ReportsView />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
