'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { cn, truncate, formatRelativeTime } from '@/lib/utils';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Props { currentPath: string }

export default function ConversationList({ currentPath }: Props) {
  const { data } = useSWR('/api/conversations?limit=30', fetcher, { refreshInterval: 10000 });
  const conversations = data?.data?.conversations ?? [];

  if (conversations.length === 0) {
    return (
      <p className="text-xs text-gray-400 px-2 py-4 text-center">No conversations yet</p>
    );
  }

  return (
    <div className="space-y-0.5">
      <p className="text-2xs text-gray-400 font-medium px-2 mb-2">Recent</p>
      {conversations.map((c: { id: string; title: string; updatedAt: string }) => {
        const active = currentPath === `/chat/${c.id}`;
        return (
          <Link
            key={c.id}
            href={`/chat/${c.id}`}
            className={cn(
              'flex items-start gap-2 px-3 py-2 rounded-xl text-xs transition-colors group',
              active
                ? 'bg-white text-gray-900 shadow-xs border border-gray-200'
                : 'text-gray-500 hover:bg-white hover:text-gray-700'
            )}
          >
            <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-gray-400" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{truncate(c.title, 32)}</p>
              <p className="text-2xs text-gray-400 mt-0.5">{formatRelativeTime(c.updatedAt)}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
