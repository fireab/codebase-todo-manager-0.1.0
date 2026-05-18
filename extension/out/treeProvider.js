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
exports.TodoTreeProvider = exports.GroupTreeItem = exports.TaskTreeItem = void 0;
const vscode = __importStar(require("vscode"));
const storage_1 = require("./storage");
const STATUS_ICONS = {
    'todo': '⬜',
    'in-progress': '🔄',
    'done': '✅'
};
const PRIORITY_ICONS = {
    high: '🔴',
    medium: '🟡',
    low: '🟢'
};
class TaskTreeItem extends vscode.TreeItem {
    constructor(task, isGroup = false, label) {
        super(isGroup ? (label ?? '') : task.title, isGroup
            ? vscode.TreeItemCollapsibleState.Expanded
            : vscode.TreeItemCollapsibleState.None);
        this.task = task;
        this.isGroup = isGroup;
        if (!isGroup) {
            const priorityIcon = PRIORITY_ICONS[task.priority] ?? '';
            const statusIcon = STATUS_ICONS[task.status] ?? '';
            const due = task.dueDate ? `  📅 ${task.dueDate}` : '';
            this.description = `${priorityIcon} ${task.priority}${due}`;
            this.tooltip = task.description ?? task.title;
            this.contextValue = 'task';
            this.iconPath = new vscode.ThemeIcon(task.status === 'done' ? 'pass-filled' :
                task.status === 'in-progress' ? 'loading~spin' : 'circle-outline');
            this.command = {
                command: 'codebaseTodo.openTask',
                title: 'Open Task',
                arguments: [task.id]
            };
        }
    }
}
exports.TaskTreeItem = TaskTreeItem;
class GroupTreeItem extends vscode.TreeItem {
    constructor(label, status, count) {
        super(`${STATUS_ICONS[status]} ${label} (${count})`, vscode.TreeItemCollapsibleState.Expanded);
        this.status = status;
        this.contextValue = 'group';
    }
}
exports.GroupTreeItem = GroupTreeItem;
class TodoTreeProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.repoKey = null;
    }
    setRepoKey(key) {
        this.repoKey = key;
        this.refresh();
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!this.repoKey) {
            const item = new vscode.TreeItem('No Git repo detected');
            item.description = 'Open a Git workspace to see tasks';
            return [item];
        }
        const tasks = (0, storage_1.getTasksForRepo)(this.repoKey);
        if (!element) {
            // Root: return group headers
            const groups = [
                { status: 'todo', label: 'TODO' },
                { status: 'in-progress', label: 'IN PROGRESS' },
                { status: 'done', label: 'DONE' }
            ];
            return groups
                .map(g => {
                const count = tasks.filter(t => t.status === g.status).length;
                return { ...g, count };
            })
                .filter(g => g.count > 0 || g.status !== 'done') // always show todo + in-progress
                .map(g => new GroupTreeItem(g.label, g.status, g.count));
        }
        if (element instanceof GroupTreeItem) {
            const filtered = tasks
                .filter(t => t.status === element.status)
                .sort((a, b) => {
                const pOrder = { high: 0, medium: 1, low: 2 };
                return (pOrder[a.priority] ?? 1) - (pOrder[b.priority] ?? 1);
            });
            if (filtered.length === 0) {
                const empty = new vscode.TreeItem('No tasks here');
                empty.description = 'Add one with Todo: Add Task';
                return [empty];
            }
            return filtered.map(t => new TaskTreeItem(t));
        }
        return [];
    }
}
exports.TodoTreeProvider = TodoTreeProvider;
