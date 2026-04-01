import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createGitHubClient } from '@/lib/github';

export async function GET(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('session')?.value;

    if (!sessionToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const session = await db.getSessionByToken(sessionToken);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const query = url.searchParams.get('q');
    const token = url.searchParams.get('token'); // GitHub token from user

    if (!query) {
      return NextResponse.json(
        { error: 'Missing search query' },
        { status: 400 }
      );
    }

    // In a real app, this would use the user's GitHub token
    const client = createGitHubClient(token || 'mock-token');
    const repositories = await client.searchRepositories(query);

    return NextResponse.json({ repositories });
  } catch (error) {
    console.error('GitHub search error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
