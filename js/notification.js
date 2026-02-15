import { storage } from './storage.js';

let permissionGranted = false;

export function initNotifications() {
  if ('Notification' in window) {
    permissionGranted = Notification.permission === 'granted';
  }
}

export async function requestPermission() {
  if (!('Notification' in window)) return false;

  const result = await Notification.requestPermission();
  permissionGranted = result === 'granted';
  return permissionGranted;
}

export function isPermissionGranted() {
  return permissionGranted;
}

export function showNotification(title, body) {
  const settings = storage.get('settings', {});
  if (settings.notificationsEnabled === false) return;
  if (!permissionGranted) return;

  try {
    new Notification(title, {
      body,
      icon: './assets/icons/icon-192.png',
      badge: './assets/icons/icon-192.png',
      vibrate: [200, 100, 200],
      tag: 'pomodoro-timer',
      renotify: true,
    });
  } catch {
    // Notification not supported in this context
  }
}
