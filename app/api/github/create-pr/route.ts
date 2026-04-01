import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createGitHubClient, formatPRDescription } from '@/lib/github';

export async function POST(request: NextRequest) {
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

    const {
      sessionId,
      githubToken,
      owner,
      repo,
      branch,
      title,
      issues,
      fixes,
      reviewComments,
    } = await request.json();

    if (!sessionId || !owner || !repo || !title) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const debugSession = await db.getDebugSession(sessionId);
    if (!debugSession) {
      return NextResponse.json(
        { error: 'Debug session not found' },
        { status: 404 }
      );
    }

    // Create GitHub client with user's token
    const client = createGitHubClient(githubToken || 'mock-token');

    // Create PR description from analysis
    const description = formatPRDescription(
      debugSession.title,
      issues || [],
      fixes || [],
      reviewComments || []
    );

    // Create pull request
    const prResult = await client.createPullRequest(owner, repo, {
      title,
      description,
      branch: branch || 'debughive-fix',
      baseFile: {
        path: '',
        content: debugSession.code,
        language: debugSession.language,
      },
      changes: title,
    });

    // Create pull request record in database
    const pullRequest = await db.createPullRequest(
      sessionId,
      debugSession.teamId,
      title,
      description
    );

    // Update PR with GitHub URL
    await db.updatePullRequest(pullRequest.id, {
      githubPrUrl: prResult.url,
      status: 'submitted',
    });

    // Log action
    await db.createAuditLog(debugSession.teamId, session.userId, 'pull_request_created', {
      sessionId,
      prId: pullRequest.id,
      githubUrl: prResult.url,
      repository: `${owner}/${repo}`,
    });

    return NextResponse.json({
      success: true,
      pullRequest: {
        ...pullRequest,
        githubPrUrl: prResult.url,
      },
      githubUrl: prResult.url,
      prNumber: prResult.number,
    });
  } catch (error) {
    console.error('Create PR error:', error);
    return NextResponse.json(
      { error: 'Failed to create pull request' },
      { status: 500 }
    );
  }
}
