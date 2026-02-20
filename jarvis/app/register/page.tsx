'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Registration failed'); return; }
      router.push('/chat');
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#1A56DB] flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-xl font-mono">J</span>
          </div>
          <h1 className="text-2xl font-bold text-[#F0F0F5]">Create account</h1>
          <p className="text-[#9B9BAA] mt-1 text-sm">Meet your new intelligence</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-[#9B9BAA] mb-1.5">Name</label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)} required
              className="w-full bg-[#111118] border border-white/8 rounded-lg px-4 py-2.5 text-[#F0F0F5] placeholder:text-[#5C5C70] focus:outline-none focus:border-[#1A56DB] transition-colors"
              placeholder="Tony Stark"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#9B9BAA] mb-1.5">Email</label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full bg-[#111118] border border-white/8 rounded-lg px-4 py-2.5 text-[#F0F0F5] placeholder:text-[#5C5C70] focus:outline-none focus:border-[#1A56DB] transition-colors"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#9B9BAA] mb-1.5">Password</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
              className="w-full bg-[#111118] border border-white/8 rounded-lg px-4 py-2.5 text-[#F0F0F5] placeholder:text-[#5C5C70] focus:outline-none focus:border-[#1A56DB] transition-colors"
              placeholder="Min. 8 characters"
            />
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full bg-[#1A56DB] hover:bg-[#2563EB] disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors mt-2"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-[#9B9BAA] mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-[#1A56DB] hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
