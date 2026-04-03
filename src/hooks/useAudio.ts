import { useEffect, useRef, useCallback } from 'react';
import { useSettingsStore, useTimerStore } from '@/stores';
import {
  initAudioContext,
  startFocusSound,
  stopAllFocusSounds,
  updateFocusSoundVolume,
  playTickSound,
} from '@/utils/audio';

export const useAudio = () => {
  const { status, mode } = useTimerStore();
  const { focusSound, focusVolume, tickingSound, tickingVolume } = useSettingsStore();

  const cleanupRef = useRef<(() => void) | null>(null);
  const lastTickRef = useRef<number>(0);

  // Initialize audio context on first user interaction
  const initAudio = useCallback(() => {
    initAudioContext();
  }, []);

  // Handle focus sound (brown/white/pink noise)
  useEffect(() => {
    if (status === 'running' && focusSound !== 'none' && mode === 'pomodoro') {
      cleanupRef.current = startFocusSound(focusSound, focusVolume);
    } else {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
      stopAllFocusSounds();
    }

    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
      stopAllFocusSounds();
    };
  }, [status, focusSound, focusVolume, mode]);

  // Update volume without restarting
  useEffect(() => {
    if (status === 'running' && focusSound !== 'none') {
      updateFocusSoundVolume(focusVolume);
    }
  }, [focusVolume, status, focusSound]);

  // Handle ticking sound
  useEffect(() => {
    if (!tickingSound || status !== 'running') return;

    const tickInterval = setInterval(() => {
      const now = Date.now();
      // Play tick every second
      if (now - lastTickRef.current >= 1000) {
        playTickSound(tickingVolume);
        lastTickRef.current = now;
      }
    }, 100);

    return () => {
      clearInterval(tickInterval);
    };
  }, [tickingSound, tickingVolume, status]);

  return { initAudio };
};
