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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRepoKey = getRepoKey;
exports.getRepoName = getRepoName;
const vscode = __importStar(require("vscode"));
const simple_git_1 = __importDefault(require("simple-git"));
/**
 * Returns a stable key for the current repo.
 * Prefers the remote origin URL; falls back to the root path.
 */
async function getRepoKey() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders || folders.length === 0) {
        return null;
    }
    const rootPath = folders[0].uri.fsPath;
    try {
        const git = (0, simple_git_1.default)(rootPath);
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
    }
    catch {
        return `path:${rootPath}`;
    }
}
async function getRepoName() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders || folders.length === 0) {
        return 'No workspace';
    }
    try {
        const git = (0, simple_git_1.default)(folders[0].uri.fsPath);
        const remotes = await git.getRemotes(true);
        const origin = remotes.find(r => r.name === 'origin');
        if (origin?.refs?.fetch) {
            const parts = origin.refs.fetch.replace(/\.git$/, '').split('/');
            return parts[parts.length - 1] || folders[0].name;
        }
    }
    catch {
        // ignore
    }
    return folders[0].name;
}
