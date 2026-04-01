import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseGitHubProfileUrl } from '@/lib/github';
import { hashPassword } from '@/lib/auth';

async function getAuthenticatedTeamContext(
  request: NextRequest,
  params: Promise<{ id: string }>
): Promise<{ error: NextResponse } | { teamId: string; userId: string; requesterRole: 'owner' | 'admin' | 'member' }> {
  const sessionToken = request.cookies.get('session')?.value;
  if (!sessionToken) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const session = await db.getSessionByToken(sessionToken);
  if (!session) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const { id: teamId } = await params;
  const requesterRole = await db.getTeamMemberRole(teamId, session.userId);
  if (!requesterRole) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return {
    teamId,
    userId: session.userId,
    requesterRole,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const context = await getAuthenticatedTeamContext(request, params);
    if ('error' in context) return context.error;

    const members = await db.getTeamMembers(context.teamId);
    return NextResponse.json({ members, requesterRole: context.requesterRole });
  } catch (error) {
    console.error('Get team members error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const context = await getAuthenticatedTeamContext(request, params);
    if ('error' in context) return context.error;
    if (context.requesterRole === 'member') {
      return NextResponse.json({ error: 'Only owner or admin can add members' }, { status: 403 });
    }

    const { githubProfileUrl, role } = await request.json();
    if (!githubProfileUrl) {
      return NextResponse.json({ error: 'Missing GitHub profile URL' }, { status: 400 });
    }

    const parsed = parseGitHubProfileUrl(githubProfileUrl);
    if (!parsed) {
      return NextResponse.json({ error: 'Invalid GitHub profile URL' }, { status: 400 });
    }

    const headers: HeadersInit = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'DebugHive',
    };
    const token = process.env.GITHUB_API_KEY || process.env.GITHUB_TOKEN;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const profileResponse = await fetch(`https://api.github.com/users/${parsed.username}`, { headers });

    if (!profileResponse.ok) {
      return NextResponse.json({ error: 'Unable to fetch GitHub profile' }, { status: 400 });
    }

    const profile = await profileResponse.json() as { login: string; name?: string | null; email?: string | null };
    const email = (profile.email || `${profile.login}@github.local`).toLowerCase();

    let user = await db.getUserByEmail(email);
    if (!user) {
      const randomPasswordHash = await hashPassword(`invite_${profile.login}_${Date.now()}`);
      user = await db.createUser(email, profile.name || profile.login, randomPasswordHash);
    }

    const targetRole: 'admin' | 'member' = role === 'admin' ? 'admin' : 'member';
    if (context.requesterRole !== 'owner' && targetRole === 'admin') {
      return NextResponse.json({ error: 'Only owner can assign admin role' }, { status: 403 });
    }

    await db.addTeamMember(context.teamId, user.id, targetRole);
    await db.createAuditLog(context.teamId, context.userId, 'team_member_added_via_github', {
      invitedUserId: user.id,
      githubProfileUrl,
      role: targetRole,
    });

    const members = await db.getTeamMembers(context.teamId);
    const addedMember = members.find((member) => member.userId === user.id);

    return NextResponse.json({ member: addedMember }, { status: 201 });
  } catch (error) {
    console.error('Add team member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const context = await getAuthenticatedTeamContext(request, params);
    if ('error' in context) return context.error;
    if (context.requesterRole !== 'owner') {
      return NextResponse.json({ error: 'Only owner can change member roles' }, { status: 403 });
    }

    const { userId, role } = await request.json();
    if (!userId || !role || !['admin', 'member'].includes(role)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const targetCurrentRole = await db.getTeamMemberRole(context.teamId, userId);
    if (!targetCurrentRole) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    await db.updateTeamMemberRole(context.teamId, userId, role);
    await db.createAuditLog(context.teamId, context.userId, 'team_member_role_updated', {
      targetUserId: userId,
      from: targetCurrentRole,
      to: role,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update member role error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const context = await getAuthenticatedTeamContext(request, params);
    if ('error' in context) return context.error;

    const url = new URL(request.url);
    const targetUserId = url.searchParams.get('userId');
    if (!targetUserId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const targetRole = await db.getTeamMemberRole(context.teamId, targetUserId);
    if (!targetRole) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    if (context.requesterRole === 'member') {
      return NextResponse.json({ error: 'Only owner or admin can remove members' }, { status: 403 });
    }

    if (context.requesterRole === 'admin' && targetRole !== 'member') {
      return NextResponse.json({ error: 'Admin can only remove members' }, { status: 403 });
    }

    if (targetRole === 'owner') {
      return NextResponse.json({ error: 'Owner cannot be removed' }, { status: 400 });
    }

    await db.removeTeamMember(context.teamId, targetUserId);
    await db.createAuditLog(context.teamId, context.userId, 'team_member_removed', {
      targetUserId,
      targetRole,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete team member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
