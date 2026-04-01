import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createGitHubClient, parseGitHubUrl } from '@/lib/github';

export async function POST(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('session')?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = await db.getSessionByToken(sessionToken);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { repoUrl, token } = await request.json();
    if (!repoUrl) {
      return NextResponse.json({ error: 'Missing repository URL' }, { status: 400 });
    }

    const parsedRepo = parseGitHubUrl(repoUrl);
    if (!parsedRepo) {
      return NextResponse.json({ error: 'Invalid GitHub repository URL' }, { status: 400 });
    }

    const client = createGitHubClient(token || 'mock-token');
    const snapshot = await client.getRepositorySnapshot(parsedRepo.owner, parsedRepo.repo);

    const dominantLanguage = snapshot.files[0]?.language || 'javascript';

    return NextResponse.json({
      owner: snapshot.owner,
      repo: snapshot.repo,
      branch: snapshot.branch,
      fileCount: snapshot.files.length,
      language: dominantLanguage,
      code: snapshot.combinedCode,
      title: `${snapshot.owner}/${snapshot.repo} analysis`,
    });
  } catch (error) {
    console.error('Import repo error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
