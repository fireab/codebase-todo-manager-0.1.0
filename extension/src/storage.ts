import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Task, TodoStore } from './types';

const STORE_DIR = path.join(os.homedir(), '.vscode-codebase-todos');
const STORE_FILE = path.join(STORE_DIR, 'todos.json');
const STORE_VERSION = 1;

function ensureStore(): TodoStore {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const empty: TodoStore = { version: STORE_VERSION, tasks: [] };
    fs.writeFileSync(STORE_FILE, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    return JSON.parse(raw) as TodoStore;
  } catch {
    const empty: TodoStore = { version: STORE_VERSION, tasks: [] };
    return empty;
  }
}

function saveStore(store: TodoStore): void {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

export function getAllTasks(): Task[] {
  return ensureStore().tasks;
}

export function getTasksForRepo(repoKey: string): Task[] {
  return ensureStore().tasks.filter(t => t.repoKey === repoKey);
}

export function saveTask(task: Task): void {
  const store = ensureStore();
  const idx = store.tasks.findIndex(t => t.id === task.id);
  if (idx >= 0) {
    store.tasks[idx] = task;
  } else {
    store.tasks.push(task);
  }
  saveStore(store);
}

export function deleteTask(taskId: string): void {
  const store = ensureStore();
  store.tasks = store.tasks.filter(t => t.id !== taskId);
  saveStore(store);
}

export function getTask(taskId: string): Task | undefined {
  return ensureStore().tasks.find(t => t.id === taskId);
}
