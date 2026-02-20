'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Search, Trash2 } from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import type { Memory, MemoryCategory } from '@/types';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const CATEGORIES: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Work', value: 'WORK' },
  { label: 'Personal', value: 'PERSONAL' },
  { label: 'Voice', value: 'VOICE' },
  { label: 'Technical', value: 'TECHNICAL' },
];

const CATEGORY_COLORS: Record<string, string> = {
  WORK: 'border-[#1A56DB]',
  PERSONAL: 'border-purple-400',
  VOICE: 'border-green-400',
  TECHNICAL: 'border-orange-400',
  GENERAL: 'border-gray-300',
};

export default function MemoryPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const params = new URLSearchParams();
  if (search) params.set('q', search);
  if (category) params.set('category', category);
  params.set('page', String(page));

  const { data, mutate } = useSWR(`/api/memories?${params}`, fetcher);
  const memories: Memory[] = data?.data?.memories ?? [];
  const total: number = data?.data?.total ?? 0;
  const hasMore: boolean = data?.data?.hasMore ?? false;

  async function deleteMemory(id: string) {
    await fetch(`/api/memories/${id}`, { method: 'DELETE' });
    mutate();
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-gray-100 flex-shrink-0">
        <h1 className="font-semibold text-gray-900">Long-term Memory</h1>
        <Search className="w-4 h-4 text-gray-400" />
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-4 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search memories…"
              className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1A56DB] focus:bg-white transition-all"
            />
          </div>

          {/* Category filters */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => { setCategory(c.value); setPage(1); }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all',
                  category === c.value
                    ? 'bg-[#1A56DB] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Memory grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {memories.map((m) => (
              <MemoryCard key={m.id} memory={m} onDelete={() => deleteMemory(m.id)} />
            ))}
          </div>

          {memories.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">
              {search ? 'No memories match your search' : 'No memories yet. Start chatting with JARVIS!'}
            </div>
          )}

          {/* Pagination */}
          {hasMore && (
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              className="w-full py-2.5 text-sm text-[#1A56DB] border border-[#1A56DB] rounded-xl hover:bg-[#EFF3FF] transition-colors"
            >
              Load more
            </button>
          )}
        </div>
      </div>

      {/* Footer stat */}
      <div className="px-4 py-2.5 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-400">{total.toLocaleString()} memories indexed</p>
      </div>
    </div>
  );
}

function MemoryCard({ memory, onDelete }: { memory: Memory; onDelete: () => void }) {
  const borderColor = CATEGORY_COLORS[memory.category] ?? 'border-gray-300';

  return (
    <div className={cn('card card-hover p-4 border-l-4', borderColor)}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="badge badge-gray text-2xs">{formatDate(memory.createdAt)}</span>
        <div className="flex items-center gap-2">
          {memory.similarityScore > 0 && (
            <span className="text-2xs text-green-600 font-medium">{memory.similarityScore.toFixed(2)} ↑</span>
          )}
          <button
            type="button"
            onClick={onDelete}
            className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors"
            aria-label="Delete memory"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <p className="text-sm text-gray-700 leading-relaxed line-clamp-4">{memory.content}</p>
      {memory.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {memory.tags.map((tag) => (
            <span key={tag} className="badge badge-gray">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}
