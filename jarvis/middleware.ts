import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth/session'

const PUBLIC_ROUTES = ['/login', '/register', '/api/auth/login', '/api/auth/register']

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Allow public routes and static files
  if (PUBLIC_ROUTES.some(r => pathname.startsWith(r)) || pathname.startsWith('/_next') || pathname.startsWith('/favicon')) {
    return NextResponse.next()
  }

  const token = req.cookies.get('jarvis_session')?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url))

  const session = await verifySession(token)
  if (!session) {
    const res = NextResponse.redirect(new URL('/login', req.url))
    res.cookies.delete('jarvis_session')
    return res
  }

  return NextResponse.next()
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
