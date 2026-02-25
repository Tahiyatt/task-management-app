import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, JWTPayload } from '@/lib/auth';

export type AuthenticatedRequest = NextRequest & { user: JWTPayload };

type RouteHandler = (req: AuthenticatedRequest, ctx: { params: Record<string, string> }) => Promise<NextResponse>;

/**
 * HOF that wraps a route handler with JWT authentication.
 * Usage: export const GET = withAuth(async (req, ctx) => { ... })
 */
export function withAuth(handler: RouteHandler) {
  return async (req: NextRequest, ctx: { params: Record<string, string> }) => {
    const authHeader = req.headers.get('authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid Authorization header' }, { status: 401 });
    }

    const token = authHeader.slice(7);

    try {
      const payload = verifyAccessToken(token);
      // Attach user to request — TypeScript cast since Next doesn't support custom properties natively
      (req as AuthenticatedRequest).user = payload;
      return handler(req as AuthenticatedRequest, ctx);
    } catch {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }
  };
}