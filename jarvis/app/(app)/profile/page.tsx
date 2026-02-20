'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { signOut } from 'next-auth/react';
import { Check, LogOut } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import { MODEL_INFO, type LLMModel } from '@/types';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const MODELS: LLMModel[] = ['CLAUDE_SONNET_46', 'GPT_4O', 'OLLAMA_LOCAL'];
const MODEL_COLORS: Record<LLMModel, string> = {
  CLAUDE_SONNET_46: 'from-orange-400 to-orange-600',
  GPT_4O: 'from-green-400 to-green-600',
  OLLAMA_LOCAL: 'from-purple-400 to-purple-600',
};

const TRAITS = [
  { key: 'curiosity', label: 'Curiosity' },
  { key: 'empathy', label: 'Empathy' },
  { key: 'proactivity', label: 'Proactivity' },
  { key: 'directness', label: 'Directness' },
] as const;

export default function ProfilePage() {
  const { data: settingsData, mutate } = useSWR('/api/settings', fetcher);
  const { data: usageData } = useSWR('/api/usage', fetcher);
  const settings = settingsData?.data;
  const stats = usageData?.data?.stats;

  const [activeModel, setActiveModel] = useState<LLMModel>('CLAUDE_SONNET_46');
  const [traits, setTraits] = useState({ curiosity: 85, empathy: 80, proactivity: 90, directness: 75 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setActiveModel(settings.activeModel);
      setTraits({
        curiosity: settings.curiosity,
        empathy: settings.empathy,
        proactivity: settings.proactivity,
        directness: settings.directness,
      });
    }
  }, [settings]);

  async function saveModel(model: LLMModel) {
    setActiveModel(model);
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeModel: model }),
    });
    mutate();
  }

  async function saveTraits() {
    setSaving(true);
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(traits),
    });
    setSaving(false);
    mutate();
  }

  const STAT_CARDS = [
    { label: 'Memories', value: (stats?.totalMemories ?? 0).toLocaleString() },
    { label: 'Accuracy', value: '97%' },
    { label: 'Sessions', value: (stats?.totalConversations ?? 0).toLocaleString() },
    { label: 'EQ Score', value: '94' },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 flex items-center px-4 border-b border-gray-100 flex-shrink-0">
        <h1 className="font-semibold text-gray-900">Profile</h1>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-6 space-y-6 max-w-2xl mx-auto">
          {/* Avatar + name */}
          <div className="text-center">
            <div className="inline-flex w-20 h-20 rounded-full bg-gradient-to-br from-[#1A56DB] to-blue-400 items-center justify-center mb-3 shadow-[0_8px_24px_rgba(26,86,219,0.3)]">
              <span className="text-white font-bold text-2xl">J</span>
            </div>
            <h2 className="font-bold text-gray-900 text-xl">JARVIS</h2>
            <p className="text-sm text-gray-500 mt-0.5">Adaptive Reasoning Intelligence</p>
            <span className="badge badge-blue mt-2">FREE PLAN</span>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            {STAT_CARDS.map((s) => (
              <div key={s.label} className="card p-3 text-center">
                <p className="font-bold text-gray-900 text-lg">{s.value}</p>
                <p className="text-2xs text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Active model */}
          <div>
            <h3 className="font-semibold text-gray-900 text-sm mb-3">Active Model</h3>
            <div className="space-y-2">
              {MODELS.map((m) => {
                const info = MODEL_INFO[m];
                const active = activeModel === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => saveModel(m)}
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all',
                      active ? 'border-[#1A56DB] bg-[#EFF3FF]' : 'border-gray-200 bg-white hover:border-gray-300'
                    )}
                  >
                    <div className={cn('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center flex-shrink-0 text-white font-bold text-sm', MODEL_COLORS[m])}>
                      {info.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn('font-medium text-sm', active ? 'text-[#1A56DB]' : 'text-gray-900')}>{info.name}</p>
                      <p className="text-2xs text-gray-400">{info.provider} · {info.ctx}</p>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#1A56DB] flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personality sliders */}
          <div>
            <h3 className="font-semibold text-gray-900 text-sm mb-3">Personality</h3>
            <div className="card p-4 space-y-4">
              {TRAITS.map(({ key, label }) => (
                <div key={key}>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-sm text-gray-700">{label}</span>
                    <span className="text-sm font-medium text-[#1A56DB]">{traits[key]}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#1A56DB] to-blue-400 rounded-full transition-all"
                      style={{ width: `${traits[key]}%` }}
                    />
                  </div>
                  <input
                    type="range" min={0} max={100} value={traits[key]}
                    onChange={(e) => setTraits((t) => ({ ...t, [key]: Number(e.target.value) }))}
                    className="w-full mt-1 accent-[#1A56DB] h-1 cursor-pointer"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={saveTraits}
                disabled={saving}
                className="w-full py-2 text-sm bg-[#1A56DB] text-white rounded-xl hover:bg-[#1647C0] transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save personality'}
              </button>
            </div>
          </div>

          {/* Memory health */}
          <div>
            <h3 className="font-semibold text-gray-900 text-sm mb-3">Memory Health</h3>
            <div className="card p-4 space-y-3">
              {[
                { label: 'Context Window', value: 78 },
                { label: 'Vector Store', value: Math.min(100, Math.round(((stats?.totalMemories ?? 0) / 10000) * 100)) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-sm text-gray-700">{label}</span>
                    <span className="text-sm text-gray-500">{value}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#1A56DB] rounded-full" style={{ width: `${value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sign out */}
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/home' })}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-red-500 border border-red-100 rounded-xl hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
