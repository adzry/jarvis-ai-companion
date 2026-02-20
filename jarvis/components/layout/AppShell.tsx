'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { MessageSquare, Brain, User, Mic } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import ConversationList from '@/components/chat/ConversationList';

interface Props {
  user: { name: string; email: string; avatar: string | null };
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/chat', icon: MessageSquare, label: 'Chat' },
  { href: '/memory', icon: Brain, label: 'Memory' },
  { href: '/profile', icon: User, label: 'Profile' },
  { href: '/voice', icon: Mic, label: 'Voice' },
];

export default function AppShell({ user, children }: Props) {
  const pathname = usePathname();

  return (
    <div className="h-screen flex bg-white overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-[#F8F9FA] border-r border-gray-200 flex-shrink-0">
        {/* Logo */}
        <div className="h-16 flex items-center px-5 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1A56DB] flex items-center justify-center">
              <span className="text-white font-bold text-sm">J</span>
            </div>
            <span className="font-semibold text-gray-900 text-lg">JARVIS</span>
          </div>
        </div>

        {/* New chat */}
        <div className="px-3 pt-3">
          <Link
            href="/chat"
            className={cn(
              'flex items-center gap-2 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
              pathname === '/chat'
                ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
                : 'text-gray-600 hover:bg-white hover:text-gray-900'
            )}
          >
            <MessageSquare className="w-4 h-4" />
            New Chat
          </Link>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <ConversationList currentPath={pathname} />
        </div>

        {/* Bottom nav links */}
        <div className="px-3 pb-3 border-t border-gray-200 pt-3 space-y-1">
          {[
            { href: '/memory', icon: Brain, label: 'Memory' },
            { href: '/profile', icon: User, label: 'Profile' },
            { href: '/voice', icon: Mic, label: 'Voice' },
          ].map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                pathname.startsWith(href)
                  ? 'bg-[#EFF3FF] text-[#1A56DB]'
                  : 'text-gray-600 hover:bg-white hover:text-gray-900'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </div>

        {/* User */}
        <div className="px-4 pb-4">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white transition-colors cursor-pointer">
            <div className="w-7 h-7 rounded-full bg-[#1A56DB] flex items-center justify-center flex-shrink-0">
              {user.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
              ) : (
                <span className="text-white text-xs font-medium">{getInitials(user.name)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
              <p className="text-2xs text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden pb-16 md:pb-0">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-inset-bottom">
        <div className="flex items-center justify-around h-16 px-2">
          {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors',
                  active ? 'text-[#1A56DB]' : 'text-gray-400'
                )}
              >
                <Icon className="w-5 h-5" />
                {active && <span className="text-2xs font-medium">{label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
