'use client'

import { useState, useEffect } from 'react'
import { Search, Plus, Trash2, Tag, X } from 'lucide-react'

interface Memory {
  id: string
  content: string
  category: string
  tags: string[]
  similarity?: number
  createdAt: string
}

const CATEGORY_COLORS: Record<string, string> = {
  WORK: 'border-l-[#1a56db]',
  PERSONAL: 'border-l-purple-400',
  TECHNICAL: 'border-l-green-400',
  VOICE_NOTE: 'border-l-orange-400',
  GENERAL: 'border-l-[#9ca3af]',
}

const CATEGORY_LABELS: Record<string, string> = {
  WORK: 'Work', PERSONAL: 'Personal', TECHNICAL: 'Technical', VOICE_NOTE: 'Voice Note', GENERAL: 'General'
}

export function MemoryView({ userId }: { userId: string }) {
  const [memories, setMemories] = useState<Memory[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newContent, setNewContent] = useState('')
  const [newCategory, setNewCategory] = useState('GENERAL')
  const [newTags, setNewTags] = useState('')

  useEffect(() => { loadMemories() }, [filter])
  
  useEffect(() => {
    const t = setTimeout(() => loadMemories(), 300)
    return () => clearTimeout(t)
  }, [search])

  const loadMemories = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (filter !== 'ALL') params.set('category', filter)
    const res = await fetch(`/api/memory?${params}`)
    const data = await res.json()
    setMemories(data.memories ?? [])
    setTotal(data.total ?? 0)
    setLoading(false)
  }

  const deleteMemory = async (id: string) => {
    await fetch('/api/memory', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    setMemories(prev => prev.filter(m => m.id !== id))
    setTotal(prev => prev - 1)
  }

  const addMemory = async () => {
    if (!newContent.trim()) return
    await fetch('/api/memory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newContent, category: newCategory, tags: newTags.split(',').map(t => t.trim()).filter(Boolean) }),
    })
    setNewContent(''); setNewTags(''); setShowAdd(false)
    loadMemories()
  }

  const cats = ['ALL', 'WORK', 'PERSONAL', 'TECHNICAL', 'VOICE_NOTE', 'GENERAL']

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fa]">
      {/* Header */}
      <div className="px-6 py-4 bg-white border-b border-[#e5e7eb]">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-semibold text-[#111827]">Long-Term Memory</h1>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a56db] text-white text-sm font-medium rounded-lg hover:bg-[#1647c0] transition-colors">
            <Plus size={14} />Add Memory
          </button>
        </div>
        {/* Search */}
        <div className="flex items-center gap-2 px-3 py-2 border border-[#e5e7eb] rounded-xl bg-[#f8f9fa]">
          <Search size={14} className="text-[#9ca3af]" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Semantic search memories..."
            className="flex-1 bg-transparent text-sm text-[#111827] placeholder-[#9ca3af] outline-none" />
          {search && <button onClick={() => setSearch('')}><X size={14} className="text-[#9ca3af]" /></button>}
        </div>
        {/* Filters */}
        <div className="flex gap-2 mt-3 overflow-x-auto scrollbar-hide">
          {cats.map(cat => (
            <button key={cat} onClick={() => setFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${filter === cat ? 'bg-[#1a56db] text-white' : 'bg-[#f2f4f7] text-[#6b7280] hover:bg-[#e5e7eb]'}`}>
              {cat === 'ALL' ? 'All' : CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Memory Grid */}
      <div className="flex-1 overflow-y-auto scrollbar-hide p-4 pb-20 md:pb-4">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-white rounded-xl border border-[#e5e7eb] animate-pulse" />
            ))}
          </div>
        ) : memories.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#eff3ff] flex items-center justify-center">
              <Search size={20} className="text-[#1a56db]" />
            </div>
            <p className="text-[#6b7280] text-sm">{search ? 'No memories found for this search' : 'No memories yet. JARVIS will remember important things automatically.'}</p>
          </div>
        ) : (
          <>
            <p className="text-xs text-[#9ca3af] mb-3">{total} memories indexed · pgvector semantic search</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {memories.map(mem => (
                <div key={mem.id} className={`bg-white rounded-xl border-l-4 border border-[#e5e7eb] p-4 shadow-xs hover:shadow-sm transition-all group ${CATEGORY_COLORS[mem.category] ?? 'border-l-gray-300'}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-medium text-[#9ca3af] uppercase tracking-wide">{CATEGORY_LABELS[mem.category]}</span>
                    <div className="flex items-center gap-1">
                      {mem.similarity && (
                        <span className="text-[10px] text-green-500 font-medium">{(mem.similarity * 100).toFixed(0)}% ↑</span>
                      )}
                      <button onClick={() => deleteMemory(mem.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#9ca3af] hover:text-red-400 transition-all">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#374151] leading-relaxed line-clamp-3">{mem.content}</p>
                  {mem.tags.length > 0 && (
                    <div className="flex gap-1 mt-3 flex-wrap">
                      {mem.tags.map(tag => (
                        <span key={tag} className="px-2 py-0.5 bg-[#f2f4f7] text-[#6b7280] text-[10px] rounded-full flex items-center gap-1">
                          <Tag size={8} />{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-[10px] text-[#9ca3af] mt-2">{new Date(mem.createdAt).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Add Memory Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-lg" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold text-[#111827] mb-4">Add Memory</h3>
            <textarea value={newContent} onChange={e => setNewContent(e.target.value)}
              placeholder="What should JARVIS remember?"
              rows={4} className="w-full border border-[#e5e7eb] rounded-xl p-3 text-sm text-[#111827] placeholder-[#9ca3af] outline-none focus:border-[#1a56db] resize-none" />
            <div className="flex gap-3 mt-3">
              <select value={newCategory} onChange={e => setNewCategory(e.target.value)}
                className="flex-1 border border-[#e5e7eb] rounded-xl p-2.5 text-sm text-[#111827] outline-none focus:border-[#1a56db] bg-white">
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input value={newTags} onChange={e => setNewTags(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="flex-1 border border-[#e5e7eb] rounded-xl p-2.5 text-sm outline-none focus:border-[#1a56db]" />
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-[#e5e7eb] rounded-xl text-sm text-[#6b7280] hover:bg-[#f8f9fa]">Cancel</button>
              <button onClick={addMemory} className="flex-1 py-2.5 bg-[#1a56db] text-white rounded-xl text-sm font-medium hover:bg-[#1647c0]">Save Memory</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
