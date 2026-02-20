import { NextRequest } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth/session'

const MODELS = [
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', provider: 'Anthropic', status: 'available', contextWindow: 200000 },
  { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI', status: 'available', contextWindow: 128000 },
  { id: 'ollama', name: 'Ollama Local', provider: 'Local', status: 'check', contextWindow: null },
]

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  // Check Ollama availability
  const models = await Promise.all(MODELS.map(async m => {
    if (m.id === 'ollama') {
      try {
        const res = await fetch(`${process.env.OLLAMA_URL ?? 'http://localhost:11434'}/api/tags`, { signal: AbortSignal.timeout(2000) })
        return { ...m, status: res.ok ? 'available' : 'unavailable' }
      } catch { return { ...m, status: 'unavailable' } }
    }
    return m
  }))

  return Response.json({ models })
}
