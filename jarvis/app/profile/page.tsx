'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';

const MODELS = [
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', provider: 'Anthropic', context: '200K', color: '#F97316' },
  { id: 'gpt-4o', label: 'GPT-4o', provider: 'OpenAI', context: '128K', color: '#10B981' },
  { id: 'ollama', label: 'Ollama (Local)', provider: 'Local', context: 'varies', color: '#8B5CF6' },
];

interface Stats {
  memories: number;
  conversations: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<Stats>({ memories: 0, conversations: 0 });
  const [selectedModel, setSelectedModel] = useState('claude-sonnet-4-6');
  const [traits, setTraits] = useState({ curiosity: 92, empathy: 88, proactivity: 95, directness: 80 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then(r => r.json()),
      fetch('/api/memories?limit=1').then(r => r.json()),
      fetch('/api/conversations').then(r => r.json()),
    ]).then(([userData, memoriesData, convsData]) => {
      if (userData.user) setUser(userData.user);
      setStats({
        memories: memoriesData.total || 0,
        conversations: convsData.conversations?.length || 0,
      });
    }).finally(() => setLoading(false));
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-full py-20">
          <div className="w-5 h-5 border-2 border-[#1A56DB] border-t-transparent rounded-full animate-spin" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto pb-24 md:pb-8">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          {/* Profile hero */}
          <div className="bg-[#111118] border border-white/5 rounded-2xl p-6 text-center">
            <div className="w-20 h-20 rounded-2xl bg-[#1A56DB] flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-3xl font-bold">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <h2 className="text-xl font-bold">{user?.name || 'User'}</h2>
            <p className="text-[#9B9BAA] text-sm mt-1">{user?.email}</p>
            <p className="text-[10px] text-[#5C5C70] font-mono mt-2">
              Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'recently'}
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Memories', value: stats.memories.toLocaleString(), icon: '🧠' },
              { label: 'Conversations', value: stats.conversations.toLocaleString(), icon: '💬' },
              { label: 'Primary Model', value: 'Claude 4.6', icon: '🤖' },
              { label: 'Status', value: 'Active', icon: '✅' },
            ].map(stat => (
              <div key={stat.label} className="bg-[#111118] border border-white/5 rounded-xl p-4">
                <div className="text-2xl mb-1">{stat.icon}</div>
                <div className="text-lg font-bold">{stat.value}</div>
                <div className="text-xs text-[#9B9BAA]">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Model selection */}
          <div className="bg-[#111118] border border-white/5 rounded-2xl p-5">
            <h3 className="font-semibold mb-4 text-sm">Active Model</h3>
            <div className="space-y-2">
              {MODELS.map(model => (
                <button
                  key={model.id}
                  onClick={() => setSelectedModel(model.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                    selectedModel === model.id
                      ? 'border-[#1A56DB]/40 bg-[#1A56DB]/8'
                      : 'border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: model.color + '20' }}>
                    <span style={{ color: model.color }} className="text-sm font-bold">
                      {model.label[0]}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{model.label}</div>
                    <div className="text-xs text-[#5C5C70] font-mono">{model.provider} · {model.context} ctx</div>
                  </div>
                  {selectedModel === model.id && (
                    <div className="w-5 h-5 rounded-full bg-[#1A56DB] flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-[10px]">✓</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Personality sliders */}
          <div className="bg-[#111118] border border-white/5 rounded-2xl p-5">
            <h3 className="font-semibold mb-4 text-sm">Personality Traits</h3>
            <div className="space-y-4">
              {Object.entries(traits).map(([trait, value]) => (
                <div key={trait}>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm capitalize">{trait}</span>
                    <span className="text-sm font-mono text-[#1A56DB]">{value}%</span>
                  </div>
                  <div className="relative h-1.5 bg-white/5 rounded-full">
                    <div
                      className="absolute inset-y-0 left-0 bg-[#1A56DB] rounded-full transition-all"
                      style={{ width: `${value}%` }}
                    />
                    <input
                      type="range" min="0" max="100" value={value}
                      onChange={e => setTraits(prev => ({ ...prev, [trait]: parseInt(e.target.value) }))}
                      className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="bg-[#111118] border border-white/5 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-sm mb-4">Account</h3>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 bg-red-500/8 border border-red-500/20 rounded-xl text-red-400 hover:bg-red-500/15 transition-colors text-sm"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Sign out
            </button>
          </div>

          {/* Version info */}
          <div className="text-center">
            <p className="text-[10px] text-[#5C5C70] font-mono">
              JARVIS v1.0.0 · Built with Agent Battalion · Powered by Anthropic
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
