import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface RuntimeConfig {
  language: string;
  version: string;
}

const LANGUAGE_MAP: Record<string, RuntimeConfig> = {
  javascript: { language: 'javascript', version: '18.15.0' },
  js: { language: 'javascript', version: '18.15.0' },
  jsx: { language: 'javascript', version: '18.15.0' },
  typescript: { language: 'typescript', version: '5.0.3' },
  ts: { language: 'typescript', version: '5.0.3' },
  tsx: { language: 'typescript', version: '5.0.3' },
  python: { language: 'python', version: '3.10.0' },
  py: { language: 'python', version: '3.10.0' },
  java: { language: 'java', version: '15.0.2' },
  cpp: { language: 'c++', version: '10.2.0' },
  c: { language: 'c', version: '10.2.0' },
  go: { language: 'go', version: '1.16.2' },
  rust: { language: 'rust', version: '1.68.2' },
};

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

    const { code, language } = await request.json();
    if (!code || !language) {
      return NextResponse.json({ error: 'Missing code or language' }, { status: 400 });
    }

    const runtime = LANGUAGE_MAP[String(language).toLowerCase()];
    if (!runtime) {
      return NextResponse.json({ error: `Unsupported language: ${language}` }, { status: 400 });
    }

    const normalizedLanguage = String(language).toLowerCase();
    const fileName = runtime.language === 'python'
      ? 'main.py'
      : normalizedLanguage === 'tsx'
        ? 'main.tsx'
        : normalizedLanguage === 'ts'
          ? 'main.ts'
          : normalizedLanguage === 'jsx'
            ? 'main.jsx'
            : runtime.language === 'typescript'
              ? 'main.ts'
              : 'main.js';

    const sandboxUrl = process.env.SANDBOX_API_URL || 'https://emkc.org/api/v2/piston/execute';
    const executionResponse = await fetch(sandboxUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: runtime.language,
        version: runtime.version,
        files: [{
          name: fileName,
          content: code,
        }],
      }),
    });

    if (!executionResponse.ok) {
      return NextResponse.json({ error: `Sandbox execution failed (${executionResponse.status})` }, { status: 500 });
    }

    const data = await executionResponse.json() as {
      run?: { stdout?: string; stderr?: string; output?: string; code?: number; signal?: string };
      compile?: { stdout?: string; stderr?: string; output?: string; code?: number };
    };

    return NextResponse.json({
      compile: data.compile || null,
      run: data.run || null,
      output: data.run?.output || `${data.run?.stdout || ''}${data.run?.stderr ? `\n${data.run.stderr}` : ''}`.trim(),
    });
  } catch (error) {
    console.error('Run execute error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
