import { NextRequest } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { storeMemoryWithEmbedding, searchMemories } from '@/lib/ai/embeddings'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const { searchParams } = new URL(req.url)
  const query = searchParams.get('q')
  const category = searchParams.get('category') ?? undefined
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = 20

  if (query) {
    const results = await searchMemories(session.userId, query, 20, category)
    return Response.json({ memories: results, total: results.length })
  }

  const where = { userId: session.userId, isDeleted: false, ...(category ? { category: category as any } : {}) }
  const [memories, total] = await Promise.all([
    prisma.memory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.memory.count({ where }),
  ])

  return Response.json({ memories, total, page, pages: Math.ceil(total / limit) })
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const { content, category, tags } = await req.json()
  if (!content) return Response.json({ error: 'content required' }, { status: 400 })

  const id = await storeMemoryWithEmbedding(session.userId, content, category ?? 'GENERAL', tags ?? [])
  return Response.json({ id }, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const { id } = await req.json()
  await prisma.memory.updateMany({
    where: { id, userId: session.userId },
    data: { isDeleted: true },
  })
  return Response.json({ success: true })
}
