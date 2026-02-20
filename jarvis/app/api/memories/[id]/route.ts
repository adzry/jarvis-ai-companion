import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  let auth;
  try { auth = await requireAuth(req); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

  const memory = await prisma.memory.findFirst({
    where: { id: params.id, userId: auth.userId },
  });

  if (!memory) return NextResponse.json({ error: 'Memory not found' }, { status: 404 });

  await prisma.memory.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
