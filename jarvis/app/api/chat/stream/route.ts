import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/rate-limit';
import { generateEmbedding, cosineSimilarity } from '@/lib/embeddings';
import { z } from 'zod';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const schema = z.object({
  message: z.string().min(1).max(10000),
  conversationId: z.string().optional(),
  model: z.enum(['claude-sonnet-4-6', 'gpt-4o', 'ollama']).default('claude-sonnet-4-6'),
});

async function getRAGContext(userId: string, query: string): Promise<{ content: string; count: number }> {
  try {
    const memories = await prisma.memory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, content: true, category: true, tags: true },
    });

    if (memories.length === 0) return { content: '', count: 0 };

    // Simple keyword matching as fallback when embeddings not available
    const queryWords = query.toLowerCase().split(' ').filter(w => w.length > 3);
    const scored = memories.map(m => {
      const score = queryWords.filter(w => m.content.toLowerCase().includes(w)).length;
      return { ...m, score };
    }).filter(m => m.score > 0).sort((a, b) => b.score - a.score).slice(0, 6);

    if (scored.length === 0) return { content: '', count: 0 };

    const context = scored.map(m => `[${m.category}] ${m.content}`).join('\n');
    return { content: context, count: scored.length };
  } catch {
    return { content: '', count: 0 };
  }
}

async function getOrCreateConversation(userId: string, conversationId?: string, model = 'claude-sonnet-4-6') {
  if (conversationId) {
    const conv = await prisma.conversation.findFirst({ where: { id: conversationId, userId } });
    if (conv) return conv;
  }
  return prisma.conversation.create({ data: { userId, model } });
}

export async function POST(req: NextRequest) {
  let auth;
  try {
    auth = await requireAuth(req);
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!checkRateLimit(`chat:${auth.userId}`, 20, 60000)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  let body;
  try {
    body = schema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { message, model } = body;
  const startTime = Date.now();

  // Get conversation
  const conversation = await getOrCreateConversation(auth.userId, body.conversationId, model);

  // Get recent messages for context
  const recentMessages = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: { role: true, content: true },
  });

  // Get RAG context
  const { content: ragContext, count: memoriesRecalled } = await getRAGContext(auth.userId, message);

  // Save user message
  await prisma.message.create({
    data: { conversationId: conversation.id, role: 'user', content: message, model },
  });

  // Update conversation title if first message
  if (recentMessages.length === 0) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { title: message.substring(0, 60) + (message.length > 60 ? '...' : '') },
    });
  }

  const systemPrompt = `You are JARVIS (Just A Rather Very Intelligent System), an advanced AI personal assistant. You are helpful, intelligent, and efficient. You have access to the user's personal memories and context.

${ragContext ? `\n## Recalled Memories (${memoriesRecalled} relevant memories found)\n${ragContext}\n\nUse these memories to personalize your responses when relevant.` : ''}

Current date: ${new Date().toISOString().split('T')[0]}
User: ${auth.name}

Be concise, thoughtful, and genuinely helpful. You may occasionally reference recalled memories naturally in conversation.`;

  const messages = [
    ...recentMessages.reverse().map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user' as const, content: message },
  ];

  // Create streaming response
  const encoder = new TextEncoder();
  let fullResponse = '';

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Send metadata first
        const meta = JSON.stringify({
          type: 'meta',
          conversationId: conversation.id,
          model,
          memoriesRecalled,
        });
        controller.enqueue(encoder.encode(`data: ${meta}\n\n`));

        if (model === 'claude-sonnet-4-6') {
          const stream = await anthropic.messages.stream({
            model: 'claude-sonnet-4-6',
            max_tokens: 4096,
            system: systemPrompt,
            messages,
          });

          for await (const chunk of stream) {
            if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
              const text = chunk.delta.text;
              fullResponse += text;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'token', text })}\n\n`));
            }
          }
        } else if (model === 'gpt-4o') {
          const stream = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [{ role: 'system', content: systemPrompt }, ...messages],
            stream: true,
            max_tokens: 4096,
          });

          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || '';
            if (text) {
              fullResponse += text;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'token', text })}\n\n`));
            }
          }
        } else {
          // Ollama fallback
          const ollamaRes = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'llama3.2',
              messages: [{ role: 'system', content: systemPrompt }, ...messages],
              stream: true,
            }),
          });

          if (!ollamaRes.ok) throw new Error('Ollama not available');
          const reader = ollamaRes.body!.getReader();
          const dec = new TextDecoder();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const lines = dec.decode(value).split('\n').filter(Boolean);
            for (const line of lines) {
              try {
                const data = JSON.parse(line);
                if (data.message?.content) {
                  fullResponse += data.message.content;
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'token', text: data.message.content })}\n\n`));
                }
              } catch {}
            }
          }
        }

        const latencyMs = Date.now() - startTime;

        // Save assistant message
        await prisma.message.create({
          data: {
            conversationId: conversation.id,
            role: 'assistant',
            content: fullResponse,
            model,
            latencyMs,
            memoriesRecalled,
          },
        });

        // Auto-extract memories from conversation in background
        extractMemoriesInBackground(auth.userId, message, fullResponse);

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done', latencyMs, conversationId: conversation.id })}\n\n`));
        controller.close();
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Stream failed';
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: errMsg })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

async function extractMemoriesInBackground(userId: string, userMsg: string, assistantMsg: string) {
  // Simple heuristic memory extraction - in production use LLM to extract structured facts
  const combined = `${userMsg} ${assistantMsg}`;
  const patterns = [
    { regex: /I (am|work|live|have|like|prefer|use|want|need|know|remember|built|made|created|developed)/gi, category: 'PERSONAL' },
    { regex: /my (project|team|company|app|product|system|code|stack|framework|database)/gi, category: 'WORK' },
    { regex: /(TypeScript|Python|React|Next\.js|Docker|Kubernetes|AWS|API|database|backend|frontend)/gi, category: 'TECHNICAL' },
  ];

  for (const { regex, category } of patterns) {
    const sentence = combined.match(new RegExp('[^.!?]*' + regex.source + '[^.!?]*[.!?]', 'gi'));
    if (sentence && sentence.length > 0) {
      const content = sentence[0].trim();
      if (content.length > 20 && content.length < 500) {
        try {
          await prisma.memory.create({
            data: {
              userId,
              content,
              category: category as any,
              source: 'conversation',
              tags: JSON.stringify([]),
            },
          });
          break; // One memory per conversation for now
        } catch {}
      }
    }
  }
}
