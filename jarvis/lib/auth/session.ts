import { prisma } from '@/lib/db'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import { SignJWT, jwtVerify } from 'jose'
import { nanoid } from 'nanoid'

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? 'jarvis-dev-secret-change-in-production'
)

export interface SessionPayload {
  userId: string
  email: string
  sessionId: string
}

export async function createSession(userId: string, email: string) {
  const sessionId = nanoid()
  const token = await new SignJWT({ userId, email, sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  await prisma.session.create({ data: { userId, token, expiresAt } })
  return { token, expiresAt }
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET)
    const session = await prisma.session.findUnique({ where: { token } })
    if (!session || session.expiresAt < new Date()) return null
    return payload as unknown as SessionPayload
  } catch { return null }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('jarvis_session')?.value
  if (!token) return null
  return verifySession(token)
}

export async function getSessionFromRequest(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get('jarvis_session')?.value
  if (!token) return null
  return verifySession(token)
}

export async function deleteSession(token: string) {
  await prisma.session.deleteMany({ where: { token } }).catch(() => {})
}
