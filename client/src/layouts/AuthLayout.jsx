import { Link, Outlet } from 'react-router-dom';
import { Logo } from '@/pages/Landing';

export default function AuthLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* LEFT — paper card holding the form ===================================== */}
      <main className="relative flex items-center justify-center p-6 lg:p-12 min-h-screen lg:min-h-0">
        <Link
          to="/"
          className="absolute top-6 left-6 lg:top-10 lg:left-10 flex items-center gap-2 group"
        >
          <Logo size={22} />
          <span className="font-display text-base tracking-tight text-ink-900">
            CollabAI
          </span>
        </Link>

        <span className="absolute bottom-6 left-6 lg:bottom-10 lg:left-10 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          © {new Date().getFullYear()} · The Studio
        </span>

        <div className="w-full max-w-[440px]">
          <div className="bone relative grain p-8 lg:p-10 border border-ink-900/10"
               style={{
                 boxShadow: '0 20px 50px -20px rgba(12,9,7,0.18)',
               }}>
            <Outlet />
          </div>

          {/* marginalia */}
          <p className="mt-4 px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 text-right">
            <span className="text-marigold-600">→</span> Set in Fraunces &amp; JetBrains Mono
          </p>
        </div>
      </main>

      {/* RIGHT — editorial column ============================================ */}
      <aside className="hidden lg:flex relative flex-col justify-between p-12 border-l border-ink-900/10 overflow-hidden bg-cream-100/40">
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage: 'radial-gradient(ellipse 80% 60% at 70% 30%, rgba(230,164,22,0.18), transparent 60%)',
          }}
        />
        {/* hairline grid texture */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgb(12 9 7) 1px, transparent 1px), linear-gradient(to bottom, rgb(12 9 7) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />

        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § Welcome / Issue No. 04
        </p>

        <div className="max-w-xl">
          <h2 className="font-display text-display-sm text-ink-900 [&_em]:wonky leading-[1.02]">
            "We didn't want another <em className="text-marigold-600">SaaS</em>.<br />
            We wanted a place to <em className="text-marigold-600">think.</em>"
          </h2>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
            — From the founding note
          </p>

          {/* tiny stats row */}
          <div className="mt-12 grid grid-cols-3 gap-6 border-t border-ink-900/10 pt-6">
            <Stat n="04" l="Surfaces" />
            <Stat n="2.5" l="Gemini" />
            <Stat n="∞" l="Drafts" />
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          <span>Volume 01</span>
          <span className="flex items-center gap-2">
            <span className="live-dot" />
            <span>Studio open</span>
          </span>
        </div>
      </aside>
    </div>
  );
}

function Stat({ n, l }) {
  return (
    <div>
      <p className="font-display text-3xl text-ink-900 tabular-nums">{n}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
        {l}
      </p>
    </div>
  );
}
