import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import type { LLMModel } from '@/types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamChunk {
  token: string;
  done: boolean;
  usage?: { inputTokens: number; outputTokens: number };
  latencyMs?: number;
}

const JARVIS_SYSTEM_PROMPT = `You are JARVIS, an intelligent AI companion. You are direct, insightful, and proactive. 
You remember context from previous conversations and adapt to the user's communication style.
When you have memory context provided, you naturally reference it without explicitly announcing it.
Be concise but thorough. Format responses with markdown when appropriate.
Current date: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;

export async function* streamLLM(
  messages: LLMMessage[],
  model: LLMModel,
  systemPrompt?: string
): AsyncGenerator<StreamChunk> {
  const system = systemPrompt ?? JARVIS_SYSTEM_PROMPT;
  const start = Date.now();

  if (model === 'CLAUDE_SONNET_46') {
    const userMessages = messages.filter((m) => m.role !== 'system');
    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system,
      messages: userMessages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield { token: event.delta.text, done: false };
      }
      if (event.type === 'message_stop') {
        const finalMsg = await stream.finalMessage();
        yield {
          token: '',
          done: true,
          usage: {
            inputTokens: finalMsg.usage.input_tokens,
            outputTokens: finalMsg.usage.output_tokens,
          },
          latencyMs: Date.now() - start,
        };
      }
    }
    return;
  }

  if (model === 'GPT_4O') {
    const allMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: system },
      ...messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
    ];

    const stream = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: allMessages,
      stream: true,
      stream_options: { include_usage: true },
    });

    let usage = { inputTokens: 0, outputTokens: 0 };
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield { token: delta, done: false };
      if (chunk.usage) {
        usage = {
          inputTokens: chunk.usage.prompt_tokens,
          outputTokens: chunk.usage.completion_tokens,
        };
      }
      if (chunk.choices[0]?.finish_reason === 'stop') {
        yield { token: '', done: true, usage, latencyMs: Date.now() - start };
      }
    }
    return;
  }

  // OLLAMA_LOCAL
  const ollamaUrl = process.env.OLLAMA_URL ?? 'http://localhost:11434';
  const response = await fetch(`${ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL ?? 'llama3.2',
      messages: [{ role: 'system', content: system }, ...messages],
      stream: true,
    }),
  });

  if (!response.body) throw new Error('No response body from Ollama');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value);
    for (const line of text.split('\n').filter(Boolean)) {
      try {
        const parsed = JSON.parse(line);
        if (parsed.message?.content) {
          yield { token: parsed.message.content, done: false };
        }
        if (parsed.done) {
          yield { token: '', done: true, latencyMs: Date.now() - start };
        }
      } catch {
        // ignore parse errors
      }
    }
  }
}

export function getModelDisplayName(model: LLMModel): string {
  const names: Record<LLMModel, string> = {
    CLAUDE_SONNET_46: 'Claude 4.6',
    GPT_4O: 'GPT-4o',
    OLLAMA_LOCAL: 'Local',
  };
  return names[model];
}
