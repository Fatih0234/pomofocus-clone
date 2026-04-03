// Web Audio API sound generation for focus sounds and alarms
let audioContext: AudioContext | null = null;
let lastAlarmTime = 0;

// Active noise sources for cleanup
const activeNoiseSources: Array<{
  noise: AudioBufferSourceNode;
  gainNode: GainNode;
  audioContext: AudioContext;
}> = [];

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

// Check if audio context is running
export const isAudioContextRunning = (): boolean => {
  return audioContext?.state === 'running';
};

// Generate brown noise buffer
const createBrownNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);

  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    output[i] = (lastOut + (0.02 * white)) / 1.02;
    lastOut = output[i];
    output[i] *= 3.5;
  }

  return noiseBuffer;
};

// Generate white noise buffer
const createWhiteNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }

  return noiseBuffer;
};

// Generate pink noise buffer
const createPinkNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);

  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    output[i] *= 0.11;
    b6 = white * 0.115926;
  }

  return noiseBuffer;
};

// Start focus sound (brown/white/pink noise)
export const startFocusSound = (
  type: 'brown' | 'white' | 'pink',
  volume: number
): (() => void) => {
  const ctx = getAudioContext();

  // Stop any existing focus sounds
  stopAllFocusSounds();

  let noiseBuffer: AudioBuffer;
  switch (type) {
    case 'brown':
      noiseBuffer = createBrownNoiseBuffer(ctx);
      break;
    case 'white':
      noiseBuffer = createWhiteNoiseBuffer(ctx);
      break;
    case 'pink':
      noiseBuffer = createPinkNoiseBuffer(ctx);
      break;
    default:
      noiseBuffer = createBrownNoiseBuffer(ctx);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;

  const gainNode = ctx.createGain();
  gainNode.gain.value = volume / 100;

  // Add lowpass filter for brown noise to make it softer
  if (type === 'brown') {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    noise.connect(filter);
    filter.connect(gainNode);
  } else {
    noise.connect(gainNode);
  }

  gainNode.connect(ctx.destination);
  noise.start();

  const source = { noise, gainNode, audioContext: ctx };
  activeNoiseSources.push(source);

  // Return cleanup function
  return () => {
    const index = activeNoiseSources.indexOf(source);
    if (index > -1) {
      activeNoiseSources.splice(index, 1);
    }
    try {
      noise.stop();
      noise.disconnect();
      gainNode.disconnect();
    } catch {
      // Ignore errors if already stopped
    }
  };
};

// Stop all active focus sounds
export const stopAllFocusSounds = (): void => {
  while (activeNoiseSources.length > 0) {
    const source = activeNoiseSources.pop();
    if (source) {
      try {
        source.noise.stop();
        source.noise.disconnect();
        source.gainNode.disconnect();
      } catch {
        // Ignore errors if already stopped
      }
    }
  }
};

// Update focus sound volume
export const updateFocusSoundVolume = (volume: number): void => {
  activeNoiseSources.forEach((source) => {
    source.gainNode.gain.value = volume / 100;
  });
};

const playAudioFile = (src: string, volume: number): void => {
  const audio = new Audio(src);
  audio.volume = volume / 100;
  void audio.play().catch(() => {});
};

export const playClickSound = (volume: number = 50): void => {
  playAudioFile('/sounds/switch-sound.mp3', volume);
};

export const playSchoolBell = (volume: number = 50, repeat: number = 1): void => {
  const playOnce = () => playAudioFile('/sounds/school-bell.mp3', volume);

  playOnce();

  for (let i = 1; i < repeat; i++) {
    setTimeout(playOnce, i * 800);
  }
};

// Play bell alarm sound
export const playBellAlarm = (volume: number = 50): void => {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(523.25, ctx.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(261.63, ctx.currentTime + 0.5);

  gainNode.gain.setValueAtTime(volume / 100, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.5);
};

// Play digital alarm sound
export const playDigitalAlarm = (volume: number = 50): void => {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = 'square';
  oscillator.frequency.setValueAtTime(880, ctx.currentTime);
  oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
  oscillator.frequency.setValueAtTime(0, ctx.currentTime + 0.11);
  oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.2);
  oscillator.frequency.setValueAtTime(0, ctx.currentTime + 0.21);

  gainNode.gain.setValueAtTime(volume / 100, ctx.currentTime);
  gainNode.gain.setValueAtTime(volume / 100, ctx.currentTime + 0.1);
  gainNode.gain.setValueAtTime(0, ctx.currentTime + 0.11);
  gainNode.gain.setValueAtTime(volume / 100, ctx.currentTime + 0.2);
  gainNode.gain.setValueAtTime(0, ctx.currentTime + 0.21);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.25);
};

// Play alarm with repeat count
export const playAlarm = (
  sound: 'bell' | 'digital' | 'none',
  volume: number,
  repeat: number
): void => {
  if (sound === 'none') return;

  // Debounce: max 1 alarm per 3 seconds
  const now = Date.now();
  if (now - lastAlarmTime < 3000) return;
  lastAlarmTime = now;

  if (sound === 'bell' || sound === 'digital') {
    playSchoolBell(volume, repeat);
  }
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
