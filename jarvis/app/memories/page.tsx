'use client';
import { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';

interface Memory {
  id: string;
  content: string;
  category: string;
  tags: string[] | string;
  source: string;
  similarityScore?: number;
  createdAt: string;
}

const CATEGORIES = ['ALL', 'WORK', 'PERSONAL', 'TECHNICAL', 'VOICE_NOTE', 'GENERAL'];
const CATEGORY_COLORS: Record<string, string> = {
  WORK: '#1A56DB', PERSONAL: '#10B981', TECHNICAL: '#8B5CF6',
  VOICE_NOTE: '#F59E0B', GENERAL: '#9B9BAA', ALL: '#9B9BAA',
};

export default function MemoriesPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('GENERAL');
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMemories = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '30' });
    if (search) params.set('search', search);
    if (category !== 'ALL') params.set('category', category);
    try {
      const res = await fetch(`/api/memories?${params}`);
      const data = await res.json();
      setMemories(data.memories || []);
      setTotal(data.total || 0);
    } finally { setLoading(false); }
  }, [search, category]);

  useEffect(() => {
    const t = setTimeout(loadMemories, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [loadMemories, search]);

  async function addMemory() {
    if (!newContent.trim()) return;
    setAdding(true);
    try {
      const res = await fetch('/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newContent, category: newCategory, tags: [] }),
      });
      if (res.ok) {
        setNewContent(''); setShowAdd(false);
        loadMemories();
      }
    } finally { setAdding(false); }
  }

  async function deleteMemory(id: string) {
    setDeletingId(id);
    try {
      await fetch(`/api/memories/${id}`, { method: 'DELETE' });
      setMemories(prev => prev.filter(m => m.id !== id));
      setTotal(t => t - 1);
    } finally { setDeletingId(null); }
  }

  function parseTags(tags: string[] | string): string[] {
    if (Array.isArray(tags)) return tags;
    try { return JSON.parse(tags as string); } catch { return []; }
  }

  return (
    <AppShell>
      <div className="flex flex-col h-screen overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="font-semibold">Long-term Memory</h1>
              <p className="text-xs text-[#5C5C70] font-mono mt-0.5">{total.toLocaleString()} memories indexed</p>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              className="text-xs bg-[#1A56DB] hover:bg-[#2563EB] text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
            >
              + Add memory
            </button>
          </div>

          <div className="relative mb-3">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5C70] w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search memories..."
              className="w-full bg-[#111118] border border-white/8 rounded-lg pl-9 pr-4 py-2 text-sm text-[#F0F0F5] placeholder:text-[#5C5C70] focus:outline-none focus:border-[#1A56DB]/50 transition-colors"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-all flex-shrink-0 border ${
                  category === cat ? 'text-white border-transparent' : 'bg-[#111118] border-white/8 text-[#9B9BAA] hover:border-white/15'
                }`}
                style={category === cat ? { backgroundColor: CATEGORY_COLORS[cat] || '#1A56DB' } : {}}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-24 md:pb-4">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-[#5C5C70]">
              <div className="w-5 h-5 border-2 border-[#1A56DB] border-t-transparent rounded-full animate-spin mr-2" />
              Loading memories...
            </div>
          ) : memories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="text-4xl mb-4">🧠</div>
              <h3 className="text-sm font-medium text-[#9B9BAA] mb-2">No memories found</h3>
              <p className="text-xs text-[#5C5C70] max-w-xs">
                {search ? 'Try different keywords' : 'JARVIS will automatically create memories from your conversations.'}
              </p>
            </div>
          ) : (
            <div className="columns-1 md:columns-2 lg:columns-3 gap-3 space-y-3">
              {memories.map(memory => {
                const tags = parseTags(memory.tags);
                const color = CATEGORY_COLORS[memory.category] || '#9B9BAA';
                return (
                  <div
                    key={memory.id}
                    className="break-inside-avoid bg-[#111118] border border-white/5 rounded-xl p-4 hover:border-white/10 transition-colors group relative"
                    style={{ borderLeftColor: color, borderLeftWidth: '3px' }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full" style={{ backgroundColor: color + '20', color }}>
                        {memory.category.replace('_', ' ')}
                      </span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[10px] text-[#5C5C70]">{new Date(memory.createdAt).toLocaleDateString()}</span>
                        <button
                          onClick={() => deleteMemory(memory.id)}
                          disabled={deletingId === memory.id}
                          className="opacity-0 group-hover:opacity-100 text-[#5C5C70] hover:text-red-400 transition-all p-0.5 rounded"
                        >
                          {deletingId === memory.id
                            ? <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                            : <span className="text-xs">✕</span>
                          }
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#F0F0F5] leading-relaxed line-clamp-4">{memory.content}</p>
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {tags.map((tag: string, i: number) => (
                          <span key={i} className="text-[10px] bg-white/4 text-[#9B9BAA] px-2 py-0.5 rounded-full">#{tag}</span>
                        ))}
                      </div>
                    )}
                    <div className="text-[10px] text-[#5C5C70] mt-2 font-mono">{memory.source}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {showAdd && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#111118] border border-white/8 rounded-2xl p-6 w-full max-w-md animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Add Memory</h3>
                <button onClick={() => setShowAdd(false)} className="text-[#5C5C70] hover:text-white">✕</button>
              </div>
              <textarea
                value={newContent}
                onChange={e => setNewContent(e.target.value)}
                placeholder="What do you want JARVIS to remember?"
                rows={4}
                className="w-full bg-[#0A0A0F] border border-white/8 rounded-xl px-4 py-3 text-sm text-[#F0F0F5] placeholder:text-[#5C5C70] focus:outline-none focus:border-[#1A56DB]/50 resize-none mb-4"
              />
              <select
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
                className="w-full bg-[#0A0A0F] border border-white/8 rounded-xl px-4 py-2.5 text-sm text-[#9B9BAA] focus:outline-none focus:border-[#1A56DB]/50 mb-4"
              >
                {CATEGORIES.filter(c => c !== 'ALL').map(c => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2.5 border border-white/8 rounded-xl text-sm text-[#9B9BAA] hover:border-white/15 transition-colors">
                  Cancel
                </button>
                <button
                  onClick={addMemory} disabled={adding || !newContent.trim()}
                  className="flex-1 px-4 py-2.5 bg-[#1A56DB] hover:bg-[#2563EB] disabled:opacity-40 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  {adding ? 'Saving...' : 'Save memory'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
