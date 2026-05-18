export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskFile {
  label: string;   // e.g. "@src/auth.ts"
  path: string;    // absolute path
}

export interface Task {
  id: string;
  repoKey: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;       // ISO date string "YYYY-MM-DD"
  files: TaskFile[];
  createdAt: string;      // ISO timestamp
  updatedAt: string;
}

export interface TodoStore {
  version: number;
  tasks: Task[];
}
