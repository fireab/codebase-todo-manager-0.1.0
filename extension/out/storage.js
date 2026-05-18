"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllTasks = getAllTasks;
exports.getTasksForRepo = getTasksForRepo;
exports.saveTask = saveTask;
exports.deleteTask = deleteTask;
exports.getTask = getTask;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const STORE_DIR = path.join(os.homedir(), '.vscode-codebase-todos');
const STORE_FILE = path.join(STORE_DIR, 'todos.json');
const STORE_VERSION = 1;
function ensureStore() {
    if (!fs.existsSync(STORE_DIR)) {
        fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
        const empty = { version: STORE_VERSION, tasks: [] };
        fs.writeFileSync(STORE_FILE, JSON.stringify(empty, null, 2), 'utf8');
        return empty;
    }
    try {
        const raw = fs.readFileSync(STORE_FILE, 'utf8');
        return JSON.parse(raw);
    }
    catch {
        const empty = { version: STORE_VERSION, tasks: [] };
        return empty;
    }
}
function saveStore(store) {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}
function getAllTasks() {
    return ensureStore().tasks;
}
function getTasksForRepo(repoKey) {
    return ensureStore().tasks.filter(t => t.repoKey === repoKey);
}
function saveTask(task) {
    const store = ensureStore();
    const idx = store.tasks.findIndex(t => t.id === task.id);
    if (idx >= 0) {
        store.tasks[idx] = task;
    }
    else {
        store.tasks.push(task);
    }
    saveStore(store);
}
function deleteTask(taskId) {
    const store = ensureStore();
    store.tasks = store.tasks.filter(t => t.id !== taskId);
    saveStore(store);
}
function getTask(taskId) {
    return ensureStore().tasks.find(t => t.id === taskId);
}
