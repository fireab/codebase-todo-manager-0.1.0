import * as vscode from 'vscode';
import simpleGit from 'simple-git';

/**
 * Returns a stable key for the current repo.
 * Prefers the remote origin URL; falls back to the root path.
 */
export async function getRepoKey(): Promise<string | null> {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return null;
  }

  const rootPath = folders[0].uri.fsPath;

  try {
    const git = simpleGit(rootPath);
    const isRepo = await git.checkIsRepo();
    if (!isRepo) {
      return `path:${rootPath}`;
    }

    // Try to get remote URL as the canonical key
    const remotes = await git.getRemotes(true);
    const origin = remotes.find(r => r.name === 'origin');
    if (origin?.refs?.fetch) {
      // Normalize: strip .git suffix, trailing slashes
      const url = origin.refs.fetch
        .replace(/\.git$/, '')
        .replace(/\/$/, '')
        .replace(/^(https?:\/\/|git@)/, '')
        .replace(':', '/');
      return `remote:${url}`;
    }

    // No remote — use the absolute root path
    return `path:${rootPath}`;
  } catch {
    return `path:${rootPath}`;
  }
}

export async function getRepoName(): Promise<string> {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return 'No workspace';
  }

  try {
    const git = simpleGit(folders[0].uri.fsPath);
    const remotes = await git.getRemotes(true);
    const origin = remotes.find(r => r.name === 'origin');
    if (origin?.refs?.fetch) {
      const parts = origin.refs.fetch.replace(/\.git$/, '').split('/');
      return parts[parts.length - 1] || folders[0].name;
    }
  } catch {
    // ignore
  }

  return folders[0].name;
}
