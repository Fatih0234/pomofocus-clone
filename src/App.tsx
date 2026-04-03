import { format } from 'date-fns'
import { CheckCircle2, Clock3, Flame, TimerReset } from 'lucide-react'
import { TimerCard } from '@/components/TimerCard'
import { useTimerStore } from '@/stores/useTimerStore'

function App() {
  const { mode, sessionsCompleted, setMode } = useTimerStore()
  const today = format(new Date(), 'EEEE, MMMM d')

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/50">
            Pomofocus clone
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Focus foundation</h1>
          <p className="mt-1 text-sm text-white/60">{today}</p>
        </div>
        <div className="flex items-center gap-3 text-sm text-white/70">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <Flame className="h-4 w-4 text-brand" />
            {sessionsCompleted} sessions
          </span>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <TimerCard />

        <aside className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/20">
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-white/45">
            Starter controls
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            {[
              ['pomodoro', 'Focus'],
              ['shortBreak', 'Short break'],
              ['longBreak', 'Long break'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value as typeof mode)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  mode === value
                    ? 'border-brand bg-brand text-white'
                    : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-3 text-sm text-white/65">
            <p className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-brand" /> Vite + React + TypeScript</p>
            <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand" /> Tailwind configured</p>
            <p className="flex items-center gap-2"><TimerReset className="h-4 w-4 text-brand" /> Zustand ready for timer state</p>
          </div>
        </aside>
      </section>
    </main>
  )
}

export default App
