// Web Audio API sound generation
let audioContext: AudioContext | null = null;
let lastAlarmTime = 0;

const getAudioContext = (): AudioContext => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
};

// Initialize on user interaction (browser requirement)
export const initAudioContext = (): void => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
};

// Generate bell sound using oscillator
export const playBellSound = (volume: number = 50): void => {
  // Debounce: max 1 alarm per 5 seconds
  const now = Date.now();
  if (now - lastAlarmTime < 5000) return;
  lastAlarmTime = now;

  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(523.25, ctx.currentTime); // C5 note
  oscillator.frequency.exponentialRampToValueAtTime(261.63, ctx.currentTime + 0.5);

  gainNode.gain.setValueAtTime(volume / 100, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.5);
};

// Generate ticking sound
export const playTickSound = (volume: number = 50): void => {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = 'square';
  oscillator.frequency.setValueAtTime(800, ctx.currentTime);

  gainNode.gain.setValueAtTime(volume / 100 * 0.1, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.05);
};

// Check if audio context is running
export const isAudioContextRunning = (): boolean => {
  return audioContext?.state === 'running';
};
