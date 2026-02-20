'use client';

import { useState, useRef, useCallback, KeyboardEvent } from 'react';
import { Send, Mic, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import TextareaAutosize from 'react-textarea-autosize';

interface Props {
  onSend: (msg: string) => void;
  isStreaming: boolean;
  onStop: () => void;
  onVoice?: () => void;
  disabled?: boolean;
}

export default function ChatInput({ onSend, isStreaming, onStop, onVoice, disabled }: Props) {
  const [value, setValue] = useState('');

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isStreaming || disabled) return;
    onSend(trimmed);
    setValue('');
  }, [value, isStreaming, disabled, onSend]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="px-4 py-3 border-t border-gray-100 bg-white">
      <div className="flex items-end gap-2 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2 focus-within:border-[#1A56DB] focus-within:bg-white transition-all">
        <TextareaAutosize
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message JARVIS…"
          disabled={disabled}
          minRows={1}
          maxRows={6}
          className="flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 outline-none resize-none py-1.5"
        />
        <div className="flex items-center gap-1.5 pb-1">
          {onVoice && (
            <button
              type="button"
              onClick={onVoice}
              className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-[#1A56DB] hover:bg-[#EFF3FF] transition-colors"
              aria-label="Voice mode"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 hover:bg-gray-300 text-gray-600 transition-colors"
              aria-label="Stop"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={!value.trim() || disabled}
              className={cn(
                'w-8 h-8 flex items-center justify-center rounded-full transition-all',
                value.trim() && !disabled
                  ? 'bg-[#1A56DB] text-white hover:bg-[#1647C0] shadow-[0_2px_8px_rgba(26,86,219,0.3)] hover:shadow-[0_4px_12px_rgba(26,86,219,0.4)] hover:scale-105 active:scale-95'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              )}
              aria-label="Send"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <p className="text-2xs text-gray-400 text-center mt-2">
        JARVIS can make mistakes. Verify important information.
      </p>
    </div>
  );
}
