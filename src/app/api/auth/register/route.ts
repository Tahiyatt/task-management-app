import { NextRequest, NextResponse } from 'next/server';
import { RegisterSchema } from '@/lib/validation';
import { authService } from '@/server/services/authService';
import { ZodError } from 'zod';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = RegisterSchema.parse(body);

    const { accessToken, refreshToken } = await authService.register(input);

    const res = NextResponse.json({ accessToken }, { status: 201 });

    // Refresh token goes in httpOnly cookie — JS can't touch it
    res.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
      path: '/api/auth',        // Scope cookie to auth routes only
    });

    return res;
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: err.flatten().fieldErrors },
        { status: 400 }
      );
    }
    if (err instanceof Error) {
      if (err.message === 'EMAIL_TAKEN') {
        return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
      }
      if (err.message === 'USERNAME_TAKEN') {
        return NextResponse.json({ error: 'Username already in use' }, { status: 409 });
      }
    }
    console.error('[POST /api/auth/register]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}