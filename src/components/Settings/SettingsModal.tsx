import { useEffect, useRef, useCallback, useState } from 'react'
import { Bell, Clock, Volume2, X, Palette, Music, Check } from 'lucide-react'
import { useSettingsStore, useTimerStore } from '@/stores'
import { initAudioContext, playAlarm, startFocusSound, stopAllFocusSounds } from '@/utils/audio'
import { PRESET_COLORS } from '@/types'

type SettingsModalProps = {
  isOpen: boolean
  onClose: () => void
}

type TabType = 'timer' | 'sound' | 'theme'

type NumericSettingKey = 
  | 'pomodoroDuration' 
  | 'shortBreakDuration' 
  | 'longBreakDuration' 
  | 'alarmVolume' 
  | 'alarmRepeat'
  | 'focusVolume' 
  | 'tickingVolume'
type BooleanSettingKey = 
  | 'autoStartBreaks' 
  | 'autoStartPomodoros' 
  | 'tickingSound' 
  | 'desktopNotifications'
  | 'darkModeWhenRunning'
type AlarmSoundValue = 'bell' | 'digital' | 'none'
type FocusSoundValue = 'none' | 'brown' | 'white' | 'pink'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const inputClassName =
  'mt-3 w-full rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-white outline-none transition placeholder:text-white/30 focus:border-white/30 focus:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent'

const sectionCardClassName = 'rounded-2xl border border-white/10 bg-white/5 p-4'

const tabButtonClassName = (isActive: boolean) =>
  `flex items-center gap-2 px-4 py-2 text-sm font-medium transition rounded-lg ${
    isActive
      ? 'bg-white/20 text-white'
      : 'text-white/60 hover:text-white hover:bg-white/10'
  }`

