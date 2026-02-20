'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useChat } from '@/hooks/useChat';
import MessageBubble from '@/components/chat/MessageBubble';
import TypingIndicator from '@/components/chat/TypingIndicator';
import ChatInput from '@/components/chat/ChatInput';

const SUGGESTIONS = [
  'What's on my plate today?',
  'Summarize my recent work context',
  'Help me draft a message to my team',
  'What did we discuss last time?',
];

export default function ChatPage() {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, isStreaming, memoryCount, sendMessage, stopStreaming, conversationId } = useChat({
    onConversationCreated: (id) => router.replace(`/chat/${id}`, { scroll: false }),
  });

  const [showRAGBanner, setShowRAGBanner] = useState(false);

  useEffect(() => {
    if (memoryCount > 0) {
      setShowRAGBanner(true);
      const t = setTimeout(() => setShowRAGBanner(false), 4000);
      return () => clearTimeout(t);
    }
  }, [memoryCount]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-gray-100 flex-shrink-0">
        <h1 className="font-semibold text-gray-900 text-sm">New Chat</h1>
        <div className="badge badge-blue flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          Claude 4.6
        </div>
      </div>

      {/* RAG banner */}
      {showRAGBanner && (
        <div className="mx-4 mt-2 px-3 py-2 rounded-xl bg-[#EFF3FF] border border-blue-100 text-xs text-[#1A56DB] font-medium flex items-center gap-2 animate-slide-down">
          <span>↗</span>
          {memoryCount} {memoryCount === 1 ? 'memory' : 'memories'} loaded · RAG context active
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-1">
        {isEmpty ? (
          <EmptyState onSuggestion={sendMessage} />
        ) : (
          <>
            {messages.map((m) => <MessageBubble key={m.id} message={m} />)}
            {isStreaming && messages[messages.length - 1]?.content === '' && (
              <TypingIndicator />
            )}
          </>
        )}
      </div>

      {/* Input */}
      <ChatInput
        onSend={sendMessage}
        isStreaming={isStreaming}
        onStop={stopStreaming}
        onVoice={() => router.push('/voice')}
      />
    </div>
  );
}

function EmptyState({ onSuggestion }: { onSuggestion: (msg: string) => void }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex flex-col items-center justify-center h-full px-6 pb-8">
      <div className="w-16 h-16 rounded-2xl bg-[#1A56DB] flex items-center justify-center mb-4 shadow-[0_8px_24px_rgba(26,86,219,0.25)]">
        <span className="text-white font-bold text-2xl">J</span>
      </div>
      <h2 className="text-xl font-semibold text-gray-900 mb-1">{greeting}.</h2>
      <p className="text-gray-500 text-sm mb-8">How can I help you today?</p>
      <div className="grid grid-cols-2 gap-2 w-full max-w-md">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSuggestion(s)}
            className="text-left text-xs text-gray-600 bg-gray-50 hover:bg-[#EFF3FF] hover:text-[#1A56DB] border border-gray-200 hover:border-blue-100 rounded-xl p-3 transition-all leading-relaxed"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
