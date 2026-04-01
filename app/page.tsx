'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/auth-context';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 to-slate-900">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-slate-900 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white">DebugHive</h1>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="text-slate-300 border-slate-700 hover:bg-slate-800">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
              <Link href="/register">Sign Up</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl text-center space-y-6">
          <h2 className="text-5xl md:text-6xl font-bold text-white leading-tight">
            Real-time Collaborative Code Debugging
          </h2>
          <p className="text-xl text-slate-400">
            Debug code together with AI-powered analysis. Get instant insights from our intelligent agents: Bug Finder, Explainer, Fixer, Tester, and Code Reviewer.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-12 text-left">
            {[
              { icon: '🐛', name: 'Bug Finder', desc: 'Identify issues' },
              { icon: '📚', name: 'Explainer', desc: 'Understand code' },
              { icon: '🔧', name: 'Fixer', desc: 'Get solutions' },
              { icon: '✅', name: 'Tester', desc: 'Test coverage' },
              { icon: '👀', name: 'Reviewer', desc: 'Code review' },
            ].map((agent) => (
              <div key={agent.name} className="bg-slate-800 border border-slate-700 rounded-lg p-4">
                <div className="text-3xl mb-2">{agent.icon}</div>
                <h3 className="font-semibold text-white text-sm">{agent.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{agent.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-4 justify-center mt-8">
            <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white">
              <Link href="/register">Get Started Free</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="text-slate-300 border-slate-700 hover:bg-slate-800">
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20 max-w-5xl">
          {[
            {
              title: 'Real-time Collaboration',
              description: 'Debug code together in real-time with cursor tracking and live code sync',
            },
            {
              title: 'AI-Powered Analysis',
              description: 'Get instant feedback from 5 specialized AI agents analyzing your code',
            },
            {
              title: 'GitHub Integration',
              description: 'Seamlessly import from GitHub and create pull requests with fixes',
            },
            {
              title: 'Team Management',
              description: 'Organize teams with role-based access control and audit logs',
            },
            {
              title: 'Enterprise Ready',
              description: 'Secure, scalable platform built for teams and organizations',
            },
            {
              title: 'Developer Friendly',
              description: 'Support for JavaScript, TypeScript, Python, Java, C++, and more',
            },
          ].map((feature) => (
            <div key={feature.title} className="bg-slate-900 border border-slate-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-slate-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/50 px-4 py-8">
        <div className="max-w-7xl mx-auto text-center text-slate-400 text-sm">
          <p>DebugHive - Collaborative Code Debugging Platform</p>
        </div>
      </footer>
    </div>
  );
}
