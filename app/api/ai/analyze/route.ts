import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { runAIAgent, runAllAIAgents } from '@/lib/ai-agents';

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

    const { sessionId, code, language, agent } = await request.json();

    if (!sessionId || !code || !language) {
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

    let results;

    if (agent) {
      // Run single agent
      results = await runAIAgent(sessionId, code, language, agent);
    } else {
      // Run all agents in parallel
      results = await runAllAIAgents(sessionId, code, language);
    }

    // Update session with AI results
    const updatedSession = await db.updateDebugSession(sessionId, {
      aiAgentResults: agent ? { ...debugSession.aiAgentResults, [agent]: results } : results,
    });

    await db.createAuditLog(debugSession.teamId, session.userId, 'ai_analysis_run', {
      sessionId,
      agent: agent || 'all',
    });

    return NextResponse.json({
      success: true,
      results,
      session: updatedSession,
    });
  } catch (error) {
    console.error('AI analysis error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
