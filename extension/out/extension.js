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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const uuid_1 = require("uuid");
const gitDetector_1 = require("./gitDetector");
const storage_1 = require("./storage");
const treeProvider_1 = require("./treeProvider");
const taskWebview_1 = require("./taskWebview");
let currentRepoKey = null;
const openPanels = new Map();
async function activate(context) {
    // --- Tree provider setup ---
    const treeProvider = new treeProvider_1.TodoTreeProvider();
    const treeView = vscode.window.createTreeView('codebaseTodoTree', {
        treeDataProvider: treeProvider,
        showCollapseAll: false
    });
    // Detect repo on activation
    async function refreshRepoContext() {
        currentRepoKey = await (0, gitDetector_1.getRepoKey)();
        const repoName = await (0, gitDetector_1.getRepoName)();
        treeProvider.setRepoKey(currentRepoKey);
        treeView.description = currentRepoKey ? repoName : 'No repo';
    }
    await refreshRepoContext();
    // Re-detect on workspace folder changes
    context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => refreshRepoContext()));
    // --- Helper: open task webview ---
    function openTaskPanel(task) {
        const existing = openPanels.get(task.id);
        if (existing) {
            existing.reveal(vscode.ViewColumn.One);
            return;
        }
        const panel = vscode.window.createWebviewPanel('codebaseTodoTask', task.title, vscode.ViewColumn.One, { enableScripts: true, retainContextWhenHidden: true });
        panel.webview.html = (0, taskWebview_1.getTaskWebviewContent)(task, panel.webview);
        openPanels.set(task.id, panel);
        panel.onDidDispose(() => openPanels.delete(task.id));
        panel.webview.onDidReceiveMessage(async (msg) => {
            if (msg.type === 'save') {
                const existing = (0, storage_1.getTask)(msg.taskId);
                if (!existing) {
                    return;
                }
                const updated = {
                    ...existing,
                    ...msg.data,
                    updatedAt: new Date().toISOString()
                };
                (0, storage_1.saveTask)(updated);
                panel.title = updated.title;
                treeProvider.refresh();
                vscode.window.showInformationMessage(`✅ Task "${updated.title}" saved.`);
            }
            if (msg.type === 'delete') {
                const confirm = await vscode.window.showWarningMessage('Delete this task? This cannot be undone.', { modal: true }, 'Delete');
                if (confirm === 'Delete') {
                    (0, storage_1.deleteTask)(msg.taskId);
                    treeProvider.refresh();
                    panel.dispose();
                    vscode.window.showInformationMessage('Task deleted.');
                }
            }
            if (msg.type === 'openFile') {
                try {
                    const uri = vscode.Uri.file(msg.path);
                    await vscode.window.showTextDocument(uri);
                }
                catch {
                    vscode.window.showErrorMessage(`Could not open file: ${msg.path}`);
                }
            }
            if (msg.type === 'pickFile') {
                const uris = await vscode.window.showOpenDialog({
                    canSelectMany: false,
                    canSelectFiles: true,
                    canSelectFolders: false,
                    openLabel: 'Add File Reference',
                    defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri
                });
                if (uris && uris.length > 0) {
                    const absPath = uris[0].fsPath;
                    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
                    const relativePath = absPath.startsWith(workspaceRoot)
                        ? absPath.slice(workspaceRoot.length).replace(/^\//, '')
                        : absPath;
                    panel.webview.postMessage({
                        type: 'filePicked',
                        absolutePath: absPath,
                        relativePath
                    });
                }
            }
        });
    }
    // --- Command: Add Task ---
    const addTaskCmd = vscode.commands.registerCommand('codebaseTodo.addTask', async () => {
        if (!currentRepoKey) {
            vscode.window.showWarningMessage('No Git repo detected in this workspace.');
            return;
        }
        // Step 1: Title
        const title = await vscode.window.showInputBox({
            prompt: 'Task title',
            placeHolder: 'e.g. Fix the auth bug',
            validateInput: v => v.trim() ? null : 'Title is required'
        });
        if (!title) {
            return;
        }
        // Step 2: Description (optional)
        const description = await vscode.window.showInputBox({
            prompt: 'Description (optional — press Enter to skip)',
            placeHolder: 'More details about this task...'
        });
        if (description === undefined) {
            return;
        }
        // Step 3: Priority
        const priorityPick = await vscode.window.showQuickPick([
            { label: '🔴 High', value: 'high' },
            { label: '🟡 Medium', value: 'medium' },
            { label: '🟢 Low', value: 'low' }
        ], { placeHolder: 'Select priority', title: 'Task Priority' });
        if (!priorityPick) {
            return;
        }
        // Step 4: Due date (optional)
        const dueDateStr = await vscode.window.showInputBox({
            prompt: 'Due date (optional) — format YYYY-MM-DD',
            placeHolder: 'e.g. 2026-06-01',
            validateInput: v => {
                if (!v) {
                    return null;
                }
                return /^\d{4}-\d{2}-\d{2}$/.test(v) ? null : 'Use format YYYY-MM-DD';
            }
        });
        if (dueDateStr === undefined) {
            return;
        }
        // Step 5: File references (optional, multi-step)
        const wantsFiles = await vscode.window.showQuickPick(['No file references', 'Add file references now'], { placeHolder: 'Do you want to reference any files?' });
        if (!wantsFiles) {
            return;
        }
        const files = [];
        if (wantsFiles === 'Add file references now') {
            let addingFiles = true;
            while (addingFiles) {
                const uris = await vscode.window.showOpenDialog({
                    canSelectMany: false,
                    canSelectFiles: true,
                    openLabel: 'Add this file',
                    defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri
                });
                if (uris && uris.length > 0) {
                    const absPath = uris[0].fsPath;
                    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
                    const relativePath = absPath.startsWith(workspaceRoot)
                        ? absPath.slice(workspaceRoot.length).replace(/^\//, '')
                        : absPath;
                    files.push({ label: '@' + relativePath, path: absPath });
                    const another = await vscode.window.showQuickPick(['Add another file', 'Done adding files'], { placeHolder: `Added ${relativePath}` });
                    if (another !== 'Add another file') {
                        addingFiles = false;
                    }
                }
                else {
                    addingFiles = false;
                }
            }
        }
        const now = new Date().toISOString();
        const task = {
            id: (0, uuid_1.v4)(),
            repoKey: currentRepoKey,
            title: title.trim(),
            description: description.trim() || undefined,
            status: 'todo',
            priority: priorityPick.value,
            dueDate: dueDateStr.trim() || undefined,
            files,
            createdAt: now,
            updatedAt: now
        };
        (0, storage_1.saveTask)(task);
        treeProvider.refresh();
        const action = await vscode.window.showInformationMessage(`✅ Task "${task.title}" added!`, 'Open Task');
        if (action === 'Open Task') {
            openTaskPanel(task);
        }
    });
    // --- Command: List Tasks (quick pick) ---
    const listTasksCmd = vscode.commands.registerCommand('codebaseTodo.listTasks', async () => {
        if (!currentRepoKey) {
            vscode.window.showWarningMessage('No Git repo detected.');
            return;
        }
        const tasks = (0, storage_1.getTasksForRepo)(currentRepoKey);
        if (tasks.length === 0) {
            vscode.window.showInformationMessage('No tasks for this repo. Use "Todo: Add Task" to create one.');
            return;
        }
        const STATUS_EMOJI = {
            'todo': '⬜',
            'in-progress': '🔄',
            'done': '✅'
        };
        const pick = await vscode.window.showQuickPick(tasks.map(t => ({
            label: `${STATUS_EMOJI[t.status]} ${t.title}`,
            description: `${t.priority} priority${t.dueDate ? '  📅 ' + t.dueDate : ''}`,
            detail: t.description,
            task: t
        })), { placeHolder: 'Select a task to open', matchOnDescription: true, matchOnDetail: true });
        if (pick) {
            openTaskPanel(pick.task);
        }
    });
    // --- Command: Mark Done ---
    const markDoneCmd = vscode.commands.registerCommand('codebaseTodo.markDone', async () => {
        if (!currentRepoKey) {
            return;
        }
        const tasks = (0, storage_1.getTasksForRepo)(currentRepoKey).filter(t => t.status !== 'done');
        if (tasks.length === 0) {
            vscode.window.showInformationMessage('No pending tasks to mark done.');
            return;
        }
        const pick = await vscode.window.showQuickPick(tasks.map(t => ({
            label: t.title,
            description: t.priority,
            task: t
        })), { placeHolder: 'Mark which task as done?' });
        if (pick) {
            const updated = {
                ...pick.task,
                status: 'done',
                updatedAt: new Date().toISOString()
            };
            (0, storage_1.saveTask)(updated);
            treeProvider.refresh();
            vscode.window.showInformationMessage(`✅ "${updated.title}" marked as done!`);
        }
    });
    // --- Command: Open Task (from tree click) ---
    const openTaskCmd = vscode.commands.registerCommand('codebaseTodo.openTask', (taskId) => {
        const task = (0, storage_1.getTask)(taskId);
        if (task) {
            openTaskPanel(task);
        }
    });
    // --- Command: Delete Task (from tree context menu) ---
    const deleteTaskCmd = vscode.commands.registerCommand('codebaseTodo.deleteTask', async (item) => {
        if (!item?.task) {
            return;
        }
        const confirm = await vscode.window.showWarningMessage(`Delete "${item.task.title}"? This cannot be undone.`, { modal: true }, 'Delete');
        if (confirm === 'Delete') {
            (0, storage_1.deleteTask)(item.task.id);
            openPanels.get(item.task.id)?.dispose();
            treeProvider.refresh();
        }
    });
    // --- Command: Refresh ---
    const refreshCmd = vscode.commands.registerCommand('codebaseTodo.refreshTree', () => {
        treeProvider.refresh();
    });
    context.subscriptions.push(treeView, addTaskCmd, listTasksCmd, markDoneCmd, openTaskCmd, deleteTaskCmd, refreshCmd);
}
function deactivate() { }
