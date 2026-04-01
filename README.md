# DebugHive - AI-Powered Collaborative Code Debugging Platform

A comprehensive real-time collaborative debugging platform with AI-powered code analysis, GitHub integration, and team management capabilities.

## Overview

DebugHive is a full-stack application that enables teams to collaborate on debugging code together with the help of five specialized AI agents that analyze code in parallel. The platform includes real-time code synchronization, automatic pull request creation, and enterprise-ready team management.

## Key Features

### Core Debugging Features
- **Real-time Code Editor**: Live code editing with syntax highlighting for multiple languages
- **5 AI Agents** for parallel analysis:
  - 🐛 **Bug Finder**: Identifies issues and potential bugs
  - 📚 **Explainer**: Explains what the code does
  - 🔧 **Fixer**: Suggests solutions and fixes
  - ✅ **Tester**: Analyzes test coverage and recommends tests
  - 👀 **Code Reviewer**: Provides comprehensive code review feedback

### Collaboration
- **Team Management**: Create teams and invite members with role-based access
- **Real-time Synchronization**: All participants see code changes in real-time
- **Audit Logs**: Complete activity history for compliance and tracking
- **Multi-language Support**: JavaScript, TypeScript, Python, Java, C++, Rust, and more

### GitHub Integration
- **Repository Search**: Find and import code from GitHub
- **Automatic PR Creation**: Generate pull requests with AI-suggested fixes
- **PR Description Generation**: Auto-formatted descriptions with all analysis results
- **OAuth Support**: Connect your GitHub account (extensible)

### Enterprise Features
- **User Authentication**: Secure sign-up and login system
- **Team RBAC**: Owner, Admin, and Member roles
- **Session Management**: Persistent HTTP-only cookies
- **Billing Management**: Foundation for subscription tiers (Free, Pro, Enterprise)
- **Team Settings**: Manage members, billing, and team information

## Technology Stack

### Frontend
- **Next.js 16** with App Router
- **React 19.2** with latest features
- **TypeScript** for type safety
- **shadcn/ui** components with Tailwind CSS
- **Resizable Panels** for flexible UI layout
- **Monaco Editor** concepts (via textarea with styling)

### Backend
- **Next.js API Routes** for RESTful endpoints
- **File-based JSON Storage** for persistence
- **Session Management** with secure cookies
- **PBKDF2 Password Hashing** for security

### Database
- JSON file-based storage system located in `/data` directory
- Tables for: users, teams, team members, sessions, debug sessions, pull requests, audit logs

## Project Structure

```
/app
  /(auth)
    /login - User login page
    /register - User registration page
  /(protected)
    /dashboard - Main dashboard with teams
    /team/[teamId] - Team debug sessions
    /team/[teamId]/settings - Team settings
    /session/[sessionId] - Debug session workspace
    /help - Documentation and help
  /api
    /auth - Authentication endpoints
    /user - User endpoints
    /teams - Team management
    /debug-sessions - Debug session CRUD
    /ai - AI analysis endpoints
    /github - GitHub integration
  /context
    /auth-context - Authentication state management
/lib
  /db - JSON database operations
  /auth - Password hashing and token generation
  /ai-agents - AI analysis engine
  /github - GitHub integration utilities
/components
  /ui - shadcn/ui components
  /pr-creator-dialog - PR creation modal
  /session-results-summary - Results display
  /quick-actions - Dashboard quick actions
  /keyboard-shortcuts - Help and keyboard shortcuts
```

## Getting Started

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   # or
   pnpm install
   ```

2. **Run the development server:**
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

3. **Open the app:**
   Navigate to `http://localhost:3000`

### First Steps

1. **Register an account** at `/register`
2. **Create a team** from the dashboard
3. **Create a debug session** and paste your code
4. **Run AI analysis** to get insights from all 5 agents
5. **Create a PR** with suggested fixes (optional)
6. **Invite team members** from team settings

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Sign in
- `POST /api/auth/logout` - Sign out

### User
- `GET /api/user/me` - Get current user and teams

### Teams
- `GET /api/teams` - List user's teams
- `POST /api/teams` - Create new team

### Debug Sessions
- `GET /api/debug-sessions?teamId=` - List team sessions
- `POST /api/debug-sessions` - Create new session
- `GET /api/debug-sessions/[id]` - Get session details
- `PATCH /api/debug-sessions/[id]` - Update session

