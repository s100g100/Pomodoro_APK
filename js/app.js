import { TimerEngine } from './timer.js';
import { TodoManager } from './todo.js';
import { StatsManager } from './stats.js';
import { storage } from './storage.js';
import { getSettings, saveSetting, saveAllSettings } from './settings.js';
import { playAlarm, vibrate, unlockAudio } from './sound.js';
import { initNotifications, requestPermission, isPermissionGranted, showNotification } from './notification.js';
import { t, setLang, getLang, applyTranslations } from './i18n.js';
import { formatTime, on, showToast } from './utils.js';

// ── Modules ──
const timer = new TimerEngine();
const todos = new TodoManager();
const stats = new StatsManager();

// ── DOM Elements ──
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Views
const views = {
  timer: $('#view-timer'),
  todo: $('#view-todo'),
  stats: $('#view-stats'),
};

// Timer
const timerPhaseEl = $('#timer-phase');
const timerTimeEl = $('#timer-time');
const timerRingProgress = $('#timer-ring-progress');
const timerSessionCount = $('#timer-session-count');
const timerSessionTotal = $('#timer-session-total');
const btnStart = $('#btn-start');
const btnReset = $('#btn-reset');
const currentTaskEl = $('#timer-current-task');
const currentTaskTextEl = $('#timer-current-task-text');

// Todo
const todoForm = $('#todo-form');
const todoInput = $('#todo-input');
const todoListEl = $('#todo-list');
const todoCompletedCount = $('#todo-completed-count');
const todoTotalCount = $('#todo-total-count');

// Stats
const statsSessions = $('#stats-sessions');
const statsFocusTime = $('#stats-focus-time');
const statsCompletedTasks = $('#stats-completed-tasks');
const statsStreak = $('#stats-streak');
const statsChart = $('#stats-chart');

// Settings
const settingsModal = $('#settings-modal');
const btnSettings = $('#btn-settings');
const settingsClose = $('#settings-close');
const settingsBackdrop = $('#settings-backdrop');

// Bottom nav
const navTabs = $$('.bottom-nav__tab');

// Ring circumference
const CIRCUMFERENCE = 2 * Math.PI * 16; // ~100.53

// ── Initialization ──
function init() {
  const settings = getSettings();

  // Apply theme
  document.documentElement.setAttribute('data-theme', settings.theme);

  // Apply language
  if (settings.language !== getLang()) {
    setLang(settings.language);
  }
  applyTranslations();

  // Init notifications
  initNotifications();

  // Setup event listeners
  setupNavigation();
  setupTimer();
  setupTodo();
  setupSettings();

  // Initial renders
  updateTimerUI(timer.remaining, timer.total, timer.phase);
  updateTimerState(timer.state, timer.phase);
  renderTodos();
  updateStats();

  // Unlock audio on first interaction
  document.addEventListener('click', unlockAudio, { once: true });
  document.addEventListener('touchstart', unlockAudio, { once: true });
}

// ── Navigation ──
function setupNavigation() {
  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const viewName = tab.dataset.view;
      switchView(viewName);
    });
  });
}

function switchView(viewName) {
  // Update tabs
  navTabs.forEach(tab => {
    const isActive = tab.dataset.view === viewName;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive);
  });

  // Update views
  Object.entries(views).forEach(([name, el]) => {
    el.classList.toggle('active', name === viewName);
  });

  // Re-render stats chart when switching to stats view
  if (viewName === 'stats') {
    updateStats();
    setTimeout(() => stats.renderChart(statsChart), 50);
  }
}

// ── Timer ──
function setupTimer() {
  btnStart.addEventListener('click', () => {
    if (timer.state === 'idle') {
      timer.start();
    } else if (timer.state === 'running') {
      timer.pause();
    } else if (timer.state === 'paused') {
      timer.resume();
    }
  });

  btnReset.addEventListener('click', () => {
    timer.reset();
  });

  on('timer:tick', ({ remaining, total, phase }) => {
    updateTimerUI(remaining, total, phase);
  });

  on('timer:stateChange', ({ state, phase }) => {
    updateTimerState(state, phase);
  });

  on('timer:complete', ({ phase, sessionCount }) => {
    playAlarm();
    vibrate();

    if (phase === 'focus') {
      const settings = getSettings();
      stats.recordSession(settings.focusDuration);
      stats.updateCompletedTasks(todos.getCompletedToday());
      showNotification(t('focusComplete'), `${t('session')}: ${sessionCount}`);
    } else {
      showNotification(t('breakComplete'), t('focus'));
    }

    updateStats();
  });
}

