'use client'

import { useState, useEffect } from 'react'
import { Save, Zap, Brain, Heart, ArrowRight, Database } from 'lucide-react'

interface ProfileData {
  user: {
    id: string; name: string; email: string; image?: string
    preferences?: {
      activeModel: string; curiosity: number; empathy: number
      proactivity: number; directness: number; speakReplies: boolean
      totalSessions: number; accuracyScore: number; eqScore: number
    }
    _count: { memories: number; conversations: number }
  }
  modelUsage: Array<{ model: string; _sum: { requestCount: number; tokenCount: number } }>
}

const MODELS = [
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', provider: 'Anthropic', ctx: '200K', color: 'from-orange-400 to-orange-600', letter: 'C' },
  { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI', ctx: '128K', color: 'from-green-400 to-green-600', letter: 'G' },
  { id: 'ollama', name: 'Ollama Local', provider: 'Local', ctx: '∞', color: 'from-purple-400 to-purple-600', letter: 'O' },
]

const TRAITS = [
  { key: 'curiosity', label: 'Curiosity', icon: '🔍', desc: 'How inquisitive JARVIS is' },
  { key: 'empathy', label: 'Empathy', icon: '💙', desc: 'Emotional support level' },
  { key: 'proactivity', label: 'Proactivity', icon: '⚡', desc: 'Suggests next steps unprompted' },
  { key: 'directness', label: 'Directness', icon: '🎯', desc: 'Concise vs elaborate responses' },
]

export function ProfileView({ userId }: { userId: string }) {
  const [data, setData] = useState<ProfileData | null>(null)
  const [prefs, setPrefs] = useState({ activeModel: 'claude-sonnet-4-6', curiosity: 85, empathy: 80, proactivity: 90, directness: 75, speakReplies: false })
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => { loadProfile() }, [])

  const loadProfile = async () => {
    const res = await fetch('/api/profile')
    const d = await res.json()
    setData(d)
    setName(d.user?.name ?? '')
    if (d.user?.preferences) {
      const p = d.user.preferences
      setPrefs({ activeModel: p.activeModel, curiosity: p.curiosity, empathy: p.empathy, proactivity: p.proactivity, directness: p.directness, speakReplies: p.speakReplies })
    }
  }

  const save = async () => {
    await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, ...prefs }) })
    setSaved(true); setTimeout(() => setSaved(false), 2000)
  }

  const p = data?.user?.preferences

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide bg-[#f8f9fa] pb-20 md:pb-4">
      {/* Hero */}
      <div className="bg-white border-b border-[#e5e7eb] px-6 py-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1a56db] to-[#60a5fa] flex items-center justify-center shadow-md">
            <span className="text-white text-2xl font-bold">{name?.[0]?.toUpperCase() ?? 'J'}</span>
          </div>
          <div className="flex-1">
            <input value={name} onChange={e => setName(e.target.value)}
              className="text-xl font-bold text-[#111827] bg-transparent border-none outline-none w-full"
              placeholder="Your name" />
            <p className="text-sm text-[#6b7280]">JARVIS Companion · Personal AI</p>
          </div>
          <button onClick={save} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${saved ? 'bg-green-500 text-white' : 'bg-[#1a56db] text-white hover:bg-[#1647c0]'}`}>
            <Save size={14} />{saved ? 'Saved!' : 'Save'}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mt-5">
          {[
            { label: 'Memories', value: data?.user?._count?.memories ?? 0 },
            { label: 'Sessions', value: p?.totalSessions ?? data?.user?._count?.conversations ?? 0 },
            { label: 'Accuracy', value: `${((p?.accuracyScore ?? 0.97) * 100).toFixed(0)}%` },
            { label: 'EQ Score', value: p?.eqScore ?? 94 },
          ].map(s => (
            <div key={s.label} className="bg-[#f8f9fa] rounded-xl p-3 text-center">
              <div className="font-bold text-[#111827] text-lg">{s.value}</div>
              <div className="text-[10px] text-[#9ca3af] mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Active Model */}
        <section className="bg-white rounded-2xl p-4 shadow-xs border border-[#e5e7eb]">
          <h2 className="text-sm font-semibold text-[#111827] mb-3 flex items-center gap-2"><Zap size={14} className="text-[#1a56db]" />Active Model</h2>
          <div className="space-y-2">
            {MODELS.map(m => (
              <button key={m.id} onClick={() => setPrefs(p => ({ ...p, activeModel: m.id }))}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${prefs.activeModel === m.id ? 'border-[#1a56db] bg-[#eff3ff]' : 'border-[#e5e7eb] hover:border-[#9ca3af]'}`}>
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center`}>
                  <span className="text-white font-bold text-sm">{m.letter}</span>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-[#111827]">{m.name}</div>
                  <div className="text-xs text-[#9ca3af]">{m.provider} · {m.ctx} context</div>
                </div>
                {prefs.activeModel === m.id && (
                  <div className="w-5 h-5 rounded-full bg-[#1a56db] flex items-center justify-center">
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Personality */}
        <section className="bg-white rounded-2xl p-4 shadow-xs border border-[#e5e7eb]">
          <h2 className="text-sm font-semibold text-[#111827] mb-4 flex items-center gap-2"><Brain size={14} className="text-[#1a56db]" />Personality Traits</h2>
          <div className="space-y-4">
            {TRAITS.map(t => (
              <div key={t.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm text-[#374151]">{t.icon} {t.label}</span>
                  <span className="text-sm font-medium text-[#1a56db]">{prefs[t.key as keyof typeof prefs] as number}%</span>
                </div>
                <input type="range" min={0} max={100}
                  value={prefs[t.key as keyof typeof prefs] as number}
                  onChange={e => setPrefs(p => ({ ...p, [t.key]: parseInt(e.target.value) }))}
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-[#e5e7eb]"
                  style={{ background: `linear-gradient(to right, #1a56db ${prefs[t.key as keyof typeof prefs]}%, #e5e7eb ${prefs[t.key as keyof typeof prefs]}%)` }}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Memory Health */}
        <section className="bg-white rounded-2xl p-4 shadow-xs border border-[#e5e7eb]">
          <h2 className="text-sm font-semibold text-[#111827] mb-3 flex items-center gap-2"><Database size={14} className="text-[#1a56db]" />Memory Health</h2>
          {[
            { label: 'Vector Store', pct: Math.min(100, ((data?.user?._count?.memories ?? 0) / 5000) * 100) },
            { label: 'Context Window', pct: 78 },
          ].map(bar => (
            <div key={bar.label} className="mb-3">
              <div className="flex justify-between text-xs text-[#6b7280] mb-1">
                <span>{bar.label}</span><span>{bar.pct.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-[#f2f4f7] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#1a56db] to-[#60a5fa] rounded-full transition-all duration-700" style={{ width: `${bar.pct}%` }} />
              </div>
            </div>
          ))}
        </section>

        {/* Voice */}
        <section className="bg-white rounded-2xl p-4 shadow-xs border border-[#e5e7eb]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Speak Replies</h2>
              <p className="text-xs text-[#9ca3af] mt-0.5">JARVIS reads responses aloud</p>
            </div>
            <button onClick={() => setPrefs(p => ({ ...p, speakReplies: !p.speakReplies }))}
              className={`w-11 h-6 rounded-full transition-colors ${prefs.speakReplies ? 'bg-[#1a56db]' : 'bg-[#e5e7eb]'}`}>
              <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform mx-1 ${prefs.speakReplies ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
