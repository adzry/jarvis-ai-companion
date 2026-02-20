import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-[#F0F0F5] flex flex-col">
      {/* Nav */}
      <nav className="border-b border-white/5 px-6 py-4 flex items-center justify-between backdrop-blur-sm sticky top-0 z-50 bg-[#0A0A0F]/80">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#1A56DB] flex items-center justify-center">
            <span className="text-white font-bold text-sm font-mono">J</span>
          </div>
          <span className="font-semibold tracking-tight">JARVIS</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-[#9B9BAA] hover:text-white transition-colors px-4 py-2">
            Sign in
          </Link>
          <Link href="/register" className="text-sm bg-[#1A56DB] hover:bg-[#2563EB] text-white px-4 py-2 rounded-lg transition-colors font-medium">
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-[#1A56DB]/10 border border-[#1A56DB]/20 rounded-full px-4 py-1.5 mb-8">
          <div className="w-1.5 h-1.5 bg-[#1A56DB] rounded-full animate-pulse" />
          <span className="text-xs text-[#1A56DB] font-medium font-mono tracking-wider">ONLINE — CLAUDE SONNET 4.6</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-none">
          Your personal<br />
          <span className="text-[#1A56DB]">intelligence</span>
        </h1>
        <p className="text-[#9B9BAA] text-lg md:text-xl max-w-lg mb-10 leading-relaxed">
          JARVIS remembers everything, learns from every conversation, and connects to your world. Powered by Claude Sonnet 4.6 with long-term memory.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/register" className="px-8 py-3.5 bg-[#1A56DB] hover:bg-[#2563EB] text-white rounded-xl font-semibold transition-all hover:scale-105 active:scale-95">
            Start for free
          </Link>
          <Link href="/login" className="px-8 py-3.5 border border-white/10 hover:border-white/20 text-[#9B9BAA] hover:text-white rounded-xl font-medium transition-colors">
            Sign in
          </Link>
        </div>

        {/* Feature pills */}
        <div className="mt-20 flex flex-wrap gap-3 justify-center max-w-2xl">
          {['Long-term memory', 'RAG context', 'Voice mode', 'Multi-LLM routing', 'Real-time streaming', 'Secure & private'].map(f => (
            <div key={f} className="px-4 py-2 bg-[#111118] border border-white/5 rounded-full text-sm text-[#9B9BAA]">
              {f}
            </div>
          ))}
        </div>
      </main>

      <footer className="text-center py-6 text-[#5C5C70] text-sm border-t border-white/5">
        JARVIS — Just A Rather Very Intelligent System · Built with Agent Battalion
      </footer>
    </div>
  );
}
