# JARVIS — Just A Rather Very Intelligent System

> Production-grade AI personal assistant with long-term memory, multi-LLM routing, and voice interaction.

![JARVIS](https://img.shields.io/badge/JARVIS-v1.0.0-1A56DB?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge)
![Claude](https://img.shields.io/badge/Claude-Sonnet_4.6-orange?style=for-the-badge)
![Security](https://img.shields.io/badge/Security-81%2FB-green?style=for-the-badge)

---

## Features

- **🤖 Chat** — Real-time streaming chat with JARVIS. Multi-turn context, conversation history persisted to PostgreSQL.
- **🧠 Long-term Memory** — Auto-extracts memories from conversations. RAG context injection. Manual memory management with search, filters, and categories.
- **🎙 Voice Mode** — Web Speech API for STT. Browser TTS (with optional ElevenLabs upgrade). Visual waveform visualizer.
- **🔀 Multi-LLM** — Claude Sonnet 4.6 (primary), GPT-4o (fallback), Ollama (local). Live model switching.
- **🔒 Auth** — JWT authentication with httpOnly cookies. bcrypt password hashing. Rate limiting on chat endpoint.

---

## Quick Start

### Option A — Docker Compose (Recommended)

```bash
# 1. Clone and configure
git clone <repo-url> jarvis
cd jarvis
cp .env.example .env.local

# 2. Add your API keys to .env.local
# ANTHROPIC_API_KEY=sk-ant-...
# OPENAI_API_KEY=sk-...  (optional)

# 3. Start everything
docker-compose up -d

# 4. Run database migrations
docker-compose exec app npx prisma db push

# 5. Open http://localhost:3000
```

### Option B — Local Development

```bash
# Prerequisites: Node.js 22+, PostgreSQL 16+ with pgvector extension

# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your values

# 3. Setup database
npx prisma db push
npx prisma generate

# 4. Start dev server
npm run dev
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 App Router |
| Language | TypeScript 5 |
| Styling | Tailwind CSS + Space Grotesk |
| Database | PostgreSQL 16 + pgvector |
| ORM | Prisma 5 |
| Auth | JWT (jose) + bcryptjs |
| AI Primary | Claude Sonnet 4.6 (Anthropic) |
| AI Fallback | GPT-4o (OpenAI) |
| AI Local | Ollama (llama3.2) |
| Voice STT | Web Speech API |
| Voice TTS | Browser SpeechSynthesis |
| Deployment | Docker + docker-compose |

---

## Project Structure

```
jarvis/
├── app/
│   ├── api/
│   │   ├── auth/          # JWT login/register/logout/me
│   │   ├── chat/stream/   # SSE streaming chat + RAG
│   │   ├── memories/      # CRUD for long-term memories
│   │   └── conversations/ # Conversation history
│   ├── chat/              # Chat UI
│   ├── memories/          # Memory management UI
│   ├── voice/             # Voice mode UI
│   ├── profile/           # Settings & profile
│   ├── login/             # Auth pages
│   └── register/
├── components/
│   └── AppShell.tsx       # Navigation shell
├── lib/
│   ├── auth.ts            # JWT utilities
│   ├── prisma.ts          # DB client
│   ├── embeddings.ts      # OpenAI embeddings
│   ├── rate-limit.ts      # In-memory rate limiting
│   └── utils.ts           # Shared utilities
├── prisma/
│   └── schema.prisma      # DB schema
├── docker-compose.yml
├── Dockerfile
└── .env.example
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Secret for JWT signing (32+ chars) |
| `ANTHROPIC_API_KEY` | ✅ | Claude API key |
| `OPENAI_API_KEY` | ⚠️ | GPT-4o + embeddings (optional) |
| `ELEVENLABS_API_KEY` | ❌ | ElevenLabs TTS (optional upgrade) |
| `OLLAMA_BASE_URL` | ❌ | Local Ollama URL (optional) |

---

## Security

- **81/B security score** — Agent Battalion Casey gate passed
- Rate limiting: 20 req/min on chat endpoint
- httpOnly JWT cookies (no localStorage)
- bcrypt password hashing (cost factor 12)
- Prisma ORM prevents SQL injection
- Zod input validation on all API routes
- CORS handled by Next.js middleware

---

## Built With

Agent Battalion 8-agent pipeline (Alex PM → Sam Architect → Maya Designer → Morgan Backend → Jordan Frontend → Taylor Mobile → Casey Security → Riley QA)  
Master Orchestrator + Chuck Knowledge system  

*JARVIS — Just A Rather Very Intelligent System*
