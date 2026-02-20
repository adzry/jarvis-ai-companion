import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ConversationView from '@/components/chat/ConversationView';
import type { Metadata } from 'next';

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const conv = await prisma.conversation.findUnique({ where: { id }, select: { title: true } });
  return { title: conv?.title ?? 'Conversation' };
}

export default async function ConversationPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const { id } = await params;
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: 'asc' }, take: 100 } },
  });

  if (!conversation || conversation.userId !== session.user.id || conversation.deleted) {
    notFound();
  }

  return <ConversationView conversation={conversation} />;
}