function updateTimerUI(remaining, total, phase) {
  timerTimeEl.textContent = formatTime(remaining);

  // Update ring progress
  const progress = total > 0 ? remaining / total : 1;
  const offset = CIRCUMFERENCE * (1 - progress);
  timerRingProgress.style.strokeDashoffset = offset;

  // Update phase color
  const colorMap = {
    focus: 'var(--color-focus)',
    shortBreak: 'var(--color-short)',
    longBreak: 'var(--color-long)',
  };
  document.documentElement.style.setProperty('--ring-color', colorMap[phase] || colorMap.focus);

  // Update session count
  timerSessionCount.textContent = timer.sessionCount;
  timerSessionTotal.textContent = timer.sessionsBeforeLongBreak;

  // Update page title
  if (timer.state === 'running' || timer.state === 'paused') {
    document.title = `${formatTime(remaining)} - ${t(phase)}`;
  } else {
    document.title = t('appName');
  }
}

function updateTimerState(state, phase) {
  // Update phase label
  timerPhaseEl.textContent = t(phase);
  timerPhaseEl.setAttribute('data-i18n', phase);

  // Update button text
  if (state === 'running') {
    btnStart.textContent = t('pause');
    btnStart.setAttribute('data-i18n', 'pause');
  } else if (state === 'paused') {
    btnStart.textContent = t('resume');
    btnStart.setAttribute('data-i18n', 'resume');
  } else {
    btnStart.textContent = t('start');
    btnStart.setAttribute('data-i18n', 'start');
  }

  // Update current task
  const task = todos.getFirstUncompleted();
  if (task) {
    currentTaskEl.style.display = '';
    currentTaskTextEl.textContent = task.text;
  } else {
    currentTaskEl.style.display = 'none';
  }
}

// ── Todos ──
function setupTodo() {
  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = todoInput.value;
    if (todos.add(text)) {
      todoInput.value = '';
    }
  });

  on('todo:change', () => {
    renderTodos();
    updateTimerState(timer.state, timer.phase);
    stats.updateCompletedTasks(todos.getCompletedToday());
    updateStats();
  });
}

function renderTodos() {
  const allTodos = todos.getAll();

  if (allTodos.length === 0) {
    todoListEl.innerHTML = `<p class="todo__empty" data-i18n="noTodos">${t('noTodos')}</p>`;
  } else {
    todoListEl.innerHTML = allTodos.map(todo => `
      <div class="todo__item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
        <input type="checkbox" class="todo__checkbox" ${todo.completed ? 'checked' : ''} aria-label="${todo.text}">
        <span class="todo__text">${escapeHtml(todo.text)}</span>
        <button class="todo__delete" aria-label="삭제">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    `).join('');

    // Bind events
    todoListEl.querySelectorAll('.todo__checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        const id = cb.closest('.todo__item').dataset.id;
        todos.toggle(id);
      });
    });

    todoListEl.querySelectorAll('.todo__delete').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.todo__item');
        item.classList.add('removing');
        setTimeout(() => todos.remove(item.dataset.id), 200);
      });
    });
  }

  todoCompletedCount.textContent = todos.getCompletedCount();
  todoTotalCount.textContent = todos.getTotalCount();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Stats ──
function updateStats() {
  const today = stats.getTodayStats();
  statsSessions.textContent = today.sessions;
  statsFocusTime.innerHTML = `${today.focusMinutes}<small>${t('minutes')}</small>`;
  statsCompletedTasks.textContent = today.completedTasks;
  statsStreak.innerHTML = `${stats.calculateStreak()}<small>${t('days')}</small>`;

  // Re-render chart if stats view is active
  if (views.stats.classList.contains('active')) {
    stats.renderChart(statsChart);
  }
}

