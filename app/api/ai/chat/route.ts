import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateChatResponse } from '@/lib/ai-agents';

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

    const { sessionId, message } = await request.json();
    if (!sessionId || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const debugSession = await db.getDebugSession(sessionId);
    if (!debugSession) {
      return NextResponse.json({ error: 'Debug session not found' }, { status: 404 });
    }

    const response = generateChatResponse(
      message,
      debugSession.code,
      debugSession.language,
      debugSession.aiAgentResults as any
    );

    await db.createAuditLog(debugSession.teamId, session.userId, 'chat_message', {
      sessionId,
      message,
    });

    return NextResponse.json({
      reply: response,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('AI chat error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
