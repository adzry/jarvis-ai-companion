'use client';

import { cn, formatRelativeTime } from '@/lib/utils';
import type { ChatMessage } from '@/types';

interface Props {
  message: ChatMessage;
}

export default function MessageBubble({ message }: Props) {
  const isUser = message.role === 'USER';

  if (isUser) {
    return (
      <div className="flex justify-end px-4 py-1 animate-fade-up">
        <div className="bubble-user px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col px-4 py-1 animate-fade-up">
      <div className="flex items-start gap-3">
        {/* JARVIS avatar */}
        <div className="w-7 h-7 rounded-lg bg-[#1A56DB] flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-white font-bold text-xs">J</span>
        </div>
        <div className="flex-1 min-w-0">
          <div
            className={cn(
              'bubble-jarvis px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
              message.isStreaming && 'streaming-cursor'
            )}
          >
            {message.content || (message.isStreaming ? '' : '…')}
          </div>
          {/* Meta */}
          {!message.isStreaming && (
            <div className="flex items-center gap-2 mt-1.5 ml-1">
              <span className="text-2xs text-gray-400">JARVIS</span>
              {message.latencyMs && message.latencyMs > 0 && (
                <>
                  <span className="text-2xs text-gray-300">·</span>
                  <span className="text-2xs text-gray-400">{(message.latencyMs / 1000).toFixed(1)}s</span>
                </>
              )}
              {message.ragChunks && message.ragChunks > 0 && (
                <>
                  <span className="text-2xs text-gray-300">·</span>
                  <span className="text-2xs text-[#1A56DB]">↗ {message.ragChunks} memories</span>
                </>
              )}
              <span className="text-2xs text-gray-300">·</span>
              <span className="text-2xs text-gray-400">{formatRelativeTime(message.createdAt)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
