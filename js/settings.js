import { storage } from './storage.js';
import { emit } from './utils.js';

const DEFAULTS = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsBeforeLongBreak: 4,
  soundEnabled: true,
  vibrationEnabled: true,
  notificationsEnabled: false,
  theme: 'dark',
  language: 'ko',
};

export function getSettings() {
  return { ...DEFAULTS, ...storage.get('settings', {}) };
}

export function saveSetting(key, value) {
  const settings = getSettings();
  settings[key] = value;
  storage.set('settings', settings);
  emit('settings:change', { key, value, settings });
}

export function saveAllSettings(partial) {
  const settings = { ...getSettings(), ...partial };
  storage.set('settings', settings);
  emit('settings:change', { settings });
}

export function resetSettings() {
  storage.set('settings', { ...DEFAULTS });
  emit('settings:change', { settings: DEFAULTS });
}
