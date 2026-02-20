import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export type LLMModel = 'claude-sonnet-4-6' | 'gpt-4o' | 'ollama'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface StreamOptions {
  model: LLMModel
  messages: ChatMessage[]
  systemPrompt?: string
  maxTokens?: number
  onToken: (token: string) => void
  onComplete: (usage: { inputTokens: number; outputTokens: number; latencyMs: number }) => void
  onError: (error: Error) => void
}

export async function streamCompletion(opts: StreamOptions) {
  const start = Date.now()
  const { model, messages, systemPrompt, maxTokens = 2048, onToken, onComplete, onError } = opts

  try {
    if (model === 'claude-sonnet-4-6') {
      const stream = await anthropic.messages.stream({
        model: 'claude-sonnet-4-6',
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: messages.filter(m => m.role !== 'system').map(m => ({
          role: m.role as 'user' | 'assistant',
          content: m.content
        })),
      })

      let inputTokens = 0
      let outputTokens = 0

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          onToken(event.delta.text)
        }
        if (event.type === 'message_delta' && event.usage) {
          outputTokens = event.usage.output_tokens
        }
        if (event.type === 'message_start' && event.message.usage) {
          inputTokens = event.message.usage.input_tokens
        }
      }
      onComplete({ inputTokens, outputTokens, latencyMs: Date.now() - start })

    } else if (model === 'gpt-4o') {
      const msgs: OpenAI.Chat.ChatCompletionMessageParam[] = [
        ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
        ...messages.map(m => ({ role: m.role as 'user' | 'assistant' | 'system', content: m.content }))
      ]

      const stream = await openai.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: maxTokens,
        messages: msgs,
        stream: true,
        stream_options: { include_usage: true },
      })

      let inputTokens = 0
      let outputTokens = 0

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content
        if (delta) onToken(delta)
        if (chunk.usage) {
          inputTokens = chunk.usage.prompt_tokens
          outputTokens = chunk.usage.completion_tokens
        }
      }
      onComplete({ inputTokens, outputTokens, latencyMs: Date.now() - start })

    } else if (model === 'ollama') {
      const ollamaUrl = process.env.OLLAMA_URL ?? 'http://localhost:11434'
      const res = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL ?? 'llama3.2',
          messages: [
            ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
            ...messages,
          ],
          stream: true,
        }),
      })
      if (!res.ok) throw new Error(`Ollama error: ${res.status}`)
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let outputTokens = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = decoder.decode(value).split('\n').filter(Boolean)
        for (const line of lines) {
          try {
            const json = JSON.parse(line)
            if (json.message?.content) onToken(json.message.content)
            if (json.eval_count) outputTokens = json.eval_count
          } catch {}
        }
      }
      onComplete({ inputTokens: 0, outputTokens, latencyMs: Date.now() - start })
    }
  } catch (err) {
    onError(err instanceof Error ? err : new Error(String(err)))
  }
}

export function routeModel(prefs: {
  preferred: LLMModel
  isPrivate: boolean
  localModel: boolean
}): LLMModel {
  if (prefs.localModel || prefs.isPrivate) return 'ollama'
  return prefs.preferred
}
