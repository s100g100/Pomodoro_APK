const PREFIX = 'pomodoro:';

export class StorageManager {
  get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  set(key, value) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  }

  remove(key) {
    localStorage.removeItem(PREFIX + key);
  }

  /**
   * Get all keys matching a prefix
   */
  keys(prefix = '') {
    const result = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PREFIX + prefix)) {
        result.push(k.slice(PREFIX.length));
      }
    }
    return result;
  }

  /**
   * Export all pomodoro data as JSON string
   */
  exportAll() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PREFIX)) {
        data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k));
      }
    }
    return JSON.stringify(data, null, 2);
  }

  /**
   * Import data from JSON string, replaces existing data
   */
  importAll(jsonString) {
    const data = JSON.parse(jsonString);
    // Clear existing pomodoro data
    this.clearAll();
    // Import new data
    for (const [key, value] of Object.entries(data)) {
      this.set(key, value);
    }
  }

  /**
   * Clear all pomodoro data
   */
  clearAll() {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
}

export const storage = new StorageManager();
