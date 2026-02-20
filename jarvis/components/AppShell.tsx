'use client';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

interface User {
  id: string;
  email: string;
  name: string;
}

const navItems = [
  { href: '/chat', icon: '💬', label: 'Chat' },
  { href: '/memories', icon: '🧠', label: 'Memory' },
  { href: '/voice', icon: '🎙', label: 'Voice' },
  { href: '/profile', icon: '⚙️', label: 'Profile' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.user) setUser(data.user);
        else router.push('/login');
      })
      .catch(() => router.push('/login'))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#1A56DB] flex items-center justify-center animate-pulse">
            <span className="text-white font-bold font-mono">J</span>
          </div>
          <p className="text-[#9B9BAA] text-sm">Initializing JARVIS...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#0A0A0F] flex flex-col md:flex-row">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex flex-col w-60 border-r border-white/5 bg-[#0A0A0F] sticky top-0 h-screen">
        {/* Logo */}
        <div className="p-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#1A56DB] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold font-mono text-sm">J</span>
            </div>
            <div>
              <div className="font-semibold text-sm">JARVIS</div>
              <div className="text-[10px] text-[#5C5C70] font-mono">v1.0.0 · ONLINE</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                pathname.startsWith(item.href)
                  ? 'bg-[#1A56DB]/15 text-[#1A56DB] font-medium'
                  : 'text-[#9B9BAA] hover:text-[#F0F0F5] hover:bg-white/4'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* User */}
        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#1A56DB]/20 border border-[#1A56DB]/30 flex items-center justify-center flex-shrink-0">
              <span className="text-[#1A56DB] text-xs font-semibold">{user.name[0].toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user.name}</div>
              <div className="text-[11px] text-[#5C5C70] truncate">{user.email}</div>
            </div>
            <button
              onClick={handleLogout}
              className="text-[#5C5C70] hover:text-[#9B9BAA] p-1 rounded transition-colors"
              title="Sign out"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-h-screen md:min-h-0 overflow-hidden">
        {children}
      </main>

      {/* Bottom nav — mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0A0A0F]/95 backdrop-blur-md border-t border-white/5 flex z-50">
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex-1 flex flex-col items-center py-3 gap-1 text-xs transition-colors ${
              pathname.startsWith(item.href)
                ? 'text-[#1A56DB]'
                : 'text-[#5C5C70]'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
