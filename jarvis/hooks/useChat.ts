'use client';

import { useState, useCallback, useRef } from 'react';
import type { ChatMessage, LLMModel } from '@/types';
import { nanoid } from 'nanoid';

interface UseChatOptions {
  conversationId?: string;
  onConversationCreated?: (id: string) => void;
}

export function useChat(options: UseChatOptions = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [memoryCount, setMemoryCount] = useState(0);
  const [conversationId, setConversationId] = useState(options.conversationId);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string, model?: LLMModel) => {
      if (isStreaming || !content.trim()) return;

      const userMsg: ChatMessage = {
        id: nanoid(),
        role: 'USER',
        content,
        createdAt: new Date(),
      };

      const assistantId = nanoid();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'ASSISTANT',
        content: '',
        createdAt: new Date(),
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsStreaming(true);

      abortRef.current = new AbortController();

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: content, conversationId, model }),
          signal: abortRef.current.signal,
        });

        if (!res.ok) throw new Error('Chat request failed');
        if (!res.body) throw new Error('No response body');

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            try {
              const event = JSON.parse(line.slice(6));

              if (event.type === 'meta') {
                if (event.conversationId && !conversationId) {
                  setConversationId(event.conversationId);
                  options.onConversationCreated?.(event.conversationId);
                }
                if (event.memoryCount > 0) setMemoryCount(event.memoryCount);
              }

              if (event.type === 'token') {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: m.content + event.token } : m
                  )
                );
              }

              if (event.type === 'done') {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, isStreaming: false, tokens: event.tokens, latencyMs: event.latencyMs }
                      : m
                  )
                );
              }
            } catch {
              // ignore parse errors
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: 'Sorry, something went wrong. Please try again.', isStreaming: false }
                : m
            )
          );
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, conversationId, options]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setMemoryCount(0);
    setConversationId(undefined);
  }, []);

  return {
    messages,
    isStreaming,
    memoryCount,
    conversationId,
    sendMessage,
    stopStreaming,
    clearMessages,
    setMessages,
  };
}
