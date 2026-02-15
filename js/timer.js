import { storage } from './storage.js';
import { emit } from './utils.js';

const PHASES = {
  focus: 'focus',
  shortBreak: 'shortBreak',
  longBreak: 'longBreak',
};

export class TimerEngine {
  constructor() {
    this.state = 'idle'; // 'idle' | 'running' | 'paused'
    this.phase = PHASES.focus;
    this.remaining = 0;
    this.total = 0;
    this.sessionCount = 0;
    this._intervalId = null;
    this._lastTickAt = null;

    this._loadSettings();
    this._tryRecover();
  }

  _loadSettings() {
    const s = storage.get('settings', {});
    this.durations = {
      focus: (s.focusDuration || 25) * 60,
      shortBreak: (s.shortBreakDuration || 5) * 60,
      longBreak: (s.longBreakDuration || 15) * 60,
    };
    this.sessionsBeforeLongBreak = s.sessionsBeforeLongBreak || 4;
  }

  _tryRecover() {
    const session = storage.get('session');
    if (!session || session.state === 'idle') {
      this.remaining = this.durations.focus;
      this.total = this.durations.focus;
      return;
    }

    this.phase = session.phase;
    this.total = session.total;
    this.sessionCount = session.sessionCount;
    this.state = session.state;

    if (session.state === 'running' && session.lastTickAt) {
      // Calculate elapsed time since last tick
      const elapsed = Math.floor((Date.now() - new Date(session.lastTickAt).getTime()) / 1000);
      this.remaining = Math.max(0, session.remaining - elapsed);
      if (this.remaining <= 0) {
        this._complete();
        return;
      }
      this._startInterval();
    } else {
      this.remaining = session.remaining;
    }

    emit('timer:stateChange', { state: this.state, phase: this.phase });
    emit('timer:tick', { remaining: this.remaining, total: this.total, phase: this.phase });
  }

  _saveSession() {
    storage.set('session', {
      phase: this.phase,
      remaining: this.remaining,
      total: this.total,
      sessionCount: this.sessionCount,
      state: this.state,
      lastTickAt: new Date().toISOString(),
    });
  }

  start() {
    if (this.state === 'running') return;

    if (this.state === 'idle') {
      this.remaining = this.durations[this.phase];
      this.total = this.durations[this.phase];
    }

    this.state = 'running';
    this._lastTickAt = Date.now();
    this._startInterval();
    this._saveSession();
    emit('timer:stateChange', { state: this.state, phase: this.phase });
  }

  pause() {
    if (this.state !== 'running') return;
    this.state = 'paused';
    this._stopInterval();
    this._saveSession();
    emit('timer:stateChange', { state: this.state, phase: this.phase });
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'running';
    this._lastTickAt = Date.now();
    this._startInterval();
    this._saveSession();
    emit('timer:stateChange', { state: this.state, phase: this.phase });
  }

  reset() {
    this._stopInterval();
    this.state = 'idle';
    this.phase = PHASES.focus;
    this.sessionCount = 0;
    this.remaining = this.durations.focus;
    this.total = this.durations.focus;
    storage.remove('session');
    emit('timer:stateChange', { state: this.state, phase: this.phase });
    emit('timer:tick', { remaining: this.remaining, total: this.total, phase: this.phase });
  }

  skip() {
    this._stopInterval();
    if (this.phase === PHASES.focus) {
      this.sessionCount++;
    }
    this._moveToNextPhase();
  }

  updateSettings() {
    this._loadSettings();
    if (this.state === 'idle') {
      this.remaining = this.durations[this.phase];
      this.total = this.durations[this.phase];
      emit('timer:tick', { remaining: this.remaining, total: this.total, phase: this.phase });
    }
  }

  _startInterval() {
    this._stopInterval();
    this._intervalId = setInterval(() => this._tick(), 1000);
  }

  _stopInterval() {
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
  }

  _tick() {
    // Drift correction: use actual elapsed time
    const now = Date.now();
    if (this._lastTickAt) {
      const elapsed = Math.round((now - this._lastTickAt) / 1000);
      this.remaining = Math.max(0, this.remaining - elapsed);
    } else {
      this.remaining = Math.max(0, this.remaining - 1);
    }
    this._lastTickAt = now;

    emit('timer:tick', { remaining: this.remaining, total: this.total, phase: this.phase });
    this._saveSession();

    if (this.remaining <= 0) {
      this._complete();
    }
  }

  _complete() {
    this._stopInterval();
    this.state = 'idle';

    if (this.phase === PHASES.focus) {
      this.sessionCount++;
      emit('timer:complete', { phase: this.phase, sessionCount: this.sessionCount });
    } else {
      emit('timer:complete', { phase: this.phase, sessionCount: this.sessionCount });
    }

    this._moveToNextPhase();
  }

  _moveToNextPhase() {
    if (this.phase === PHASES.focus) {
      // After focus: short break or long break?
      if (this.sessionCount >= this.sessionsBeforeLongBreak) {
        this.phase = PHASES.longBreak;
        this.sessionCount = 0;
      } else {
        this.phase = PHASES.shortBreak;
      }
    } else {
      // After any break: go to focus
      this.phase = PHASES.focus;
    }

    this.remaining = this.durations[this.phase];
    this.total = this.durations[this.phase];
    this.state = 'idle';
    this._saveSession();

    emit('timer:stateChange', { state: this.state, phase: this.phase });
    emit('timer:tick', { remaining: this.remaining, total: this.total, phase: this.phase });
  }
}
