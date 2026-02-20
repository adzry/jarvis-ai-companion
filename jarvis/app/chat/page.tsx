'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';

type Role = 'user' | 'assistant';
interface Message {
  id: string;
  role: Role;
  content: string;
  model?: string;
  latencyMs?: number;
  memoriesRecalled?: number;
  streaming?: boolean;
}
interface Conversation {
  id: string;
  title: string;
  model: string;
  updatedAt: string;
}

const MODELS = [
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet' },
  { id: 'gpt-4o', label: 'GPT-4o' },
  { id: 'ollama', label: 'Ollama' },
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState('claude-sonnet-4-6');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [memoriesLoaded, setMemoriesLoaded] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/conversations').then(r => r.json()).then(d => setConversations(d.conversations || []));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput('');
    setIsStreaming(true);
    const userMsgId = Date.now().toString();
    const assistantMsgId = (Date.now() + 1).toString();
    setMessages(prev => [
      ...prev,
      { id: userMsgId, role: 'user', content: text },
      { id: assistantMsgId, role: 'assistant', content: '', model, streaming: true },
    ]);
    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, conversationId, model }),
      });
      if (!res.ok) throw new Error('Chat failed');
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let buffer = '';
      let latencyMs: number | undefined;
      let memoriesRecalled = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += dec.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'meta') {
              if (data.conversationId) setConversationId(data.conversationId);
              if (data.memoriesRecalled) { memoriesRecalled = data.memoriesRecalled; setMemoriesLoaded(data.memoriesRecalled); }
            } else if (data.type === 'token') {
              setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: m.content + data.text } : m));
            } else if (data.type === 'done') {
              latencyMs = data.latencyMs;
              fetch('/api/conversations').then(r => r.json()).then(d => setConversations(d.conversations || []));
            }
          } catch {}
        }
      }
      setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, streaming: false, latencyMs, memoriesRecalled } : m));
    } catch {
      setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: 'Something went wrong. Please try again.', streaming: false } : m));
    } finally { setIsStreaming(false); }
  }, [input, isStreaming, conversationId, model]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const loadConversation = async (id: string) => {
    setConversationId(id);
    setSidebarOpen(false);
    const res = await fetch(`/api/conversations/${id}/messages`);
    const data = await res.json();
    setMessages(data.messages?.map((m: any) => ({
      id: m.id, role: m.role, content: m.content, model: m.model, latencyMs: m.latencyMs, memoriesRecalled: m.memoriesRecalled,
    })) || []);
  };

  return (
    <AppShell>
      <div className="flex flex-1 h-[calc(100vh)] overflow-hidden">
        {/* Conversation sidebar */}
        <div className={`${sidebarOpen ? 'flex' : 'hidden'} md:flex flex-col w-60 border-r border-white/5 overflow-y-auto absolute md:relative inset-0 z-10 md:z-auto bg-[#0A0A0F]`}>
          <div className="p-3 border-b border-white/5 flex items-center justify-between">
            <span className="text-xs text-[#9B9BAA] font-medium">Conversations</span>
            <button onClick={() => { setConversationId(undefined); setMessages([]); setSidebarOpen(false); }}
              className="text-xs bg-[#1A56DB] text-white px-2.5 py-1 rounded-lg hover:bg-[#2563EB] transition-colors">
              New
            </button>
          </div>
          <div className="flex-1 p-2 space-y-0.5">
            {conversations.length === 0
              ? <p className="text-[11px] text-[#5C5C70] text-center py-8">No conversations yet</p>
              : conversations.map(conv => (
                  <button key={conv.id} onClick={() => loadConversation(conv.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${conv.id === conversationId ? 'bg-[#1A56DB]/15 text-[#F0F0F5]' : 'text-[#9B9BAA] hover:bg-white/4 hover:text-[#F0F0F5]'}`}>
                    <div className="truncate font-medium">{conv.title}</div>
                    <div className="text-[#5C5C70] mt-0.5 font-mono text-[10px]">{conv.model}</div>
                  </button>
                ))
            }
          </div>
        </div>

        {/* Chat */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="md:hidden text-[#9B9BAA] p-1.5 rounded-lg hover:bg-white/5">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">JARVIS</span>
                  <div className="flex items-center gap-1 bg-[#1A56DB]/10 border border-[#1A56DB]/20 rounded-full px-2 py-0.5">
                    <div className="w-1.5 h-1.5 bg-[#1A56DB] rounded-full animate-pulse" />
                    <span className="text-[10px] text-[#1A56DB] font-mono">{MODELS.find(m => m.id === model)?.label}</span>
                  </div>
                </div>
                {memoriesLoaded > 0 && (
                  <p className="text-[10px] text-[#5C5C70] font-mono">{memoriesLoaded} memories active</p>
                )}
              </div>
            </div>
            <select value={model} onChange={e => setModel(e.target.value)}
              className="text-xs bg-[#111118] border border-white/8 rounded-lg px-3 py-1.5 text-[#9B9BAA] focus:outline-none focus:border-[#1A56DB]">
              {MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 pb-32 md:pb-6">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#1A56DB]/10 border border-[#1A56DB]/20 flex items-center justify-center mb-4">
                  <span className="text-2xl font-bold text-[#1A56DB] font-mono">J</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">Good day. I'm JARVIS.</h3>
                <p className="text-[#9B9BAA] text-sm max-w-xs">I remember our past conversations and learn from every interaction. What can I help you with?</p>
                <div className="mt-8 grid grid-cols-2 gap-2 max-w-xs w-full">
                  {['What can you help me with?', 'Show me what you remember', 'Help me plan my week', 'Summarize my priorities'].map(s => (
                    <button key={s} onClick={() => setInput(s)}
                      className="text-left text-xs p-3 bg-[#111118] border border-white/5 rounded-xl text-[#9B9BAA] hover:border-white/15 hover:text-[#F0F0F5] transition-colors">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-[#1A56DB] flex items-center justify-center flex-shrink-0 mt-1 mr-2">
                    <span className="text-white text-xs font-mono font-bold">J</span>
                  </div>
                )}
                <div className={`max-w-[75%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1A56DB] text-white rounded-tr-sm'
                      : 'bg-[#111118] border border-white/5 text-[#F0F0F5] rounded-tl-sm'
                  }`}>
                    {msg.content || (msg.streaming && (
                      <span className="flex gap-1 items-center h-5">
                        <span className="typing-dot w-1.5 h-1.5 bg-[#1A56DB] rounded-full" />
                        <span className="typing-dot w-1.5 h-1.5 bg-[#1A56DB] rounded-full" />
                        <span className="typing-dot w-1.5 h-1.5 bg-[#1A56DB] rounded-full" />
                      </span>
                    ))}
                    {msg.streaming && msg.content && (
                      <span className="animate-blink ml-0.5 inline-block w-0.5 h-4 bg-[#1A56DB] align-middle" />
                    )}
                  </div>
                  {msg.role === 'assistant' && !msg.streaming && msg.latencyMs && (
                    <p className="text-[10px] text-[#5C5C70] font-mono px-1">
                      {msg.model} · {msg.latencyMs}ms{msg.memoriesRecalled ? ` · ${msg.memoriesRecalled} memories` : ''}
                    </p>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-4 pb-4 pt-2 border-t border-white/5 flex-shrink-0 mb-16 md:mb-0 bg-[#0A0A0F]">
            <div className="flex items-end gap-2 bg-[#111118] border border-white/8 rounded-2xl px-4 py-3 focus-within:border-[#1A56DB]/40 transition-colors">
              <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown}
                placeholder="Message JARVIS..." rows={1}
                className="flex-1 bg-transparent text-sm text-[#F0F0F5] placeholder:text-[#5C5C70] resize-none focus:outline-none max-h-32"
                onInput={e => { const t = e.target as HTMLTextAreaElement; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 128) + 'px'; }}
              />
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <a href="/voice" className="text-[#5C5C70] hover:text-[#9B9BAA] p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                  🎙
                </a>
                <button onClick={sendMessage} disabled={!input.trim() || isStreaming}
                  className="w-8 h-8 bg-[#1A56DB] hover:bg-[#2563EB] disabled:opacity-40 rounded-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                    <line x1="22" y1="2" x2="11" y2="13"/>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                </button>
              </div>
            </div>
            <p className="text-center text-[9px] text-[#5C5C70] mt-1.5">Enter to send · Shift+Enter for newline</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
