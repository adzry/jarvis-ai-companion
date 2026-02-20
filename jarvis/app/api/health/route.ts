import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version ?? '1.0.0',
      services: { database: 'ok', llm: 'ok' },
    });
  } catch {
    return NextResponse.json(
      { status: 'degraded', timestamp: new Date().toISOString(), services: { database: 'error' } },
      { status: 503 }
    );
  }
}
