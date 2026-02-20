import { NextRequest } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth/session'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { preferences: true, _count: { select: { memories: true, conversations: true } } },
  })

  const modelUsage = await prisma.modelUsage.groupBy({
    by: ['model'],
    where: { userId: session.userId },
    _sum: { requestCount: true, tokenCount: true },
  })

  return Response.json({ user, modelUsage })
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return new Response('Unauthorized', { status: 401 })

  const data = await req.json()
  const { name, ...prefData } = data

  if (name) {
    await prisma.user.update({ where: { id: session.userId }, data: { name } })
  }

  const prefs = await prisma.userPreferences.upsert({
    where: { userId: session.userId },
    update: prefData,
    create: { userId: session.userId, ...prefData },
  })

  return Response.json({ preferences: prefs })
}
