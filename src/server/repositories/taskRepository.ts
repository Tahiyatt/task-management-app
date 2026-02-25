
import { db } from '@/lib/db';
import { CreateTaskInput, UpdateTaskInput } from '@/lib/validation';

export interface Task {
  id: number;
  project_id: number;
  user_id: number;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export const taskRepository = {
  findById(id: number): Task | undefined {
    return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Task | undefined;
  },

  findByProjectId(projectId: number): Task[] {
    return db
      .prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at DESC')
      .all(projectId) as Task[];
  },

  findByUserId(userId: number): Task[] {
    return db
      .prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Task[];
  },

  create(projectId: number, userId: number, data: CreateTaskInput): Task {
    const result = db
      .prepare(`
        INSERT INTO tasks (project_id, user_id, title, description, status, priority, due_date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        projectId,
        userId,
        data.title,
        data.description ?? null,
        data.status ?? 'todo',
        data.priority ?? 'medium',
        data.due_date ?? null,
      );
    return this.findById(result.lastInsertRowid as number)!;
  },

  update(id: number, data: Partial<CreateTaskInput>): Task {
    // Build update query dynamically but safely — only update provided fields
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.title !== undefined)       { fields.push('title = ?');       values.push(data.title); }
    if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
    if (data.status !== undefined)      { fields.push('status = ?');       values.push(data.status); }
    if (data.priority !== undefined)    { fields.push('priority = ?');     values.push(data.priority); }
    if (data.due_date !== undefined)    { fields.push('due_date = ?');     values.push(data.due_date); }

    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  },

  delete(id: number): void {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  },

  // Authorization check — verify task belongs to user before any mutation
  belongsToUser(taskId: number, userId: number): boolean {
    return !!db.prepare('SELECT 1 FROM tasks WHERE id = ? AND user_id = ?').get(taskId, userId);
  },
};