import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { runAllAIAgents } from '@/lib/ai-agents';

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
    const teamId = url.searchParams.get('teamId');

    if (!teamId) {
      return NextResponse.json(
        { error: 'Missing teamId' },
        { status: 400 }
      );
    }

    const debugSessions = await db.getTeamDebugSessions(teamId);

    return NextResponse.json({ sessions: debugSessions });
  } catch (error) {
    console.error('Get debug sessions error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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

    const { teamId, title, description, code, language, autoAnalyze } = await request.json();

    if (!teamId || !title || !code || !language) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const debugSession = await db.createDebugSession(
      teamId,
      session.userId,
      title,
      description || '',
      code,
      language
    );

    let finalSession = debugSession;
    if (autoAnalyze) {
      const aiResults = await runAllAIAgents(debugSession.id, code, language);
      const updated = await db.updateDebugSession(debugSession.id, {
        aiAgentResults: aiResults,
      });
      if (updated) {
        finalSession = updated;
      }
    }

    await db.createAuditLog(teamId, session.userId, 'debug_session_created', {
      sessionId: finalSession.id,
      title,
      autoAnalyze: Boolean(autoAnalyze),
    });

    return NextResponse.json(finalSession, { status: 201 });
  } catch (error) {
    console.error('Create debug session error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
