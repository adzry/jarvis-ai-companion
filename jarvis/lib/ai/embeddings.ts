import OpenAI from 'openai'
import { prisma } from '@/lib/db'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function embedText(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.slice(0, 8000),
  })
  return response.data[0].embedding
}

export async function storeMemoryWithEmbedding(
  userId: string,
  content: string,
  category: string = 'GENERAL',
  tags: string[] = []
): Promise<string> {
  const embedding = await embedText(content)
  
  const memory = await prisma.memory.create({
    data: { userId, content, category: category as any, tags },
  })

  // Store embedding via raw SQL (pgvector)
  await prisma.$executeRaw`
    UPDATE memories 
    SET embedding = ${`[${embedding.join(',')}]`}::vector
    WHERE id = ${memory.id}
  `

  return memory.id
}

export async function searchMemories(
  userId: string,
  query: string,
  limit: number = 8,
  category?: string
): Promise<Array<{ id: string; content: string; category: string; tags: string[]; similarity: number }>> {
  const embedding = await embedText(query)
  const vectorStr = `[${embedding.join(',')}]`

  const results = await prisma.$queryRaw<Array<{
    id: string; content: string; category: string; tags: string[]; similarity: number
  }>>`
    SELECT id, content, category::TEXT, tags,
      1 - (embedding <=> ${vectorStr}::vector) AS similarity
    FROM memories
    WHERE user_id = ${userId}
      AND is_deleted = false
      AND embedding IS NOT NULL
      ${category ? prisma.$queryRaw`AND category::TEXT = ${category}` : prisma.$queryRaw``}
    ORDER BY embedding <=> ${vectorStr}::vector
    LIMIT ${limit}
  `

  return results
}

export async function consolidateMemories(
  userId: string,
  conversationContent: string
): Promise<void> {
  // Extract key facts to remember from conversation
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic()
  
  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `Extract 2-3 important facts or preferences from this conversation worth remembering long-term. 
Return as JSON array: [{"content": "fact", "category": "WORK|PERSONAL|TECHNICAL|GENERAL", "tags": ["tag1"]}]
Only include genuinely useful persistent facts. Return [] if nothing important.

Conversation:
${conversationContent.slice(0, 4000)}`,
    }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '[]'
  try {
    const memories = JSON.parse(text.match(/\[.*\]/s)?.[0] ?? '[]')
    for (const mem of memories) {
      await storeMemoryWithEmbedding(userId, mem.content, mem.category, mem.tags ?? [])
    }
  } catch {}
}
