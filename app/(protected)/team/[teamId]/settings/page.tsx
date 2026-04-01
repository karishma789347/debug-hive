'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/app/context/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Trash2, UserPlus } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TeamMember {
  id: string;
  userId: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'member';
  createdAt: string;
}

export default function TeamSettingsPage() {
  const router = useRouter();
  const params = useParams();
  const teamId = params.teamId as string;
  const { user, teams } = useAuth();
  const team = teams.find((t) => t.id === teamId);
  const [teamName, setTeamName] = useState(team?.name || '');
  const [githubProfileUrl, setGithubProfileUrl] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [requesterRole, setRequesterRole] = useState<'owner' | 'admin' | 'member'>('member');
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await fetch(`/api/teams/${teamId}/members`);
        if (!response.ok) return;
        const data = await response.json();
        setMembers(data.members || []);
        setRequesterRole(data.requesterRole || 'member');
      } catch (err) {
        console.error('Failed to fetch team members:', err);
      }
    };

    fetchMembers();
  }, [teamId]);

  if (!team) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-slate-400">Team not found</div>
      </div>
    );
  }

  const handleInviteTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/teams/${teamId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ githubProfileUrl, role: inviteRole }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to invite member');
      }

      if (data.member) {
        setMembers((current) => {
          const exists = current.find((member) => member.userId === data.member.userId);
          if (exists) {
            return current.map((member) => (member.userId === data.member.userId ? data.member : member));
          }
          return [...current, data.member];
        });
      }

      setSuccess(`Member linked from ${githubProfileUrl}`);
      setGithubProfileUrl('');
      setInviteRole('member');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to invite member');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteMember = async (userId: string, memberName: string) => {
    if (!confirm(`Remove ${memberName} from team?`)) {
      return;
    }

    setError('');
    setSuccess('');
    setIsUpdating(true);
    try {
      const response = await fetch(`/api/teams/${teamId}/members?userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove member');
      }
      setMembers((current) => current.filter((member) => member.userId !== userId));
      setSuccess(`${memberName} removed from team`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove member');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRoleChange = async (userId: string, role: 'admin' | 'member') => {
    setError('');
    setSuccess('');
    setIsUpdating(true);
    try {
      const response = await fetch(`/api/teams/${teamId}/members`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update role');
      }

      setMembers((current) =>
        current.map((member) =>
          member.userId === userId ? { ...member, role } : member
        )
      );
      setSuccess('Member role updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setIsUpdating(false);
    }
  };

  const canManageMembers = requesterRole === 'owner' || requesterRole === 'admin';
  const canAssignAdmin = requesterRole === 'owner';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur px-4 py-3">
        <div className="flex items-center gap-3">
          <Button
            onClick={() => router.back()}
            variant="ghost"
            size="sm"
            className="text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-xl font-bold text-white">{team.name} - Settings</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="bg-slate-800 border-slate-700">
            <TabsTrigger value="general" className="text-slate-300 data-[state=active]:text-white">
              General
            </TabsTrigger>
            <TabsTrigger value="members" className="text-slate-300 data-[state=active]:text-white">
              Members
            </TabsTrigger>
            <TabsTrigger value="billing" className="text-slate-300 data-[state=active]:text-white">
              Billing
            </TabsTrigger>
            <TabsTrigger value="audit" className="text-slate-300 data-[state=active]:text-white">
              Audit Log
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Team Settings</CardTitle>
                <CardDescription className="text-slate-400">
                  Manage your team information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive" className="bg-red-950 border-red-800">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                {success && (
                  <Alert className="bg-green-950 border-green-800">
                    <AlertDescription className="text-green-200">{success}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">Team Name</label>
                  <Input
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    disabled={isUpdating}
                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">Team ID</label>
                  <Input
                    value={teamId}
                    disabled
                    className="bg-slate-800 border-slate-700 text-slate-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">Owner</label>
                  <Input
                    value={user?.name || ''}
                    disabled
                    className="bg-slate-800 border-slate-700 text-slate-400"
                  />
                </div>

                <Button
                  disabled={isUpdating || teamName === team.name}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="members" className="space-y-4">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Invite Members</CardTitle>
                <CardDescription className="text-slate-400">
                  Add team members to collaborate
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleInviteTeamMember} className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      type="url"
                      placeholder="https://github.com/username"
                      value={githubProfileUrl}
                      onChange={(e) => setGithubProfileUrl(e.target.value)}
                      disabled={isUpdating}
                      className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 flex-1"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value === 'admin' ? 'admin' : 'member')}
                      disabled={isUpdating || !canManageMembers || !canAssignAdmin}
                      className="bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <Button
                      type="submit"
                      disabled={isUpdating || !githubProfileUrl.trim() || !canManageMembers}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add by GitHub
                    </Button>
                  </div>
                  {!canManageMembers && (
                    <p className="text-xs text-amber-300">Only owner/admin can add or remove members.</p>
                  )}
                  {canManageMembers && !canAssignAdmin && (
                    <p className="text-xs text-slate-400">Admin can only invite members (not admins).</p>
                  )}
                </form>
              </CardContent>
            </Card>

            {members.length > 0 && (
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Team Members</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {members.map((member) => (
                      <div
                        key={member.id}
                        className="flex justify-between items-center p-3 bg-slate-800 rounded border border-slate-700"
                      >
                        <div>
                          <p className="text-white text-sm">{member.name}</p>
                          <p className="text-xs text-slate-500">{member.email}</p>
                          <div className="mt-1">
                            <select
                              value={member.role}
                              onChange={(e) => handleRoleChange(member.userId, e.target.value as 'admin' | 'member')}
                              disabled={
                                isUpdating ||
                                requesterRole !== 'owner' ||
                                member.userId === user?.id
                              }
                              className="bg-slate-700 border border-slate-600 text-slate-200 px-2 py-1 rounded text-xs"
                            >
                              <option value="admin">Admin</option>
                              <option value="member">Member</option>
                            </select>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteMember(member.userId, member.name)}
                          disabled={
                            isUpdating ||
                            !canManageMembers ||
                            member.role === 'owner' ||
                            member.userId === user?.id ||
                            (requesterRole === 'admin' && member.role !== 'member')
                          }
                          className="text-red-400 hover:text-red-300 hover:bg-slate-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="billing" className="space-y-4">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Billing Plan</CardTitle>
                <CardDescription className="text-slate-400">
                  Manage your subscription
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-slate-800 rounded border border-slate-700">
                  <h3 className="font-semibold text-white mb-2">Free Plan</h3>
                  <p className="text-slate-400 text-sm mb-4">
                    Up to 3 teams, 10 debug sessions per month
                  </p>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    Upgrade to Pro
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audit" className="space-y-4">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Audit Log</CardTitle>
                <CardDescription className="text-slate-400">
                  Team activity history
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  <div className="text-sm text-slate-400">
                    <p>Team created by {user?.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(team.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
