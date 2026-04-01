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

    await db.createChatMessage(sessionId, 'user', message, session.userId);

    const fullReply = generateChatResponse(
      message,
      debugSession.code,
      debugSession.language,
      debugSession.aiAgentResults as any
    );

    const encoder = new TextEncoder();
    const chunks = fullReply.match(/.{1,24}(\s|$)/g) || [fullReply];

    const stream = new ReadableStream({
      start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      },
    });

    db.createChatMessage(sessionId, 'assistant', fullReply, null).catch((error) => {
      console.error('Failed to persist assistant chat message:', error);
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (error) {
    console.error('AI chat stream error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
