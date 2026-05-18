# Codebase Todo Manager

A VS Code extension that gives every Git repository its own todo list — stored globally on your machine, never cluttering your project files.

## Features

- **Per-repo tasks** — automatically scoped to the current Git repo (by remote URL)
- **Sidebar panel** — dedicated activity bar view with tasks grouped by status
- **Command palette** — add, list, and mark tasks done via quick commands
- **File references** — mention files with `@` in task descriptions; click to open them
- **Rich task fields** — title, description, status, priority, due date
- **Persistent storage** — tasks saved to `~/.vscode-codebase-todos/todos.json`

## Commands

| Command | Description |
|---|---|
| `Todo: Add Task` | Create a new task via guided input |
| `Todo: List Tasks` | Quick-pick all tasks for this repo |
| `Todo: Mark Done` | Pick a task to mark as completed |

## Task Fields

- **Title** (required)
- **Description** (optional)
- **Status**: `todo` → `in-progress` → `done`
- **Priority**: `low`, `medium`, `high`
- **Due date**: `YYYY-MM-DD`
- **File references**: `@src/auth.ts` — clickable, opens the file in editor

## Storage

Tasks are stored at `~/.vscode-codebase-todos/todos.json`, keyed by:
1. Git remote origin URL (preferred, works across machines with same remote)
2. Absolute workspace path (fallback for repos without a remote)

This design is **future-proof**: the storage layer is abstracted so you can later add:
- `.todos.json` committed to the repo (team sharing)
- Remote sync via a server

## Development

```bash
npm install
npm run compile
# Press F5 in VS Code to launch Extension Development Host
```
