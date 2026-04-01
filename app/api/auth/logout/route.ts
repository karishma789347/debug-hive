import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('session')?.value;

    if (sessionToken) {
      const session = await db.getSessionByToken(sessionToken);
      if (session) {
        await db.deleteSession(session.id);
      }
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete('session');
    response.cookies.set('github_oauth_state', '', {
      path: '/',
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
