import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  let auth;
  try { auth = await requireAuth(req); } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

  const conv = await prisma.conversation.findFirst({
    where: { id: params.id, userId: auth.userId },
  });
  if (!conv) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });

  const messages = await prisma.message.findMany({
    where: { conversationId: params.id },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ messages, conversation: conv });
}
