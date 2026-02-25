import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/server/services/authService';

export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token provided' }, { status: 401 });
    }

    const { accessToken, refreshToken: newRefreshToken } = await authService.refresh(refreshToken);

    const res = NextResponse.json({ accessToken }, { status: 200 });

    // Rotate the refresh token cookie
    res.cookies.set('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/api/auth',
    });

    return res;
  } catch (err) {
    if (err instanceof Error) {
      if (
        err.message === 'INVALID_REFRESH_TOKEN' ||
        err.message === 'REFRESH_TOKEN_REUSED_OR_EXPIRED'
      ) {
        return NextResponse.json({ error: 'Invalid or expired refresh token' }, { status: 401 });
      }
    }
    console.error('[POST /api/auth/refresh]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}