/**
 * Format seconds to MM:SS string
 */
export function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Get today's date key in YYYY-MM-DD format
 */
export function todayKey() {
  return formatDateKey(new Date());
}

/**
 * Format a Date to YYYY-MM-DD
 */
export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Get day of week index (0=Mon, 6=Sun)
 */
export function getDayOfWeek(date) {
  return (date.getDay() + 6) % 7;
}

/**
 * Generate a unique ID
 */
export function generateId() {
  return `t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Dispatch a custom event on document
 */
export function emit(eventName, detail = {}) {
  document.dispatchEvent(new CustomEvent(eventName, { detail }));
}

/**
 * Listen for a custom event on document
 */
export function on(eventName, handler) {
  document.addEventListener(eventName, (e) => handler(e.detail));
}

/**
 * Show a toast message
 */
export function showToast(message, duration = 2000) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove('show'), duration);
}
