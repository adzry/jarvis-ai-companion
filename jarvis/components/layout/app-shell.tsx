'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MessageSquare, Brain, User, Mic } from 'lucide-react'

const tabs = [
  { id: 'chat', label: 'Chat', icon: MessageSquare, href: '/chat' },
  { id: 'memory', label: 'Memory', icon: Brain, href: '/memory' },
  { id: 'profile', label: 'Profile', icon: User, href: '/profile' },
  { id: 'voice', label: 'Voice', icon: Mic, href: '/voice' },
]

interface AppShellProps {
  children: React.ReactNode
  activeTab: string
  userId: string
}

export function AppShell({ children, activeTab }: AppShellProps) {
  return (
    <div className="flex h-screen bg-[#f8f9fa] overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#e5e7eb] p-4 gap-1">
        {/* Logo */}
        <div className="flex items-center gap-3 px-3 py-4 mb-4">
          <div className="w-9 h-9 rounded-xl bg-[#1a56db] flex items-center justify-center">
            <span className="text-white font-bold text-sm">J</span>
          </div>
          <div>
            <div className="font-bold text-[#111827] text-lg leading-none">JARVIS</div>
            <div className="text-xs text-[#6b7280] mt-0.5">AI Companion</div>
          </div>
        </div>
        {tabs.map(tab => (
          <Link
            key={tab.id}
            href={tab.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-[#eff3ff] text-[#1a56db]'
                : 'text-[#6b7280] hover:bg-[#f8f9fa] hover:text-[#111827]'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
          </Link>
        ))}
        <div className="mt-auto">
          <button
            onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login' }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#6b7280] hover:bg-red-50 hover:text-red-500 transition-all"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#e5e7eb] flex z-50">
        {tabs.map(tab => (
          <Link
            key={tab.id}
            href={tab.href}
            className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors ${
              activeTab === tab.id ? 'text-[#1a56db]' : 'text-[#9ca3af]'
            }`}
          >
            <tab.icon size={20} />
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