// ── Settings ──
function setupSettings() {
  const settings = getSettings();

  // Open/close modal
  btnSettings.addEventListener('click', openSettings);
  settingsClose.addEventListener('click', closeSettings);
  settingsBackdrop.addEventListener('click', closeSettings);

  // Timer durations
  $('#setting-focus').value = settings.focusDuration;
  $('#setting-short-break').value = settings.shortBreakDuration;
  $('#setting-long-break').value = settings.longBreakDuration;
  $('#setting-sessions').value = settings.sessionsBeforeLongBreak;

  const durationInputs = [
    { el: '#setting-focus', key: 'focusDuration' },
    { el: '#setting-short-break', key: 'shortBreakDuration' },
    { el: '#setting-long-break', key: 'longBreakDuration' },
    { el: '#setting-sessions', key: 'sessionsBeforeLongBreak' },
  ];

  durationInputs.forEach(({ el, key }) => {
    $(el).addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      if (val > 0) {
        saveSetting(key, val);
        timer.updateSettings();
      }
    });
  });

  // Sound toggle
  $('#setting-sound').checked = settings.soundEnabled !== false;
  $('#setting-sound').addEventListener('change', (e) => {
    saveSetting('soundEnabled', e.target.checked);
  });

  // Vibration toggle
  $('#setting-vibration').checked = settings.vibrationEnabled !== false;
  $('#setting-vibration').addEventListener('change', (e) => {
    saveSetting('vibrationEnabled', e.target.checked);
  });

  // Browser notification
  updateNotificationButton();
  $('#setting-notification').addEventListener('click', async () => {
    const granted = await requestPermission();
    if (granted) {
      saveSetting('notificationsEnabled', true);
    }
    updateNotificationButton();
  });

  // Theme toggle
  const themeButtons = { dark: $('#theme-dark'), light: $('#theme-light') };
  themeButtons[settings.theme]?.classList.add('active');

  Object.entries(themeButtons).forEach(([theme, btn]) => {
    btn.addEventListener('click', () => {
      Object.values(themeButtons).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.documentElement.setAttribute('data-theme', theme);
      saveSetting('theme', theme);
      // Update theme-color meta
      const themeColor = theme === 'dark' ? '#0d1117' : '#ffffff';
      document.querySelector('meta[name="theme-color"]').content = themeColor;
    });
  });

  // Language toggle
  const langButtons = { ko: $('#lang-ko'), en: $('#lang-en') };
  langButtons[settings.language]?.classList.add('active');

  Object.entries(langButtons).forEach(([lang, btn]) => {
    btn.addEventListener('click', () => {
      Object.values(langButtons).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setLang(lang);
      saveSetting('language', lang);
      // Re-render dynamic content
      updateTimerState(timer.state, timer.phase);
      renderTodos();
      updateStats();
    });
  });

  // Export
  $('#btn-export').addEventListener('click', () => {
    const data = storage.exportAll();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pomodoro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('exportSuccess'));
  });

  // Import
  const importFile = $('#import-file');
  $('#btn-import').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        storage.importAll(ev.target.result);
        // Reload all modules
        timer.updateSettings();
        timer.reset();
        todos.reload();
        renderTodos();
        updateStats();
        applyTranslations();

        // Re-apply settings UI
        const s = getSettings();
        document.documentElement.setAttribute('data-theme', s.theme);
        showToast(t('importSuccess'));
      } catch {
        showToast(t('importError'));
      }
    };
    reader.readAsText(file);
    importFile.value = '';
  });

  // Reset data
  $('#btn-reset-data').addEventListener('click', () => {
    if (confirm(t('resetConfirm'))) {
      storage.clearAll();
      timer.reset();
      todos.reload();
      renderTodos();
      updateStats();
      showToast(t('resetSuccess'));
    }
  });
}

function openSettings() {
  settingsModal.classList.add('active');
  settingsModal.setAttribute('aria-hidden', 'false');
}

function closeSettings() {
  settingsModal.classList.remove('active');
  settingsModal.setAttribute('aria-hidden', 'true');
}

function updateNotificationButton() {
  const btn = $('#setting-notification');
  if (isPermissionGranted()) {
    btn.textContent = t('allowed');
    btn.disabled = true;
  } else {
    btn.textContent = t('allow');
    btn.disabled = false;
  }
}

// ── Service Worker Registration ──
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // SW registration failed (likely not HTTPS)
    });
  });
}

// ── Start ──
document.addEventListener('DOMContentLoaded', init);
