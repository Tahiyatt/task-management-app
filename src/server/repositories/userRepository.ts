import { db } from '@/lib/db';

export interface User {
  id: number;
  email: string;
  username: string;
  password: string;
  created_at: string;
}

/**
 * All DB access for users goes through here.
 * Using parameterized statements = no SQL injection possible.
 */
export const userRepository = {
  findByEmail(email: string): User | undefined {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | undefined;
  },

  findById(id: number): Omit<User, 'password'> | undefined {
    return db
      .prepare('SELECT id, email, username, created_at FROM users WHERE id = ?')
      .get(id) as Omit<User, 'password'> | undefined;
  },

  create(email: string, username: string, passwordHash: string): User {
    const result = db
      .prepare('INSERT INTO users (email, username, password) VALUES (?, ?, ?)')
      .run(email, username, passwordHash);
    return this.findById(result.lastInsertRowid as number) as unknown as User;
  },

  emailExists(email: string): boolean {
    return !!db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
  },

  usernameExists(username: string): boolean {
    return !!db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
  },
};