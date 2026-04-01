import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateSessionToken, hashPassword } from '@/lib/auth';

interface GitHubUser {
  id: number;
  login: string;
  avatar_url?: string;
  email?: string | null;
  name?: string | null;
}

interface GitHubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
}

export async function GET(request: NextRequest) {
  try {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return NextResponse.json(
        { error: 'Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET in .env.local.' },
        { status: 500 }
      );
    }

    const code = request.nextUrl.searchParams.get('code');
    const state = request.nextUrl.searchParams.get('state');
    const stateCookie = request.cookies.get('github_oauth_state')?.value;

    if (!code || !state || !stateCookie || state !== stateCookie) {
      return NextResponse.redirect(new URL('/login?error=github_oauth_state_mismatch', request.url));
    }

    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    if (!tokenResponse.ok) {
      return NextResponse.redirect(new URL('/login?error=github_token_exchange_failed', request.url));
    }

    const tokenJson = await tokenResponse.json() as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.redirect(new URL('/login?error=github_token_missing', request.url));
    }

    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'DebugHive',
      },
    });

    if (!userResponse.ok) {
      return NextResponse.redirect(new URL('/login?error=github_user_fetch_failed', request.url));
    }

    const githubUser = await userResponse.json() as GitHubUser;

    let email = githubUser.email || null;
    if (!email) {
      const emailsResponse = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'DebugHive',
        },
      });

      if (emailsResponse.ok) {
        const emails = await emailsResponse.json() as GitHubEmail[];
        const primaryEmail = emails.find((entry) => entry.primary && entry.verified) || emails.find((entry) => entry.verified);
        email = primaryEmail?.email || null;
      }
    }

    const normalizedEmail = (email || `${githubUser.login}@github.local`).toLowerCase();
    const githubId = String(githubUser.id);

    let user = await db.getUserByGitHubId(githubId);

    if (!user && normalizedEmail) {
      user = await db.getUserByEmail(normalizedEmail);
      if (user) {
        user = await db.updateUserGitHubLink(user.id, {
          id: githubId,
          login: githubUser.login,
          avatarUrl: githubUser.avatar_url,
        });
      }
    }

    if (!user) {
      const randomPasswordHash = await hashPassword(`gh_oauth_${githubUser.login}_${Date.now()}`);
      user = await db.createUser(normalizedEmail, githubUser.name || githubUser.login, randomPasswordHash, {
        id: githubId,
        login: githubUser.login,
        avatarUrl: githubUser.avatar_url,
      });
    }

    if (!user) {
      return NextResponse.redirect(new URL('/login?error=github_user_link_failed', request.url));
    }

    const sessionToken = generateSessionToken();
    await db.createSession(user.id, sessionToken);

    const response = NextResponse.redirect(new URL('/dashboard', request.url));
    response.cookies.set('session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });
    response.cookies.set('github_oauth_state', '', {
      path: '/',
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error('GitHub OAuth callback error:', error);
    return NextResponse.redirect(new URL('/login?error=github_oauth_failed', request.url));
  }
}
