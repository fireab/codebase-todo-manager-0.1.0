import * as vscode from 'vscode';
import { Task, TaskStatus, TaskPriority } from './types';

export function getTaskWebviewContent(task: Task, webview: vscode.Webview): string {
  const filesHtml = task.files.length > 0
    ? task.files.map(f => `
        <div class="file-chip" data-path="${escapeHtml(f.path)}">
          <span class="file-at">@</span>${escapeHtml(f.label.replace('@', ''))}
          <button class="file-remove" data-path="${escapeHtml(f.path)}">×</button>
        </div>`).join('')
    : '<span class="no-files">No files mentioned</span>';

  const priorityOptions = (['low', 'medium', 'high'] as TaskPriority[])
    .map(p => `<option value="${p}" ${task.priority === p ? 'selected' : ''}>${p.charAt(0).toUpperCase() + p.slice(1)}</option>`)
    .join('');

  const statusOptions = (['todo', 'in-progress', 'done'] as TaskStatus[])
    .map(s => `<option value="${s}" ${task.status === s ? 'selected' : ''}>${s.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Task Detail</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Syne:wght@400;600;800&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Syne', sans-serif;
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      padding: 24px;
      max-width: 720px;
      margin: 0 auto;
    }

    .header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 28px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--vscode-panel-border);
    }

    .header-icon {
      font-size: 28px;
    }

    h1 {
      font-size: 13px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--vscode-descriptionForeground);
    }

    .field {
      margin-bottom: 20px;
    }

    label {
      display: block;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--vscode-descriptionForeground);
      margin-bottom: 6px;
    }

    input[type="text"],
    input[type="date"],
    textarea,
    select {
      width: 100%;
      background: var(--vscode-input-background);
      color: var(--vscode-input-foreground);
      border: 1px solid var(--vscode-input-border, var(--vscode-panel-border));
      border-radius: 4px;
      padding: 8px 10px;
      font-family: 'Syne', sans-serif;
      font-size: 13px;
      outline: none;
      transition: border-color 0.15s;
    }

    input:focus, textarea:focus, select:focus {
      border-color: var(--vscode-focusBorder);
    }

    textarea {
      resize: vertical;
      min-height: 80px;
    }

    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .files-section {
      margin-bottom: 20px;
    }

    .files-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
      min-height: 28px;
    }

    .file-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: var(--vscode-badge-background);
      color: var(--vscode-badge-foreground);
      padding: 3px 8px;
      border-radius: 12px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      cursor: pointer;
      transition: opacity 0.15s;
    }

    .file-chip:hover { opacity: 0.8; }

    .file-at {
      color: var(--vscode-terminal-ansiCyan);
      font-weight: 600;
    }

    .file-remove {
      background: none;
      border: none;
      color: inherit;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
      opacity: 0.6;
      padding: 0 0 0 2px;
    }

    .file-remove:hover { opacity: 1; }

    .no-files {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
      font-style: italic;
    }

    .btn-add-file {
      font-family: 'Syne', sans-serif;
      font-size: 12px;
      background: var(--vscode-button-secondaryBackground);
      color: var(--vscode-button-secondaryForeground);
      border: none;
      border-radius: 4px;
      padding: 5px 12px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .btn-add-file:hover {
      background: var(--vscode-button-secondaryHoverBackground);
    }

    .actions {
      display: flex;
      gap: 10px;
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid var(--vscode-panel-border);
    }

    .btn-primary {
      font-family: 'Syne', sans-serif;
      font-size: 13px;
      font-weight: 600;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      border: none;
      border-radius: 4px;
      padding: 8px 20px;
      cursor: pointer;
      flex: 1;
    }

    .btn-primary:hover { background: var(--vscode-button-hoverBackground); }

    .btn-danger {
      font-family: 'Syne', sans-serif;
      font-size: 13px;
      background: var(--vscode-inputValidation-errorBackground, #5a1d1d);
      color: var(--vscode-errorForeground, #f48771);
      border: 1px solid var(--vscode-inputValidation-errorBorder, #be1100);
      border-radius: 4px;
      padding: 8px 16px;
      cursor: pointer;
    }

    .priority-indicator {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-right: 6px;
    }

    .meta {
      font-size: 11px;
      color: var(--vscode-descriptionForeground);
      margin-top: 24px;
      font-family: 'JetBrains Mono', monospace;
    }
  </style>
</head>
<body>
  <div class="header">
    <span class="header-icon">📋</span>
    <h1>Task Detail</h1>
  </div>

  <div class="field">
    <label>Title *</label>
    <input type="text" id="title" value="${escapeHtml(task.title)}" placeholder="Task title..." />
  </div>

  <div class="field">
    <label>Description</label>
    <textarea id="description" placeholder="Optional description...">${escapeHtml(task.description ?? '')}</textarea>
  </div>

  <div class="row">
    <div class="field">
      <label>Status</label>
      <select id="status">${statusOptions}</select>
    </div>
    <div class="field">
      <label>Priority</label>
      <select id="priority">${priorityOptions}</select>
    </div>
  </div>

  <div class="field">
    <label>Due Date</label>
    <input type="date" id="dueDate" value="${task.dueDate ?? ''}" />
  </div>

  <div class="files-section">
    <label>File References</label>
    <div class="files-list" id="filesList">${filesHtml}</div>
    <button class="btn-add-file" id="addFileBtn">＋ Add File Reference</button>
  </div>

  <div class="actions">
    <button class="btn-primary" id="saveBtn">Save Changes</button>
    <button class="btn-danger" id="deleteBtn">Delete Task</button>
  </div>

  <div class="meta">
    Created: ${new Date(task.createdAt).toLocaleString()}<br/>
    Updated: ${new Date(task.updatedAt).toLocaleString()}
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const taskId = '${task.id}';
    let files = ${JSON.stringify(task.files)};

    function renderFiles() {
      const list = document.getElementById('filesList');
      if (files.length === 0) {
        list.innerHTML = '<span class="no-files">No files mentioned</span>';
        return;
      }
      list.innerHTML = files.map(f => \`
        <div class="file-chip" data-path="\${f.path}">
          <span class="file-at">@</span>\${f.label.replace('@', '')}
          <button class="file-remove" data-path="\${f.path}">×</button>
        </div>
      \`).join('');

      // Clicking chip opens file
      list.querySelectorAll('.file-chip').forEach(chip => {
        chip.addEventListener('click', e => {
          if (e.target.classList.contains('file-remove')) return;
          vscode.postMessage({ type: 'openFile', path: chip.dataset.path });
        });
      });

      // Remove button
      list.querySelectorAll('.file-remove').forEach(btn => {
        btn.addEventListener('click', () => {
          files = files.filter(f => f.path !== btn.dataset.path);
          renderFiles();
        });
      });
    }

    document.getElementById('addFileBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'pickFile' });
    });

    document.getElementById('saveBtn').addEventListener('click', () => {
      const title = document.getElementById('title').value.trim();
      if (!title) {
        alert('Title is required.');
        return;
      }
      vscode.postMessage({
        type: 'save',
        taskId,
        data: {
          title,
          description: document.getElementById('description').value.trim() || undefined,
          status: document.getElementById('status').value,
          priority: document.getElementById('priority').value,
          dueDate: document.getElementById('dueDate').value || undefined,
          files
        }
      });
    });

    document.getElementById('deleteBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'delete', taskId });
    });

    window.addEventListener('message', e => {
      const msg = e.data;
      if (msg.type === 'filePicked') {
        const label = '@' + msg.relativePath;
        if (!files.find(f => f.path === msg.absolutePath)) {
          files.push({ label, path: msg.absolutePath });
          renderFiles();
        }
      }
    });

    renderFiles();
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
