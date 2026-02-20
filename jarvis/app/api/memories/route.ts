import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createSchema = z.object({
  content: z.string().min(1).max(2000),
  category: z.enum(['GENERAL', 'WORK', 'PERSONAL', 'TECHNICAL', 'VOICE_NOTE']).default('GENERAL'),
  tags: z.array(z.string()).default([]),
});

export async function GET(req: NextRequest) {
  let auth;
  try { auth = await requireAuth(req); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);

  const where: any = { userId: auth.userId };
  if (category && category !== 'ALL') where.category = category;
  if (search) where.content = { contains: search, mode: 'insensitive' };

  const [memories, total] = await Promise.all([
    prisma.memory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, content: true, category: true, tags: true, source: true, similarityScore: true, createdAt: true },
    }),
    prisma.memory.count({ where }),
  ]);

  return NextResponse.json({ memories, total, page, hasMore: total > page * limit });
}

export async function POST(req: NextRequest) {
  let auth;
  try { auth = await requireAuth(req); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

  try {
    const body = createSchema.parse(await req.json());
    const memory = await prisma.memory.create({
      data: {
        userId: auth.userId,
        content: body.content,
        category: body.category,
        tags: JSON.stringify(body.tags),
        source: 'manual',
      },
      select: { id: true, content: true, category: true, tags: true, source: true, createdAt: true },
    });
    return NextResponse.json({ memory }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: 'Failed to create memory' }, { status: 500 });
  }
}
