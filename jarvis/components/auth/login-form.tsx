'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (res.ok) router.push('/chat')
    else { const d = await res.json(); setError(d.error ?? 'Login failed') }
    setLoading(false)
  }

  return (
    <div className="w-full max-w-sm">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-[#1a56db] flex items-center justify-center mx-auto mb-4 shadow-md">
          <span className="text-white font-bold text-2xl">J</span>
        </div>
        <h1 className="text-2xl font-bold text-[#111827]">Welcome back</h1>
        <p className="text-sm text-[#6b7280] mt-1">Sign in to your JARVIS account</p>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[#374151] mb-1.5">Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
            className="w-full px-4 py-2.5 border border-[#e5e7eb] rounded-xl text-sm outline-none focus:border-[#1a56db] transition-colors"
            placeholder="you@example.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#374151] mb-1.5">Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
            className="w-full px-4 py-2.5 border border-[#e5e7eb] rounded-xl text-sm outline-none focus:border-[#1a56db] transition-colors"
            placeholder="••••••••" />
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full py-3 bg-[#1a56db] hover:bg-[#1647c0] disabled:opacity-60 text-white font-medium rounded-xl transition-colors">
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-sm text-[#6b7280] mt-6">
        No account?{' '}
        <Link href="/register" className="text-[#1a56db] font-medium hover:underline">Create one</Link>
      </p>
    </div>
  )
}
