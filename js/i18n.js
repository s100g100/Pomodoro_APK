import { storage } from './storage.js';
import { emit } from './utils.js';

const STRINGS = {
  ko: {
    appName: '포모도로 타이머',
    focus: '집중 시간',
    shortBreak: '짧은 휴식',
    longBreak: '긴 휴식',
    start: '시작',
    pause: '일시정지',
    resume: '계속',
    reset: '초기화',
    skip: '건너뛰기',
    session: '세션',
    currentTask: '현재 작업:',
    addTodo: '새 할일 추가...',
    add: '추가',
    completed: '완료',
    noTodos: '할 일이 없습니다',
    todayStats: '오늘의 통계',
    sessions: '세션',
    focusTime: '집중 시간',
    completedTasks: '완료 작업',
    streak: '연속',
    weeklyChart: '주간 차트',
    minutes: '분',
    days: '일',
    timer: '타이머',
    todos: '할 일',
    stats: '통계',
    settings: '설정',
    timerSettings: '타이머 설정',
    focusDuration: '집중 시간',
    shortBreakDuration: '짧은 휴식',
    longBreakDuration: '긴 휴식',
    sessionsCount: '세션 수',
    sessionsUnit: '회',
    notificationSettings: '알림 설정',
    soundEnabled: '알림음',
    vibrationEnabled: '진동',
    browserNotification: '브라우저 알림',
    allow: '허용',
    allowed: '허용됨',
    appearance: '외관',
    theme: '테마',
    dark: '다크',
    light: '라이트',
    language: '언어',
    data: '데이터',
    exportData: '데이터 내보내기',
    importData: '데이터 가져오기',
    resetData: '데이터 초기화',
    resetConfirm: '모든 데이터를 삭제하시겠습니까?',
    exportSuccess: '데이터를 내보냈습니다',
    importSuccess: '데이터를 가져왔습니다',
    importError: '올바른 JSON 파일이 아닙니다',
    resetSuccess: '데이터가 초기화되었습니다',
    focusComplete: '집중 시간 완료!',
    breakComplete: '휴식 끝! 다시 집중하세요.',
    mon: '월', tue: '화', wed: '수', thu: '목',
    fri: '금', sat: '토', sun: '일',
  },
  en: {
    appName: 'Pomodoro Timer',
    focus: 'Focus Time',
    shortBreak: 'Short Break',
    longBreak: 'Long Break',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    skip: 'Skip',
    session: 'Session',
    currentTask: 'Current task:',
    addTodo: 'Add a new task...',
    add: 'Add',
    completed: 'Done',
    noTodos: 'No tasks yet',
    todayStats: "Today's Stats",
    sessions: 'Sessions',
    focusTime: 'Focus Time',
    completedTasks: 'Tasks Done',
    streak: 'Streak',
    weeklyChart: 'Weekly Chart',
    minutes: 'min',
    days: 'd',
    timer: 'Timer',
    todos: 'Todos',
    stats: 'Stats',
    settings: 'Settings',
    timerSettings: 'Timer Settings',
    focusDuration: 'Focus Duration',
    shortBreakDuration: 'Short Break',
    longBreakDuration: 'Long Break',
    sessionsCount: 'Sessions',
    sessionsUnit: '',
    notificationSettings: 'Notifications',
    soundEnabled: 'Sound',
    vibrationEnabled: 'Vibration',
    browserNotification: 'Browser Notification',
    allow: 'Allow',
    allowed: 'Allowed',
    appearance: 'Appearance',
    theme: 'Theme',
    dark: 'Dark',
    light: 'Light',
    language: 'Language',
    data: 'Data',
    exportData: 'Export Data',
    importData: 'Import Data',
    resetData: 'Reset Data',
    resetConfirm: 'Delete all data?',
    exportSuccess: 'Data exported',
    importSuccess: 'Data imported',
    importError: 'Invalid JSON file',
    resetSuccess: 'Data has been reset',
    focusComplete: 'Focus session complete!',
    breakComplete: 'Break is over! Time to focus.',
    mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu',
    fri: 'Fri', sat: 'Sat', sun: 'Sun',
  }
};

let currentLang = storage.get('settings', {}).language || 'ko';

export function t(key) {
  return STRINGS[currentLang]?.[key] || STRINGS.ko[key] || key;
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if (!STRINGS[lang]) return;
  currentLang = lang;
  applyTranslations();
  emit('i18n:langChange', { lang });
}

export function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });
}

export function getDayNames() {
  return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(k => t(k));
}
