import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/server/services/authService';

export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get('refresh_token')?.value;

    if (refreshToken) {
      await authService.logout(refreshToken);
    }

    const res = NextResponse.json({ message: 'Logged out successfully' }, { status: 200 });

    // Clear the refresh token cookie
    res.cookies.set('refresh_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/api/auth',
    });

    return res;
  } catch (err) {
    console.error('[POST /api/auth/logout]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}