function ToggleRow({
  label,
  enabled,
  onToggle,
}: {
  label: string
  enabled: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onToggle()
        }
      }}
      className="flex min-h-11 w-full items-center justify-between rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-left transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
      aria-pressed={enabled}
    >
      <span className="text-sm text-white/80">{label}</span>
      <span className={`relative h-6 w-11 rounded-full transition ${enabled ? 'bg-brand' : 'bg-white/20'}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${enabled ? 'left-5' : 'left-0.5'}`} />
      </span>
    </button>
  )
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const settings = useSettingsStore()
  const { syncDurationFromSettings } = useTimerStore()
  const modalRef = useRef<HTMLDivElement>(null)
  const lastFocusedElement = useRef<HTMLElement | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('timer')
  const [activeColorPicker, setActiveColorPicker] = useState<'pomodoro' | 'shortBreak' | 'longBreak' | null>(null)
  const focusSoundPreviewRef = useRef<(() => void) | null>(null)

  // Focus trap helper
  const trapFocus = useCallback((element: HTMLElement | null) => {
    if (!element) return

    const focusableElements = element.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }
    }

    element.addEventListener('keydown', handleTabKey)
    firstElement?.focus()

    return () => {
      element.removeEventListener('keydown', handleTabKey)
    }
  }, [])

  useEffect(() => {
    if (isOpen && modalRef.current) {
      lastFocusedElement.current = document.activeElement as HTMLElement
      const cleanup = trapFocus(modalRef.current)
      return () => {
        cleanup?.()
        lastFocusedElement.current?.focus()
      }
    }
  }, [isOpen, trapFocus])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Cleanup focus sound preview on close
  useEffect(() => {
    if (!isOpen && focusSoundPreviewRef.current) {
      focusSoundPreviewRef.current()
      focusSoundPreviewRef.current = null
    }
  }, [isOpen])

  if (!isOpen) return null

  const updateSettings = (patch: Partial<typeof settings>) => {
    useSettingsStore.setState(patch)
  }

  const updateNumberSetting = (key: NumericSettingKey, value: string, min: number, max: number) => {
    const numValue = key === 'pomodoroDuration' || key === 'shortBreakDuration' || key === 'longBreakDuration'
      ? parseFloat(value) || min
      : parseInt(value, 10) || min
    updateSettings({ [key]: clamp(numValue, min, max) } as Partial<typeof settings>)

    if (key === 'pomodoroDuration' || key === 'shortBreakDuration' || key === 'longBreakDuration') {
      syncDurationFromSettings()
    }
  }

  const updateBooleanSetting = (key: BooleanSettingKey, value: boolean) => {
    updateSettings({ [key]: value } as Partial<typeof settings>)
  }

  const handleAlarmTest = () => {
    initAudioContext()
    playAlarm(settings.alarmSound, settings.alarmVolume, 1)
  }

  const handleFocusSoundChange = (value: FocusSoundValue) => {
    // Stop previous preview
    if (focusSoundPreviewRef.current) {
      focusSoundPreviewRef.current()
      focusSoundPreviewRef.current = null
    }

    updateSettings({ focusSound: value })

    // Start preview if not 'none'
    if (value !== 'none') {
      initAudioContext()
      focusSoundPreviewRef.current = startFocusSound(value, settings.focusVolume)
      // Auto-stop after 3 seconds
      setTimeout(() => {
        if (focusSoundPreviewRef.current) {
          focusSoundPreviewRef.current()
          focusSoundPreviewRef.current = null
        }
      }, 3000)
    }
  }

  const handleFocusVolumeChange = (value: number) => {
    updateSettings({ focusVolume: value })
    // Update preview volume if playing
    if (focusSoundPreviewRef.current && settings.focusSound !== 'none') {
      stopAllFocusSounds()
      focusSoundPreviewRef.current = startFocusSound(settings.focusSound, value)
    }
  }

  // Color picker helpers
  const openColorPicker = (mode: 'pomodoro' | 'shortBreak' | 'longBreak') => {
    setActiveColorPicker(activeColorPicker === mode ? null : mode)
  }

  const selectColor = (mode: 'pomodoro' | 'shortBreak' | 'longBreak', color: string) => {
    updateSettings({
      themeColors: { ...settings.themeColors, [mode]: color }
    })
    setActiveColorPicker(null)
  }

  const getModeLabel = (mode: string) => {
    const labels: Record<string, string> = {
      pomodoro: 'Pomodoro',
      shortBreak: 'Short Break',
      longBreak: 'Long Break',
    }
    return labels[mode] || mode
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:px-4 sm:py-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={modalRef}
        className="flex h-full w-full max-w-none flex-col overflow-y-auto rounded-none border border-white/20 bg-white/10 p-4 text-white shadow-2xl shadow-black/40 backdrop-blur-xl sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-3xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/50">Settings</p>
            <h2 id="settings-title" className="mt-2 text-2xl font-semibold">Timer preferences</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 p-2 text-white/80 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-2 border-b border-white/10 pb-4">
          <button
            type="button"
            onClick={() => setActiveTab('timer')}
            className={tabButtonClassName(activeTab === 'timer')}
            aria-pressed={activeTab === 'timer'}
          >
            <Clock className="h-4 w-4" />
            Timer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sound')}
            className={tabButtonClassName(activeTab === 'sound')}
            aria-pressed={activeTab === 'sound'}
          >
            <Music className="h-4 w-4" />
            Sound
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={tabButtonClassName(activeTab === 'theme')}
            aria-pressed={activeTab === 'theme'}
          >
            <Palette className="h-4 w-4" />
            Theme
          </button>
        </div>

        {/* Timer Tab */}
        {activeTab === 'timer' && (
          <div className="mt-6 space-y-5">
            <section className={sectionCardClassName}>
              <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Clock className="h-4 w-4 text-brand" aria-hidden="true" />
                Timer Durations (minutes)
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block text-sm text-white/70">
                  Pomodoro
                  <input
                    type="number"
                    min={0.1}
                    max={180}
                    step={0.1}
                    value={settings.pomodoroDuration}
                    onChange={(event) => updateNumberSetting('pomodoroDuration', event.target.value, 0.1, 180)}
                    className={inputClassName}
                    aria-label="Pomodoro duration in minutes"
                  />
                </label>
                <label className="block text-sm text-white/70">
                  Short Break
                  <input
                    type="number"
                    min={0.1}
                    max={180}
                    step={0.1}
                    value={settings.shortBreakDuration}
                    onChange={(event) => updateNumberSetting('shortBreakDuration', event.target.value, 0.1, 180)}
                    className={inputClassName}
                    aria-label="Short break duration in minutes"
                  />
                </label>
                <label className="block text-sm text-white/70">
                  Long Break
                  <input
                    type="number"
                    min={0.1}
                    max={180}
                    step={0.1}
                    value={settings.longBreakDuration}
                    onChange={(event) => updateNumberSetting('longBreakDuration', event.target.value, 0.1, 180)}
                    className={inputClassName}
                    aria-label="Long break duration in minutes"
                  />
                </label>
              </div>
              <p className="mt-3 text-xs text-white/50">
                Tip: Use 0.1 minutes (6 seconds) for quick testing
              </p>
            </section>

            <section className={sectionCardClassName}>
              <div className="text-sm font-medium text-white/80">Auto-start</div>

              <div className="mt-4 space-y-3">
                <ToggleRow
                  label="Auto-start breaks"
                  enabled={settings.autoStartBreaks}
                  onToggle={() => updateBooleanSetting('autoStartBreaks', !settings.autoStartBreaks)}
                />
                <ToggleRow
                  label="Auto-start pomodoros"
                  enabled={settings.autoStartPomodoros}
                  onToggle={() => updateBooleanSetting('autoStartPomodoros', !settings.autoStartPomodoros)}
                />
              </div>
            </section>

            <section className={sectionCardClassName}>
              <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
                Notifications
              </div>

              <div className="mt-4">
                <ToggleRow
                  label="Desktop notifications"
                  enabled={settings.desktopNotifications}
                  onToggle={() => updateBooleanSetting('desktopNotifications', !settings.desktopNotifications)}
                />
              </div>
            </section>
          </div>
        )}

        {/* Sound Tab */}
        {activeTab === 'sound' && (
          <div className="mt-6 space-y-5">
            {/* Alarm Section */}
            <section className={sectionCardClassName}>
              <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Volume2 className="h-4 w-4 text-brand" aria-hidden="true" />
                Alarm Sound
              </div>

              <div className="mt-4 space-y-4">
                <label className="block text-sm text-white/70">
                  Alarm sound
                  <select
                    value={settings.alarmSound}
                    onChange={(event) => updateSettings({ alarmSound: event.target.value as AlarmSoundValue })}
                    className={inputClassName}
                    aria-label="Alarm sound selection"
                  >
                    <option value="bell">Bell</option>
                    <option value="digital">Digital</option>
                    <option value="none">None</option>
                  </select>
                </label>

                <div>
                  <div className="flex items-center justify-between text-sm text-white/70">
                    <span>Alarm volume</span>
                    <span aria-live="polite">{settings.alarmVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.alarmVolume}
                    onChange={(event) => updateNumberSetting('alarmVolume', event.target.value, 0, 100)}
                    className="mt-3 w-full accent-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    aria-label="Alarm volume"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm text-white/70">
                    <span>Alarm repeat</span>
                    <span aria-live="polite">{settings.alarmRepeat} time{settings.alarmRepeat !== 1 ? 's' : ''}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={settings.alarmRepeat}
                    onChange={(event) => updateNumberSetting('alarmRepeat', event.target.value, 1, 5)}
                    className="mt-3 w-full accent-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    aria-label="Alarm repeat count"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAlarmTest}
                  disabled={settings.alarmSound === 'none'}
                  className="w-full rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                >
                  Test Alarm
                </button>
              </div>
            </section>

            {/* Focus Sound Section */}
            <section className={sectionCardClassName}>
              <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Music className="h-4 w-4 text-brand" aria-hidden="true" />
                Focus Sound (plays during pomodoro)
              </div>

              <div className="mt-4 space-y-4">
                <label className="block text-sm text-white/70">
                  Focus sound
                  <select
                    value={settings.focusSound}
                    onChange={(event) => handleFocusSoundChange(event.target.value as FocusSoundValue)}
                    className={inputClassName}
                    aria-label="Focus sound selection"
                  >
                    <option value="none">None</option>
                    <option value="brown">Brown Noise</option>
                    <option value="white">White Noise</option>
                    <option value="pink">Pink Noise</option>
                  </select>
                </label>

                <div>
                  <div className="flex items-center justify-between text-sm text-white/70">
                    <span>Focus sound volume</span>
                    <span aria-live="polite">{settings.focusVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.focusVolume}
                    onChange={(event) => handleFocusVolumeChange(parseInt(event.target.value, 10))}
                    className="mt-3 w-full accent-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    aria-label="Focus sound volume"
                  />
                </div>
              </div>
            </section>

            {/* Ticking Sound Section */}
            <section className={sectionCardClassName}>
              <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Volume2 className="h-4 w-4 text-brand" aria-hidden="true" />
                Ticking Sound
              </div>

              <div className="mt-4 space-y-4">
                <ToggleRow
                  label="Enable ticking sound"
                  enabled={settings.tickingSound}
                  onToggle={() => updateBooleanSetting('tickingSound', !settings.tickingSound)}
                />

                <div>
                  <div className="flex items-center justify-between text-sm text-white/70">
                    <span>Ticking volume</span>
                    <span aria-live="polite">{settings.tickingVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={settings.tickingVolume}
                    onChange={(event) => updateNumberSetting('tickingVolume', event.target.value, 0, 100)}
                    className="mt-3 w-full accent-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    aria-label="Ticking volume"
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Theme Tab */}
        {activeTab === 'theme' && (
          <div className="mt-6 space-y-5">
            {/* Color Theme Section */}
            <section className={sectionCardClassName}>
              <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Palette className="h-4 w-4 text-brand" aria-hidden="true" />
                Color Themes
              </div>

              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/70">Mode colors</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openColorPicker('pomodoro')}
                      className="h-8 w-8 rounded-lg border-2 border-white/30 shadow-sm transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                      style={{ backgroundColor: settings.themeColors.pomodoro }}
                      aria-label="Pomodoro color"
                    />
                    <button
                      type="button"
                      onClick={() => openColorPicker('shortBreak')}
                      className="h-8 w-8 rounded-lg border-2 border-white/30 shadow-sm transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                      style={{ backgroundColor: settings.themeColors.shortBreak }}
                      aria-label="Short break color"
                    />
                    <button
                      type="button"
                      onClick={() => openColorPicker('longBreak')}
                      className="h-8 w-8 rounded-lg border-2 border-white/30 shadow-sm transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                      style={{ backgroundColor: settings.themeColors.longBreak }}
                      aria-label="Long break color"
                    />
                  </div>
                </div>

                {activeColorPicker && (
                  <div className="rounded-lg border border-white/20 bg-slate-800/90 p-4 shadow-lg">
                    <p className="mb-3 text-sm font-medium text-white">
                      Pick a color for {getModeLabel(activeColorPicker)}
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color.value}
                          type="button"
                          onClick={() => selectColor(activeColorPicker, color.value)}
                          className="flex h-10 w-10 items-center justify-center rounded-lg transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                          style={{ backgroundColor: color.value }}
                          aria-label={color.name}
                        >
                          {settings.themeColors[activeColorPicker] === color.value && (
                            <Check className="h-5 w-5 text-white" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Hour Format Section */}
            <section className={sectionCardClassName}>
              <div className="text-sm font-medium text-white/80">Time Format</div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateSettings({ hourFormat: '12h' })}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                    settings.hourFormat === '12h'
                      ? 'border-white/40 bg-white/20 text-white'
                      : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                  } focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent`}
                >
                  12-hour (1:30 PM)
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ hourFormat: '24h' })}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                    settings.hourFormat === '24h'
                      ? 'border-white/40 bg-white/20 text-white'
                      : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                  } focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent`}
                >
                  24-hour (13:30)
                </button>
              </div>
            </section>

            {/* Dark Mode Section */}
            <section className={sectionCardClassName}>
              <div className="text-sm font-medium text-white/80">Dark Mode</div>

              <div className="mt-4">
                <ToggleRow
                  label="Dark mode when timer is running"
                  enabled={settings.darkModeWhenRunning}
                  onToggle={() => updateBooleanSetting('darkModeWhenRunning', !settings.darkModeWhenRunning)}
                />
                <p className="mt-2 text-xs text-white/50">
                  Dims the interface when the timer is running to reduce distractions
                </p>
              </div>
            </section>

            {/* Timer Running Color (existing) */}
            <section className={sectionCardClassName}>
              <div className="text-sm font-medium text-white/80">Timer Running Color</div>

              <label className="mt-4 block text-sm text-white/70">
                Custom color when timer is running
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-white/20 bg-white/10 px-3 py-2">
                  <input
                    type="color"
                    value={settings.timerRunningColor ?? '#AF4949'}
                    onChange={(event) => updateSettings({ timerRunningColor: event.target.value })}
                    className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                    aria-label="Timer running color"
                  />
                  <span className="text-sm text-white/70">
                    {settings.timerRunningColor ?? '#AF4949'}
                  </span>
                </div>
              </label>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
