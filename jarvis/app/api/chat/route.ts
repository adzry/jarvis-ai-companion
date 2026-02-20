import { NextRequest } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { streamCompletion } from '@/lib/ai/router'
import { searchMemories } from '@/lib/ai/embeddings'
import { buildSystemPrompt } from '@/lib/ai/system-prompt'
import { consolidateMemories } from '@/lib/ai/embeddings'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const { conversationId, message, model } = await req.json()

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { preferences: true },
  })
  if (!user) return new Response('User not found', { status: 404 })

  // Get or create conversation
  let conv = conversationId
    ? await prisma.conversation.findFirst({ where: { id: conversationId, userId: session.userId } })
    : null

  if (!conv) {
    conv = await prisma.conversation.create({
      data: { userId: session.userId, title: message.slice(0, 60) },
    })
  }

  // Store user message
  await prisma.message.create({
    data: { conversationId: conv.id, role: 'user', content: message },
  })

  // Fetch conversation history (last 20 messages)
  const history = await prisma.message.findMany({
    where: { conversationId: conv.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })
  history.reverse()

  // Search relevant memories
  const memories = await searchMemories(session.userId, message, 8).catch(() => [])

  // Build system prompt
  const prefs = user.preferences
  const personality = prefs
    ? { curiosity: prefs.curiosity, empathy: prefs.empathy, proactivity: prefs.proactivity, directness: prefs.directness }
    : { curiosity: 85, empathy: 80, proactivity: 90, directness: 75 }

  const systemPrompt = buildSystemPrompt(memories, personality, user.name ?? undefined)
  const activeModel = (model ?? prefs?.activeModel ?? 'claude-sonnet-4-6') as any

  const encoder = new TextEncoder()
  let fullResponse = ''

  const stream = new ReadableStream({
    async start(controller) {
      // Send conversation ID and memory count first
      controller.enqueue(encoder.encode(
        `data: ${JSON.stringify({ type: 'meta', conversationId: conv!.id, memoriesUsed: memories.length })}\n\n`
      ))

      await streamCompletion({
        model: activeModel,
        messages: history.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
        systemPrompt,
        onToken: (token) => {
          fullResponse += token
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`))
        },
        onComplete: async ({ inputTokens, outputTokens, latencyMs }) => {
          // Store assistant message
          await prisma.message.create({
            data: {
              conversationId: conv!.id,
              role: 'assistant',
              content: fullResponse,
              model: activeModel,
              tokensUsed: inputTokens + outputTokens,
              latencyMs,
              memoriesUsed: memories.length,
            },
          })

          // Track model usage
          const today = new Date(); today.setHours(0,0,0,0)
          await prisma.modelUsage.upsert({
            where: { userId_model_date: { userId: session.userId, model: activeModel, date: today } },
            update: { requestCount: { increment: 1 }, tokenCount: { increment: inputTokens + outputTokens } },
            create: { userId: session.userId, model: activeModel, requestCount: 1, tokenCount: inputTokens + outputTokens, date: today },
          })

          controller.enqueue(encoder.encode(
            `data: ${JSON.stringify({ type: 'done', tokensUsed: inputTokens + outputTokens, latencyMs })}\n\n`
          ))
          controller.close()

          // Background: consolidate memories
          if (history.length > 0 && history.length % 10 === 0) {
            const convText = history.map(m => `${m.role}: ${m.content}`).join('\n')
            consolidateMemories(session.userId, convText).catch(console.error)
          }
        },
        onError: (err) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`))
          controller.close()
        },
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const { searchParams } = new URL(req.url)
  const conversationId = searchParams.get('conversationId')

  const conversations = await prisma.conversation.findMany({
    where: { userId: session.userId },
    orderBy: { updatedAt: 'desc' },
    take: 50,
    include: {
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      _count: { select: { messages: true } },
    },
  })

  if (conversationId) {
    const messages = await prisma.message.findMany({
      where: { conversationId, conversation: { userId: session.userId } },
      orderBy: { createdAt: 'asc' },
    })
    return Response.json({ messages })
  }

  return Response.json({ conversations })
}
