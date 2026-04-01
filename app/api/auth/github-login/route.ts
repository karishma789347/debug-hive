import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateSessionToken, hashPassword } from '@/lib/auth';
import { parseGitHubProfileUrl } from '@/lib/github';

export async function POST(request: NextRequest) {
  try {
    const { githubProfileUrl, email } = await request.json();

    if (!githubProfileUrl) {
      return NextResponse.json({ error: 'Missing GitHub profile URL' }, { status: 400 });
    }

    const parsed = parseGitHubProfileUrl(githubProfileUrl);
    if (!parsed) {
      return NextResponse.json({ error: 'Invalid GitHub profile URL' }, { status: 400 });
    }

    const profileResponse = await fetch(`https://api.github.com/users/${parsed.username}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'DebugHive',
      },
    });

    if (!profileResponse.ok) {
      return NextResponse.json({ error: 'Unable to fetch GitHub profile' }, { status: 400 });
    }

    const profile = await profileResponse.json() as { login: string; name?: string | null; email?: string | null };

    const normalizedEmail = (email || profile.email || `${profile.login}@github.local`).toLowerCase();
    let user = await db.getUserByEmail(normalizedEmail);

    if (!user) {
      const randomPasswordHash = await hashPassword(`gh_${profile.login}_${Date.now()}`);
      user = await db.createUser(normalizedEmail, profile.name || profile.login, randomPasswordHash);
    }

    const sessionToken = generateSessionToken();
    await db.createSession(user.id, sessionToken);

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      },
      { status: 200 }
    );

    response.cookies.set('session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error('GitHub login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
