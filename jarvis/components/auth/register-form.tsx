'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export function RegisterForm() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (res.ok) router.push('/chat')
    else { const d = await res.json(); setError(d.error ?? 'Registration failed') }
    setLoading(false)
  }

  return (
    <div className="w-full max-w-sm">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-[#1a56db] flex items-center justify-center mx-auto mb-4 shadow-md">
          <span className="text-white font-bold text-2xl">J</span>
        </div>
        <h1 className="text-2xl font-bold text-[#111827]">Meet JARVIS</h1>
        <p className="text-sm text-[#6b7280] mt-1">Your personal AI companion</p>
      </div>

      <form onSubmit={submit} className="space-y-4">
        {[
          { key: 'name', label: 'Full Name', type: 'text', placeholder: 'Tony Stark' },
          { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
          { key: 'password', label: 'Password', type: 'password', placeholder: '8+ characters' },
        ].map(f => (
          <div key={f.key}>
            <label className="block text-sm font-medium text-[#374151] mb-1.5">{f.label}</label>
            <input type={f.type} value={form[f.key as keyof typeof form]}
              onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} required
              className="w-full px-4 py-2.5 border border-[#e5e7eb] rounded-xl text-sm outline-none focus:border-[#1a56db] transition-colors"
              placeholder={f.placeholder} />
          </div>
        ))}
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full py-3 bg-[#1a56db] hover:bg-[#1647c0] disabled:opacity-60 text-white font-medium rounded-xl transition-colors">
          {loading ? 'Creating account…' : 'Get Started'}
        </button>
      </form>

      <p className="text-center text-sm text-[#6b7280] mt-6">
        Already have an account?{' '}
        <Link href="/login" className="text-[#1a56db] font-medium hover:underline">Sign in</Link>
      </p>
    </div>
  )
}
