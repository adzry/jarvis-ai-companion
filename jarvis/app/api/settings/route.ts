import { NextRequest } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ok, unauthorized, badRequest, serverError } from '@/lib/api-response';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  try {
    let settings = await prisma.userSettings.findUnique({ where: { userId: session.user.id } });
    if (!settings) {
      settings = await prisma.userSettings.create({ data: { userId: session.user.id } });
    }
    return ok(settings);
  } catch (err) {
    return serverError(err);
  }
}

const schema = z.object({
  activeModel: z.enum(['CLAUDE_SONNET_46', 'GPT_4O', 'OLLAMA_LOCAL']).optional(),
  voiceEnabled: z.boolean().optional(),
  voiceId: z.string().max(50).optional(),
  theme: z.string().max(20).optional(),
  curiosity: z.number().int().min(0).max(100).optional(),
  empathy: z.number().int().min(0).max(100).optional(),
  proactivity: z.number().int().min(0).max(100).optional(),
  directness: z.number().int().min(0).max(100).optional(),
  systemPrompt: z.string().max(2000).nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return badRequest('Invalid input');

    const settings = await prisma.userSettings.upsert({
      where: { userId: session.user.id },
      update: parsed.data,
      create: { userId: session.user.id, ...parsed.data },
    });

    return ok(settings);
  } catch (err) {
    return serverError(err);
  }
}
