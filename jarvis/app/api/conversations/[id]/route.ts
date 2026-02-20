import { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ok, unauthorized, notFound, forbidden, serverError } from '@/lib/api-response';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();
  const { id } = await params;

  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: 'asc' }, take: 100 },
      },
    });

    if (!conversation) return notFound('Conversation');
    if (conversation.userId !== session.user.id) return forbidden();

    return ok(conversation);
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();
  const { id } = await params;

  try {
    const body = await req.json();
    const conv = await prisma.conversation.findUnique({ where: { id } });
    if (!conv) return notFound('Conversation');
    if (conv.userId !== session.user.id) return forbidden();

    const updated = await prisma.conversation.update({
      where: { id },
      data: { title: body.title?.trim().slice(0, 200) },
    });

    return ok(updated);
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();
  const { id } = await params;

  try {
    const conv = await prisma.conversation.findUnique({ where: { id } });
    if (!conv) return notFound('Conversation');
    if (conv.userId !== session.user.id) return forbidden();

    // Soft delete
    await prisma.conversation.update({ where: { id }, data: { deleted: true } });
    return ok({ deleted: true });
  } catch (err) {
    return serverError(err);
  }
}
