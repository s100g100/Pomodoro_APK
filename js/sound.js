import { storage } from './storage.js';

let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

/**
 * Play a beep sound using Web Audio API
 * Pattern: two short beeps with a pause
 */
export function playAlarm() {
  const settings = storage.get('settings', {});
  if (settings.soundEnabled === false) return;

  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    const playBeep = (startTime, frequency, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.value = frequency;

      // Fade in/out to avoid clicks
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.3, startTime + 0.02);
      gain.gain.setValueAtTime(0.3, startTime + duration - 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + duration);

      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = ctx.currentTime;
    // Three ascending beeps
    playBeep(now, 880, 0.15);
    playBeep(now + 0.2, 1047, 0.15);
    playBeep(now + 0.4, 1319, 0.3);
  } catch {
    // Audio not available
  }
}

/**
 * Trigger device vibration
 */
export function vibrate() {
  const settings = storage.get('settings', {});
  if (settings.vibrationEnabled === false) return;

  if ('vibrate' in navigator) {
    navigator.vibrate([200, 100, 200, 100, 200]);
  }
}

/**
 * Ensure AudioContext is unlocked (call on first user interaction)
 */
export function unlockAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  } catch {
    // ignore
  }
}
