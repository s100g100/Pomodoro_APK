import { storage } from './storage.js';
import { generateId, emit, todayKey } from './utils.js';

const STORAGE_KEY = 'todos';

export class TodoManager {
  constructor() {
    this.todos = storage.get(STORAGE_KEY, []);
  }

  add(text) {
    text = text.trim();
    if (!text) return null;

    const todo = {
      id: generateId(),
      text,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    this.todos.unshift(todo);
    this._save();
    emit('todo:change', { todos: this.todos, action: 'add', todo });
    return todo;
  }

  toggle(id) {
    const todo = this.todos.find(t => t.id === id);
    if (!todo) return;

    todo.completed = !todo.completed;
    todo.completedAt = todo.completed ? new Date().toISOString() : null;

    // Move completed to end, uncompleted to start
    this.todos.sort((a, b) => {
      if (a.completed === b.completed) return 0;
      return a.completed ? 1 : -1;
    });

    this._save();
    emit('todo:change', { todos: this.todos, action: 'toggle', todo });
  }

  remove(id) {
    this.todos = this.todos.filter(t => t.id !== id);
    this._save();
    emit('todo:change', { todos: this.todos, action: 'remove' });
  }

  getAll() {
    return this.todos;
  }

  getCompletedCount() {
    return this.todos.filter(t => t.completed).length;
  }

  getTotalCount() {
    return this.todos.length;
  }

  /**
   * Get count of tasks completed today
   */
  getCompletedToday() {
    const today = todayKey();
    return this.todos.filter(t =>
      t.completed && t.completedAt && t.completedAt.startsWith(today)
    ).length;
  }

  /**
   * Get first uncompleted todo (for "current task" display)
   */
  getFirstUncompleted() {
    return this.todos.find(t => !t.completed) || null;
  }

  reload() {
    this.todos = storage.get(STORAGE_KEY, []);
    emit('todo:change', { todos: this.todos, action: 'reload' });
  }

  _save() {
    storage.set(STORAGE_KEY, this.todos);
  }
}
