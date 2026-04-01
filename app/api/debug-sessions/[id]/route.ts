import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const debugSession = await db.getDebugSession(id);

    if (!debugSession) {
      return NextResponse.json(
        { error: 'Debug session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(debugSession);
  } catch (error) {
    console.error('Get debug session error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const debugSession = await db.getDebugSession(id);

    if (!debugSession) {
      return NextResponse.json(
        { error: 'Debug session not found' },
        { status: 404 }
      );
    }

    const updates = await request.json();
    const updated = await db.updateDebugSession(id, updates);

    await db.createAuditLog(debugSession.teamId, session.userId, 'debug_session_updated', {
      sessionId: id,
      updates,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Update debug session error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
