'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Mic, Paperclip, Bot, User, AlertCircle, ChevronDown, Plus } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  model?: string
  tokensUsed?: number
  latencyMs?: number
  memoriesUsed?: number
  createdAt?: string
}

interface Conversation {
  id: string
  title: string
  updatedAt: string
  _count?: { messages: number }
}

interface ChatViewProps { userId: string }

function renderMarkdown(text: string): string {
  return text
    .replace(/```(\w+)?\n?([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>(\n|$))+/g, '<ul>$&</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hupol]|<pre)(.+)$/gm, '<p>$1</p>')
}

export function ChatView({ userId }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [memoriesLoaded, setMemoriesLoaded] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    loadConversations()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadConversations = async () => {
    const res = await fetch('/api/chat')
    const data = await res.json()
    setConversations(data.conversations ?? [])
  }

  const loadConversation = async (convId: string) => {
    const res = await fetch(`/api/chat?conversationId=${convId}`)
    const data = await res.json()
    setMessages(data.messages ?? [])
    setActiveConvId(convId)
    setSidebarOpen(false)
  }

  const newConversation = () => {
    setMessages([])
    setActiveConvId(null)
    setMemoriesLoaded(0)
  }

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isStreaming) return
    const userMsg = input.trim()
    setInput('')
    setError(null)
    setIsStreaming(true)

    const tempUserMsg: Message = { id: Date.now().toString(), role: 'user', content: userMsg }
    setMessages(prev => [...prev, tempUserMsg])

    const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: '' }
    setMessages(prev => [...prev, aiMsg])

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: activeConvId, message: userMsg }),
      })

      if (!res.ok) throw new Error('Failed to send message')
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = decoder.decode(value).split('\n').filter(l => l.startsWith('data: '))
        for (const line of lines) {
          const json = JSON.parse(line.slice(6))
          if (json.type === 'meta') {
            if (!activeConvId) { setActiveConvId(json.conversationId); loadConversations() }
            setMemoriesLoaded(json.memoriesUsed ?? 0)
          } else if (json.type === 'token') {
            setMessages(prev => prev.map(m => m.id === aiMsg.id ? { ...m, content: m.content + json.content } : m))
          } else if (json.type === 'done') {
            setMessages(prev => prev.map(m => m.id === aiMsg.id ? {
              ...m, tokensUsed: json.tokensUsed, latencyMs: json.latencyMs
            } : m))
          } else if (json.type === 'error') {
            throw new Error(json.message)
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      setMessages(prev => prev.filter(m => m.id !== aiMsg.id))
    } finally {
      setIsStreaming(false)
    }
  }, [input, isStreaming, activeConvId])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Conversation Sidebar (desktop) */}
      <div className="hidden lg:flex flex-col w-60 border-r border-[#e5e7eb] bg-[#f8f9fa] overflow-hidden">
        <div className="p-3 border-b border-[#e5e7eb]">
          <button onClick={newConversation} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1a56db] text-white text-sm font-medium hover:bg-[#1647c0] transition-colors">
            <Plus size={14} /> New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-hide p-2 space-y-1">
          {conversations.map(conv => (
            <button key={conv.id} onClick={() => loadConversation(conv.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${activeConvId === conv.id ? 'bg-[#eff3ff] text-[#1a56db]' : 'text-[#374151] hover:bg-white'}`}>
              <div className="truncate font-medium">{conv.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-[#e5e7eb]">
          <div className="w-8 h-8 rounded-full bg-[#1a56db] flex items-center justify-center">
            <span className="text-white font-bold text-sm">J</span>
          </div>
          <div className="flex-1">
            <div className="font-semibold text-[#111827] text-sm">JARVIS</div>
            <div className="text-xs text-green-500">● Online</div>
          </div>
          <span className="px-2 py-0.5 bg-[#eff3ff] text-[#1a56db] text-xs font-medium rounded-full">Claude 4.6</span>
          <button onClick={newConversation} className="p-1.5 hover:bg-[#f8f9fa] rounded-lg text-[#6b7280]">
            <Plus size={16} />
          </button>
        </div>

        {/* Memory Banner */}
        {memoriesLoaded > 0 && (
          <div className="px-4 py-2 bg-[#eff3ff] border-b border-[#dbe6ff] text-xs text-[#1a56db] flex items-center gap-2 animate-fade-in">
            <Brain size={12} />
            {memoriesLoaded} memories loaded · RAG context active
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-4 py-4 space-y-4 pb-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4 pb-20">
              <div className="w-16 h-16 rounded-2xl bg-[#eff3ff] flex items-center justify-center">
                <Bot size={28} className="text-[#1a56db]" />
              </div>
              <div>
                <h3 className="font-semibold text-[#111827] mb-1">Good day. I'm JARVIS.</h3>
                <p className="text-sm text-[#6b7280]">Your personal AI companion. How can I assist you?</p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center max-w-xs">
                {['Help me prepare for standup', 'What should I prioritize today?', 'Draft an email for me'].map(s => (
                  <button key={s} onClick={() => { setInput(s); inputRef.current?.focus() }}
                    className="px-3 py-1.5 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#374151] hover:border-[#1a56db] hover:text-[#1a56db] transition-colors shadow-xs">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-[#1a56db] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white text-xs font-bold">J</span>
                </div>
              )}
              <div className={`max-w-[78%] ${msg.role === 'user' ? 'flex flex-col items-end' : ''}`}>
                <div className={`px-3.5 py-2.5 text-sm ${msg.role === 'user' ? 'bubble-user text-white' : 'bubble-ai text-[#111827]'}`}>
                  {msg.role === 'assistant' ? (
                    <div className="ai-content" dangerouslySetInnerHTML={{ __html: msg.content ? renderMarkdown(msg.content) : '<span class="flex gap-1 py-1"><span class="w-2 h-2 bg-[#1a56db] rounded-full animate-[bounceDot_1.2s_ease-in-out_infinite]"></span><span class="w-2 h-2 bg-[#1a56db] rounded-full animate-[bounceDot_1.2s_ease-in-out_0.15s_infinite]"></span><span class="w-2 h-2 bg-[#1a56db] rounded-full animate-[bounceDot_1.2s_ease-in-out_0.3s_infinite]"></span></span>' }} />
                  ) : msg.content}
                </div>
                {msg.role === 'assistant' && msg.latencyMs && (
                  <div className="text-[10px] text-[#9ca3af] mt-1 px-1">
                    JARVIS · {(msg.latencyMs / 1000).toFixed(1)}s · {msg.memoriesUsed ?? 0} memories
                  </div>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-[#e5e7eb] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User size={14} className="text-[#6b7280]" />
                </div>
              )}
            </div>
          ))}
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
              <AlertCircle size={14} />{error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-3 bg-white border-t border-[#e5e7eb] mb-16 md:mb-0">
          <div className="flex items-end gap-2 px-3 py-2 border border-[#e5e7eb] rounded-2xl bg-white shadow-xs focus-within:border-[#1a56db] focus-within:shadow-sm transition-all">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message JARVIS..."
              rows={1}
              className="flex-1 resize-none outline-none text-sm text-[#111827] placeholder-[#9ca3af] py-1 max-h-32 bg-transparent"
              style={{ height: 'auto' }}
              onInput={e => { const t = e.currentTarget; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' }}
              disabled={isStreaming}
            />
            <button onClick={() => window.location.href = '/voice'}
              className="p-1.5 rounded-lg text-[#9ca3af] hover:text-[#1a56db] hover:bg-[#eff3ff] transition-colors">
              <Mic size={16} />
            </button>
            <button onClick={sendMessage} disabled={!input.trim() || isStreaming}
              className="w-8 h-8 rounded-xl bg-[#1a56db] hover:bg-[#1647c0] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-95">
              <Send size={14} className="text-white" />
            </button>
          </div>
          <p className="text-[10px] text-[#9ca3af] text-center mt-2">Press Enter to send · Shift+Enter for newline</p>
        </div>
      </div>
    </div>
  )
}

function Brain({ size = 16, className = '' }: { size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.46 2.5 2.5 0 0 1-1.526-4.95 2.5 2.5 0 0 1 .34-4.898A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.46 2.5 2.5 0 0 0 1.526-4.95 2.5 2.5 0 0 0-.34-4.898A2.5 2.5 0 0 0 14.5 2Z"/></svg>
}
