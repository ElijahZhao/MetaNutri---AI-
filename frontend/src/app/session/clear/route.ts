import { NextResponse } from 'next/server';

const AUTH_COOKIES = ['metanutri_access', 'metanutri_refresh'];

/**
 * Last-resort session cleanup.
 *
 * The backend normally clears both httpOnly cookies on /api/auth/logout. If the
 * backend is unreachable, JavaScript cannot delete those cookies itself, so the
 * Next server expires them here and the edge redirect loop can be broken.
 */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  const secure = process.env.NODE_ENV === 'production';

  for (const name of AUTH_COOKIES) {
    response.cookies.set(name, '', {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }

  return response;
}