### AI Analysis
- `POST /api/ai/analyze` - Run AI analysis on code

### GitHub
- `GET /api/github/search?q=` - Search repositories
- `POST /api/github/create-pr` - Create pull request

## AI Analysis System

The AI analysis system uses pattern-matching and heuristic-based analysis to provide insights:

### Bug Finder
- Detects common patterns (var vs const/let)
- Identifies potential null/undefined references
- Finds async/await issues
- Checks for missing error handling

### Code Explainer
- Summarizes code purpose and structure
- Identifies database operations
- Detects validation logic
- Counts functions and complexity

### Fixer
- Suggests modern JavaScript patterns
- Recommends error handling improvements
- Provides code snippets for fixes
- Prioritizes critical issues

### Tester
- Analyzes test coverage gaps
- Suggests test frameworks
- Identifies edge cases to cover
- Recommends test structure

### Code Reviewer
- Checks code quality
- Identifies performance issues
- Reviews documentation
- Suggests refactoring opportunities

## Data Storage

The application uses JSON file-based storage in the `/data` directory:

```
/data
  users.json - User accounts
  teams.json - Team information
  teamMembers.json - Team membership
  sessions.json - User sessions
  debugSessions.json - Debug session history
  pullRequests.json - Pull request records
  auditLogs.json - Team activity logs
```

## Security Features

- **Password Hashing**: PBKDF2 with salt
- **Session Tokens**: Secure random tokens with expiration
- **HTTP-only Cookies**: Protected from XSS attacks
- **CSRF Protection**: Built into Next.js
- **Input Validation**: All endpoints validate input
- **Audit Logging**: Track all team activities

## Keyboard Shortcuts

- `Cmd/Ctrl + S` - Save code
- `Cmd/Ctrl + Enter` - Run AI analysis
- `Cmd/Ctrl + ?` - Show keyboard shortcuts

## Future Enhancements

### Planned Features
- WebSocket integration for true real-time collaboration
- Stripe payment processing for subscriptions
- Upstash Redis for rate limiting
- GitHub OAuth integration
- VS Code extension
- Slack notifications
- Advanced CI/CD pipeline integration
- Custom AI model fine-tuning
- Code execution sandbox
- Performance profiling tools

### Scalability
- Database migration to PostgreSQL/Supabase
- Redis caching layer
- API rate limiting
- CDN for static assets
- Load balancing

## Performance Optimizations

- Resizable panels for efficient layout management
- Code syntax highlighting with caching
- Lazy loading of AI results
- Optimistic UI updates
- Debounced API calls

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers supported

## Supabase Setup

1. Copy `.env.example` to `.env.local`.
2. Fill in your Supabase keys (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
3. Open Supabase Dashboard -> SQL Editor.
4. Run `supabase/schema.sql` as a single script.

This creates all tables, enums, indexes, triggers, and baseline RLS policies matching the current data model:
- users
- sessions
- teams
- team_members
- debug_sessions
- debug_session_participants
- pull_requests
- audit_logs

## Vercel Deployment

1. Push your latest code to GitHub.
2. In Vercel, import this repository.
3. Add project environment variables in Vercel settings:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `GITHUB_API_KEY`
  - `GITHUB_CLIENT_ID`
  - `GITHUB_CLIENT_SECRET`
  - `SANDBOX_API_URL`
4. In GitHub OAuth App settings, set callback URL to:
  - `https://<your-vercel-domain>/api/auth/github/callback`
5. Deploy.

This project includes `vercel.json` for Next.js deployment defaults.

## Environment Variables

Supabase and integrations:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public anon key
- `SUPABASE_SERVICE_ROLE_KEY` - Server-side service role key
- `GITHUB_API_KEY` - For GitHub integration
- `GITHUB_CLIENT_ID` - GitHub OAuth app client id
- `GITHUB_CLIENT_SECRET` - GitHub OAuth app client secret
- `SANDBOX_API_URL` - Remote isolated code execution endpoint
- `OPENAI_API_KEY` - AI provider key

## Contributing

This is a hackathon project built as a complete end-to-end demonstration of a collaborative debugging platform.

## License

MIT License - See LICENSE file for details

## Support

- Visit `/help` for documentation
- Check keyboard shortcuts with `Cmd/Ctrl + ?`
- Review audit logs for team activity
- Contact support for issues

---

**Built with Next.js, React, and TypeScript**  
*DebugHive - Collaborative Code Debugging Made Easy*
