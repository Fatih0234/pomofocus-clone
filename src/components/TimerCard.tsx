import { useTimerStore } from '@/stores/useTimerStore'

const labels = {
  pomodoro: 'Focus time',
  shortBreak: 'Short break',
  longBreak: 'Long break',
} as const

export function TimerCard() {
  const { mode, remainingSeconds } = useTimerStore()
  const minutes = String(Math.floor(remainingSeconds / 60)).padStart(2, '0')
  const seconds = String(remainingSeconds % 60).padStart(2, '0')

  return (
    <section className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-black/25 sm:p-8">
      <p className="text-sm font-medium uppercase tracking-[0.3em] text-white/45">
        {labels[mode]}
      </p>
      <div className="mt-6 flex items-end gap-3 font-mono text-7xl font-semibold tracking-tight text-white sm:text-8xl">
        <span>{minutes}</span>
        <span className="pb-2 text-brand">:</span>
        <span>{seconds}</span>
      </div>
      <p className="mt-4 text-sm text-white/55">Scaffold complete. Timer behavior comes next.</p>
    </section>
  )
}
