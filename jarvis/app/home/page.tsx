import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'JARVIS — Meet Your Intelligent Companion' };

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1A56DB] flex items-center justify-center">
              <span className="text-white font-bold text-sm">J</span>
            </div>
            <span className="font-semibold text-gray-900 text-lg">JARVIS</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 transition-colors px-3 py-2">
              Log in
            </Link>
            <Link href="/signup" className="btn-blue text-sm px-5 py-2 text-white rounded-full font-medium bg-[#1A56DB] hover:bg-[#1647C0] transition-colors">
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EFF3FF] text-[#1A56DB] text-xs font-medium mb-8 border border-blue-100">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1A56DB] animate-pulse" />
            Multi-LLM · Long-term Memory · Voice
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-gray-900 mb-6">
            Meet{' '}
            <span className="text-[#1A56DB]">JARVIS.</span>
            <br />
            Your intelligent
            <br />
            companion.
          </h1>

          <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            A personal AI that thinks with you. Remembers your context, adapts to your
            style, and works across Claude, GPT-4o, and local models.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center px-8 py-4 bg-[#1A56DB] text-white font-semibold rounded-full hover:bg-[#1647C0] transition-all hover:shadow-[0_8px_24px_rgba(26,86,219,0.3)] hover:-translate-y-0.5"
            >
              Start for free
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-8 py-4 text-gray-700 font-semibold rounded-full border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-[#F8F9FA]">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Everything you need in one place</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: '🧠',
                title: 'Long-term Memory',
                desc: 'JARVIS remembers past conversations, preferences, and context. Every interaction builds on the last.',
              },
              {
                icon: '⚡',
                title: 'Multi-LLM Routing',
                desc: 'Switch between Claude Sonnet 4.6, GPT-4o, and local Ollama models. Use the best model for each task.',
              },
              {
                icon: '🎙️',
                title: 'Voice Mode',
                desc: 'Speak naturally. JARVIS listens, transcribes, and responds with voice — hands-free and effortless.',
              },
            ].map((f) => (
              <div key={f.title} className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm hover:shadow-md transition-all hover:-translate-y-1">
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-semibold text-gray-900 text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Ready to meet JARVIS?</h2>
        <p className="text-gray-500 mb-8">Free to start. No credit card required.</p>
        <Link
          href="/signup"
          className="inline-flex items-center justify-center px-10 py-4 bg-[#1A56DB] text-white font-semibold rounded-full hover:bg-[#1647C0] transition-all hover:shadow-[0_8px_24px_rgba(26,86,219,0.3)]"
        >
          Get started free →
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#1A56DB] flex items-center justify-center">
              <span className="text-white font-bold text-xs">J</span>
            </div>
            <span className="text-sm text-gray-500">JARVIS AI Companion</span>
          </div>
          <p className="text-sm text-gray-400">© {new Date().getFullYear()} JARVIS. Built with ❤️</p>
        </div>
      </footer>
    </div>
  );
}
