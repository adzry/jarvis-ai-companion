import { prisma } from '@/lib/prisma';
import type { Memory, MemoryCategory } from '@/types';

// Simple cosine similarity for in-memory fallback
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-8);
}

// Get embedding from OpenAI (with fallback)
export async function getEmbedding(text: string): Promise<number[]> {
  try {
    const OpenAI = (await import('openai')).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text.slice(0, 8000),
    });
    return response.data[0].embedding;
  } catch {
    // Return random embedding as fallback for development
    return Array.from({ length: 1536 }, () => Math.random() - 0.5);
  }
}

export async function saveMemory(
  userId: string,
  content: string,
  category: MemoryCategory = 'GENERAL',
  tags: string[] = [],
  source?: string
): Promise<Memory> {
  const embedding = await getEmbedding(content);

  const memory = await prisma.memory.create({
    data: {
      userId,
      content,
      embedding,
      tags,
      category,
      source,
    },
  });

  return memory as unknown as Memory;
}

export async function searchMemories(
  userId: string,
  query: string,
  topK: number = 6,
  category?: MemoryCategory
): Promise<Array<Memory & { score: number }>> {
  const queryEmbedding = await getEmbedding(query);

  // Fetch recent memories for this user
  const memories = await prisma.memory.findMany({
    where: {
      userId,
      ...(category ? { category } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 200, // limit search space
  });

  // Score by cosine similarity
  const scored = memories
    .map((m) => ({
      ...m,
      score: m.embedding.length > 0 ? cosineSimilarity(queryEmbedding, m.embedding) : 0,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored as unknown as Array<Memory & { score: number }>;
}

export function buildRAGContext(memories: Array<Memory & { score: number }>): string {
  if (memories.length === 0) return '';
  const relevant = memories.filter((m) => m.score > 0.3);
  if (relevant.length === 0) return '';

  return `\n\n[MEMORY CONTEXT — ${relevant.length} relevant memories loaded]\n${relevant
    .map((m, i) => `${i + 1}. [${m.category}] ${m.content}`)
    .join('\n')}\n[END MEMORY CONTEXT]\n`;
}

export async function extractAndSaveMemory(
  userId: string,
  userMessage: string,
  assistantResponse: string
): Promise<void> {
  // Simple heuristic: save if message contains personal/important info
  const combined = `User said: ${userMessage}\nJARVIS responded: ${assistantResponse}`;
  const importantPatterns = [
    /\b(my name is|i am|i work|i live|i prefer|i like|i hate|remember that|important|deadline|meeting)\b/i,
    /\b(project|task|goal|plan|schedule|budget|team|client)\b/i,
  ];

  const isImportant = importantPatterns.some((p) => p.test(userMessage));
  if (!isImportant) return;

  // Detect category
  let category: MemoryCategory = 'GENERAL';
  if (/\b(work|project|meeting|deadline|client|team|task)\b/i.test(userMessage)) {
    category = 'WORK';
  } else if (/\b(i|my|me|personal|family|friend)\b/i.test(userMessage)) {
    category = 'PERSONAL';
  } else if (/\b(code|tech|api|database|system|architecture)\b/i.test(userMessage)) {
    category = 'TECHNICAL';
  }

  const tags = extractTags(userMessage);
  await saveMemory(userId, userMessage.slice(0, 500), category, tags, 'chat');
}

function extractTags(text: string): string[] {
  const tags: string[] = [];
  const patterns: [RegExp, string][] = [
    [/\b(work|job|career)\b/i, 'work'],
    [/\b(project|task)\b/i, 'project'],
    [/\b(meeting|standup|sync)\b/i, 'meeting'],
    [/\b(code|programming|dev)\b/i, 'technical'],
    [/\b(personal|family|life)\b/i, 'personal'],
  ];
  for (const [pattern, tag] of patterns) {
    if (pattern.test(text)) tags.push(tag);
  }
  return [...new Set(tags)].slice(0, 5);
}
