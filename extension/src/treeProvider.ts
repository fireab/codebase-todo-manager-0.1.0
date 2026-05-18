import * as vscode from 'vscode';
import { Task, TaskStatus } from './types';
import { getTasksForRepo } from './storage';

const STATUS_ICONS: Record<TaskStatus, string> = {
  'todo': '⬜',
  'in-progress': '🔄',
  'done': '✅'
};

const PRIORITY_ICONS: Record<string, string> = {
  high: '🔴',
  medium: '🟡',
  low: '🟢'
};

export class TaskTreeItem extends vscode.TreeItem {
  constructor(
    public readonly task: Task,
    public readonly isGroup: boolean = false,
    label?: string
  ) {
    super(
      isGroup ? (label ?? '') : task.title,
      isGroup
        ? vscode.TreeItemCollapsibleState.Expanded
        : vscode.TreeItemCollapsibleState.None
    );

    if (!isGroup) {
      const priorityIcon = PRIORITY_ICONS[task.priority] ?? '';
      const statusIcon = STATUS_ICONS[task.status] ?? '';
      const due = task.dueDate ? `  📅 ${task.dueDate}` : '';
      this.description = `${priorityIcon} ${task.priority}${due}`;
      this.tooltip = task.description ?? task.title;
      this.contextValue = 'task';
      this.iconPath = new vscode.ThemeIcon(
        task.status === 'done' ? 'pass-filled' :
        task.status === 'in-progress' ? 'loading~spin' : 'circle-outline'
      );
      this.command = {
        command: 'codebaseTodo.openTask',
        title: 'Open Task',
        arguments: [task.id]
      };
    }
  }
}

export class GroupTreeItem extends vscode.TreeItem {
  constructor(label: string, public readonly status: TaskStatus, count: number) {
    super(`${STATUS_ICONS[status]} ${label} (${count})`, vscode.TreeItemCollapsibleState.Expanded);
    this.contextValue = 'group';
  }
}

export class TodoTreeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<vscode.TreeItem | undefined | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private repoKey: string | null = null;

  setRepoKey(key: string | null) {
    this.repoKey = key;
    this.refresh();
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: vscode.TreeItem): vscode.TreeItem[] {
    if (!this.repoKey) {
      const item = new vscode.TreeItem('No Git repo detected');
      item.description = 'Open a Git workspace to see tasks';
      return [item];
    }

    const tasks = getTasksForRepo(this.repoKey);

    if (!element) {
      // Root: return group headers
      const groups: Array<{ status: TaskStatus; label: string }> = [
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
