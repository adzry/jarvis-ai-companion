'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useChat } from '@/hooks/useChat';
import MessageBubble from '@/components/chat/MessageBubble';
import TypingIndicator from '@/components/chat/TypingIndicator';
import ChatInput from '@/components/chat/ChatInput';
import type { ChatMessage } from '@/types';

interface Message { id: string; role: string; content: string; tokens: number; ragChunks: number; latencyMs: number; createdAt: Date }
interface Conv { id: string; title: string; model: string; messages: Message[] }

export default function ConversationView({ conversation }: { conversation: Conv }) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showRAGBanner, setShowRAGBanner] = useState(false);

  const initialMessages: ChatMessage[] = conversation.messages.map((m) => ({
    id: m.id,
    role: m.role as 'USER' | 'ASSISTANT',
    content: m.content,
    tokens: m.tokens,
    ragChunks: m.ragChunks,
    latencyMs: m.latencyMs,
    createdAt: new Date(m.createdAt),
  }));

  const { messages, isStreaming, memoryCount, sendMessage, stopStreaming, setMessages } = useChat({
    conversationId: conversation.id,
  });

  useEffect(() => {
    setMessages(initialMessages);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (memoryCount > 0) {
      setShowRAGBanner(true);
      const t = setTimeout(() => setShowRAGBanner(false), 4000);
      return () => clearTimeout(t);
    }
  }, [memoryCount]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 flex items-center justify-between px-4 border-b border-gray-100 flex-shrink-0">
        <h1 className="font-semibold text-gray-900 text-sm truncate pr-4">{conversation.title}</h1>
        <div className="badge badge-blue flex items-center gap-1 flex-shrink-0">
          <Sparkles className="w-3 h-3" />
          Claude 4.6
        </div>
      </div>

      {showRAGBanner && (
        <div className="mx-4 mt-2 px-3 py-2 rounded-xl bg-[#EFF3FF] border border-blue-100 text-xs text-[#1A56DB] font-medium flex items-center gap-2 animate-slide-down">
          <span>↗</span>
          {memoryCount} {memoryCount === 1 ? 'memory' : 'memories'} loaded · RAG context active
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-1">
        {messages.map((m) => <MessageBubble key={m.id} message={m} />)}
        {isStreaming && messages[messages.length - 1]?.content === '' && <TypingIndicator />}
      </div>

      <ChatInput
        onSend={sendMessage}
        isStreaming={isStreaming}
        onStop={stopStreaming}
        onVoice={() => router.push('/voice')}
      />
    </div>
  );
}
