// src/server/repositories/projectRepository.ts
import { db } from '@/lib/db';
import type { CreateProjectInput } from '@/lib/validation';

export interface Project {
  id: number;
  user_id: number;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  updated_at: string;
}

export const projectRepository = {
  findById(id: number): Project | undefined {
    return db
      .prepare('SELECT * FROM projects WHERE id = ?')
      .get(id) as Project | undefined;
  },

  findByUserId(userId: number): Project[] {
    return db
      .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Project[];
  },

  create(userId: number, data: CreateProjectInput): Project {
    const result = db
      .prepare(`
        INSERT INTO projects (user_id, name, description, color)
        VALUES (?, ?, ?, ?)
      `)
      .run(
        userId,
        data.name,
        data.description ?? null,
        data.color ?? '#6366f1',
      );
    return this.findById(result.lastInsertRowid as number)!;
  },

  update(id: number, data: Partial<CreateProjectInput>): Project {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined)        { fields.push('name = ?');        values.push(data.name); }
    if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
    if (data.color !== undefined)       { fields.push('color = ?');       values.push(data.color); }

    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  },

  delete(id: number): void {
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  },

  // Used by middleware to check ownership before any mutation
  belongsToUser(projectId: number, userId: number): boolean {
    return !!db
      .prepare('SELECT 1 FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, userId);
  },
};