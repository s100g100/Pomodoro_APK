import { storage } from './storage.js';
import { todayKey, formatDateKey } from './utils.js';
import { getDayNames, t } from './i18n.js';

export class StatsManager {
  recordSession(durationMinutes) {
    const key = `stats:${todayKey()}`;
    const stats = storage.get(key, this._emptyStats(todayKey()));

    stats.sessions++;
    stats.focusMinutes += durationMinutes;
    stats.sessionLog.push({
      startedAt: new Date().toISOString(),
      duration: durationMinutes,
    });

    storage.set(key, stats);
  }

  updateCompletedTasks(count) {
    const key = `stats:${todayKey()}`;
    const stats = storage.get(key, this._emptyStats(todayKey()));
    stats.completedTasks = count;
    storage.set(key, stats);
  }

  getTodayStats() {
    const key = `stats:${todayKey()}`;
    return storage.get(key, this._emptyStats(todayKey()));
  }

  getWeeklyData() {
    const result = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = `stats:${formatDateKey(date)}`;
      const stats = storage.get(key, this._emptyStats(formatDateKey(date)));
      result.push(stats);
    }

    return result;
  }

  calculateStreak() {
    let streak = 0;
    const today = new Date();

    for (let i = 0; i < 365; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = `stats:${formatDateKey(date)}`;
      const stats = storage.get(key, null);

      if (stats && stats.sessions > 0) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return streak;
  }

  renderChart(canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Clear
    ctx.clearRect(0, 0, width, height);

    const data = this.getWeeklyData();
    const maxSessions = Math.max(...data.map(d => d.sessions), 1);
    const dayNames = getDayNames();

    const padding = { top: 10, right: 10, bottom: 30, left: 10 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const barWidth = chartWidth / 7 * 0.5;
    const gap = chartWidth / 7;

    // Style
    const textColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--text-secondary').trim();
    const barColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-focus').trim();
    const barBgColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--bg-tertiary').trim();

    data.forEach((day, i) => {
      const x = padding.left + i * gap + (gap - barWidth) / 2;
      const barMaxHeight = chartHeight;
      const barH = Math.max(2, (day.sessions / maxSessions) * barMaxHeight);
      const y = padding.top + chartHeight - barH;

      // Background bar
      ctx.fillStyle = barBgColor;
      ctx.beginPath();
      ctx.roundRect(x, padding.top, barWidth, chartHeight, 4);
      ctx.fill();

      // Value bar
      ctx.fillStyle = barColor;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barH, 4);
      ctx.fill();

      // Session count on top
      if (day.sessions > 0) {
        ctx.fillStyle = textColor;
        ctx.font = '11px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(day.sessions, x + barWidth / 2, y - 4);
      }

      // Day name
      ctx.fillStyle = textColor;
      ctx.font = '11px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(dayNames[i], x + barWidth / 2, height - 8);
    });
  }

  _emptyStats(date) {
    return {
      date,
      sessions: 0,
      focusMinutes: 0,
      completedTasks: 0,
      sessionLog: [],
    };
  }
}
