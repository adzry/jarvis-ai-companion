import { NextRequest } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { ok, unauthorized, badRequest, serverError } from '@/lib/api-response';
import { searchMemories } from '@/lib/memory';

const schema = z.object({
  query: z.string().min(1).max(500),
  topK: z.number().int().min(1).max(20).optional().default(6),
  category: z.enum(['WORK', 'PERSONAL', 'VOICE', 'TECHNICAL', 'GENERAL']).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return badRequest('Invalid input');

    const results = await searchMemories(
      session.user.id,
      parsed.data.query,
      parsed.data.topK,
      parsed.data.category
    );

    return ok({ results });
  } catch (err) {
    return serverError(err);
  }
}
