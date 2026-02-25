import bcrypt from 'bcrypt';
import { userRepository } from '@/server/repositories/userRepository';
import { db } from '@/lib/db';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from '@/lib/auth';
import type { RegisterInput, LoginInput } from '@/lib/validation';

const SALT_ROUNDS = 12; // High enough to be slow; tune per hardware

export const authService = {
  async register(input: RegisterInput) {
    if (await userRepository.emailExists(input.email)) {
      throw new Error('EMAIL_TAKEN');
    }
    if (await userRepository.usernameExists(input.username)) {
      throw new Error('USERNAME_TAKEN');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = userRepository.create(input.email, input.username, passwordHash);

    return this._issueTokens(user.id, user.email);
  },

  async login(input: LoginInput) {
    const user = userRepository.findByEmail(input.email);

    // Always run bcrypt.compare even if user not found — prevents timing attacks
    const dummyHash = '$2b$12$invalidhashtopreventtimingattacksXXXXXXXXXXXXXXXXXXXX';
    const isValid = await bcrypt.compare(input.password, user?.password ?? dummyHash);

    if (!user || !isValid) {
      throw new Error('INVALID_CREDENTIALS');
    }

    return this._issueTokens(user.id, user.email);
  },

  async refresh(rawRefreshToken: string) {
    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw new Error('INVALID_REFRESH_TOKEN');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = db
      .prepare("SELECT * FROM refresh_tokens WHERE token_hash = ? AND expires_at > datetime('now')")
      .get(tokenHash);

    if (!stored) {
      // Potential token reuse — in production you'd invalidate ALL user tokens here
      throw new Error('REFRESH_TOKEN_REUSED_OR_EXPIRED');
    }

    // Rotate: delete old, issue new
    db.prepare('DELETE FROM refresh_tokens WHERE token_hash = ?').run(tokenHash);
    return this._issueTokens(payload.sub, payload.email);
  },

  async logout(rawRefreshToken: string) {
    const tokenHash = hashToken(rawRefreshToken);
    db.prepare('DELETE FROM refresh_tokens WHERE token_hash = ?').run(tokenHash);
  },

  _issueTokens(userId: number, email: string) {
    const payload = { sub: userId, email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    // Persist refresh token hash
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    db.prepare(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
    ).run(userId, hashToken(refreshToken), expiresAt.toISOString());

    return { accessToken, refreshToken };
  },
};