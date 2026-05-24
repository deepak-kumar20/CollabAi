import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CornerDownLeft,
  Feather,
  MessageSquareDot,
  Sparkles,
  Users,
} from "lucide-react";

const chapters = [
  {
    no: "01",
    title: "A live document",
    eyebrow: "Edit together",
    body: "Cursors with names. Conflict-free merges. The page updates as your collaborator thinks. You will forget you are not in the same room.",
    Icon: Feather,
  },
  {
    no: "02",
    title: "Quieter than Slack",
    eyebrow: "Talk less, say more",
    body: "Channels and direct messages with reactions, typing presence and an inbox that respects your attention. Notifications when they matter.",
    Icon: MessageSquareDot,
  },
  {
    no: "03",
    title: "An editor that thinks",
    eyebrow: "AI, but tasteful",
    body: "Summarise the doc. Improve a paragraph. Generate a draft. The assistant sits beside the page, not in your face.",
    Icon: Sparkles,
  },
  {
    no: "04",
    title: "Workspaces, not silos",
    eyebrow: "Roles & rooms",
    body: "Owner, admin, member, viewer — the four words you actually need. Switch workspaces like turning a page.",
    Icon: Users,
  },
];

const marqueeWords = [
  "documents",
  "channels",
  "cursors",
  "presence",
  "reactions",
  "workspaces",
  "invitations",
  "attachments",
  "history",
  "drafts",
  "mentions",
  "awareness",
  "autosave",
  "roles",
  "sessions",
];

export default function Landing() {
  return (
    <div className="min-h-screen relative overflow-hidden grain">
      <TopBar />

      {/* HERO ============================================================ */}
      <section className="relative max-w-[1280px] mx-auto px-6 lg:px-10 pt-16 pb-24">
        <div className="grid lg:grid-cols-12 gap-6 items-end">
          {/* The headline — the whole point */}
          <h1 className="lg:col-span-12 font-display text-display-lg text-ink-900 [&_em]:wonky">
            Where your team <em className="text-marigold-600">thinks</em> out
            loud,
            <br />
            <span className="text-ink-500">
              and the page{" "}
              <span className="marker text-ink-900">remembers</span>.
            </span>
          </h1>
        </div>

        {/* Sub & CTAs */}
        <div className="mt-14 grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 lg:col-start-4">
            <div className="rule mb-4" />
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
              A workspace, in one tab
            </p>
            <p className="mt-3 text-ink-700 leading-relaxed text-[15px]">
              A document editor, a chat room and an AI collaborator — under one
              login. Built so a small team can move like a small team, again.
            </p>
          </div>

          <div className="lg:col-span-5 lg:col-start-8 flex flex-col items-end">
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="btn-primary group">
                Open the studio
                <ArrowUpRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2.5}
                />
              </Link>
              <Link to="/login" className="btn-secondary">
                I have an account
                <CornerDownLeft
                  className="h-3.5 w-3.5 opacity-60"
                  strokeWidth={2.5}
                />
              </Link>
            </div>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              No credit card · No invite required
            </p>
          </div>
        </div>

        {/* HERO ARTEFACT — the "page" peek */}
        <PaperPeek />
      </section>

      <Marquee />

      {/* CHAPTERS ======================================================== */}
      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 py-24">
        <header className="flex items-end justify-between mb-12 gap-8 flex-wrap">
          <div>
            <p className="eyebrow mb-3">§ Inside the issue</p>
            <h2 className="font-display text-display-sm max-w-2xl">
              Four small ideas that add up to a{" "}
              <em className="wonky text-marigold-600">workspace</em>.
            </h2>
          </div>
          <p className="font-mono text-[11px] text-ink-400 tabular-nums">
            Set in Fraunces &amp; JetBrains Mono — printed via Tailwind v3.
          </p>
        </header>

        <div className="grid md:grid-cols-2 gap-x-10 gap-y-16">
          {chapters.map((c, idx) => (
            <Chapter key={c.no} {...c} index={idx} />
          ))}
        </div>
      </section>

      {/* PRINCIPLES ====================================================== */}
      <section className="border-t border-ink-900/10 py-20">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-8">
          <p className="eyebrow lg:col-span-3">§ House rules</p>
          <div className="lg:col-span-9">
            <p className="font-display text-2xl md:text-3xl leading-snug text-ink-700 max-w-3xl">
              Software that{" "}
              <em className="text-marigold-600 wonky">disappears</em> into the
              work. Few colours. One typeface for thought, one for facts. Cursor
              positions before badges.{" "}
              <em className="text-ink-900">Borders, not shadows.</em>
            </p>
            <dl className="mt-12 grid sm:grid-cols-3 gap-x-8 gap-y-6">
              <Principle k="One" label="Accent only">
                Marigold is reserved for the action you actually want.
              </Principle>
              <Principle k="Two" label="Read first">
                Documents render on cream paper. Always. Even at 2 a.m.
              </Principle>
              <Principle k="Three" label="Mono for meta">
                Timestamps, roles and IDs deserve their own typeface.
              </Principle>
            </dl>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

/* ================== components ================== */

function TopBar() {
  return (
    <header className="relative z-10 border-b border-ink-900/10">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <Logo />
          <span className="font-display text-lg tracking-tight">CollabAI</span>
        </Link>
        <nav className="flex items-center gap-1">
          <a
            href="#chapters"
            className="hidden md:inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500 hover:text-ink-900 px-3 py-2 transition-colors"
          >
            Read
          </a>
          <Link to="/login" className="btn-ghost">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary">
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Logo({ size = 26 }) {
  return (
    <span
      className="grid place-items-center bg-marigold-400 text-ink-950 font-display font-bold"
      style={{
        width: size,
        height: size,
        borderRadius: 3,
        fontSize: size * 0.55,
        lineHeight: 1,
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1px 0 rgba(0,0,0,0.2)",
      }}
    >
      C
    </span>
  );
}

function PaperPeek() {
  return (
    <div className="mt-20 relative">
      <div className="absolute -left-4 top-6 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 hidden lg:block">
        Fig. 1
      </div>
      <div
        className="paper relative max-w-3xl mx-auto px-10 py-10 grain"
        style={{
          borderRadius: 2,
          boxShadow:
            "0 30px 60px -20px rgba(12,9,7,0.20), 0 0 0 1px rgba(12,9,7,0.08)",
          transform: "rotate(-0.3deg)",
        }}
      >
        {/* doc chrome */}
        <div className="flex items-center justify-between mb-8 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          <span>Document / 2026-05-22</span>
          <span className="flex items-center gap-2">
            <span className="live-dot" />
            <span className="text-vermillion-500">2 editing</span>
          </span>
        </div>

        <h3 className="font-display text-3xl text-ink-900 leading-tight">
          Q3 launch — campaign brief
        </h3>
        <p className="mt-4 text-ink-700 leading-relaxed">
          Two writers can edit this paragraph at the same time without stepping
          on each other.{" "}
          <span className="relative inline-block">
            Words like this one are typed by a teammate
            <span
              className="absolute -top-5 left-0 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-cream-50"
              style={{ background: "#dc3a2b" }}
            >
              Riya
            </span>
            <span className="inline-block w-0.5 h-4 bg-vermillion-500 ml-0.5 align-middle animate-cursor-blink" />
          </span>{" "}
          while you keep writing here.
        </p>
        <p className="mt-3 text-ink-700/85 leading-relaxed">
          The AI sidebar, idle for now, will{" "}
          <span className="marker">summarise this brief</span> once you ask — or
          generate the next paragraph in the same voice.
        </p>

        <div className="mt-8 flex items-center justify-between pt-5 border-t border-ink-900/10">
          <div className="flex -space-x-1.5">
            {["K", "R", "D"].map((c, i) => (
              <span
                key={c}
                className="h-6 w-6 rounded-full grid place-items-center font-mono text-[10px] text-cream-50 border-2 border-cream-100"
                style={{ background: ["#dc3a2b", "#c98a0d", "#1f1d1a"][i] }}
              >
                {c}
              </span>
            ))}
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
            Autosaved · 4s ago
          </span>
        </div>
      </div>
    </div>
  );
}

function Marquee() {
  const row = [...marqueeWords, ...marqueeWords];
  return (
    <div className="border-y border-ink-900/10 overflow-hidden py-4">
      <div className="flex gap-10 animate-marquee whitespace-nowrap will-change-transform">
        {row.map((w, i) => (
          <span
            key={i}
            className="font-display text-2xl text-ink-900/25 [&:nth-child(3n)]:text-marigold-600 [&:nth-child(5n)]:italic"
          >
            {w} &nbsp;·
          </span>
        ))}
      </div>
    </div>
  );
}

function Chapter({ no, title, eyebrow, body, Icon, index }) {
  return (
    <article
      className="grid grid-cols-[auto_1fr] gap-x-6 animate-fade-up"
      id={index === 0 ? "chapters" : undefined}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="flex flex-col items-end pt-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 tabular-nums">
          {no}
        </span>
        <span className="mt-3 h-8 w-8 grid place-items-center border border-ink-900/15 text-marigold-600">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
        </span>
      </div>
      <div>
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h3 className="font-display text-3xl leading-tight text-ink-900">
          {title}
        </h3>
        <p className="mt-3 text-ink-600 leading-relaxed max-w-md">{body}</p>
      </div>
    </article>
  );
}

function Principle({ k, label, children }) {
  return (
    <div>
      <dt className="flex items-baseline gap-2 mb-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-marigold-600">
          §&nbsp;{k}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          {label}
        </span>
      </dt>
      <dd className="font-display text-lg leading-snug text-ink-800">
        {children}
      </dd>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-ink-900/10">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <p className="font-display text-3xl leading-tight max-w-md">
            Made for teams that prefer reading over{" "}
            <em className="wonky text-marigold-600">scrolling</em>.
          </p>
        </div>
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
          <FooterCol title="Studio">
            <a href="#">Documents</a>
            <a href="#">Chat</a>
            <a href="#">AI</a>
          </FooterCol>
          <FooterCol title="Editorial">
            <a href="#">Principles</a>
            <a href="#">Changelog</a>
            <a href="#">Roadmap</a>
          </FooterCol>
          <FooterCol title="Stack">
            <span className="text-ink-400">React · Yjs</span>
            <span className="text-ink-400">Socket.io</span>
            <span className="text-ink-400">Gemini</span>
          </FooterCol>
        </div>
      </div>
      <div className="border-t border-ink-900/10">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-5 flex justify-between items-center font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          <span>© {new Date().getFullYear()} CollabAI Studio</span>
          <span>MERN · Yjs · Gemini 2.5 Flash Lite</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 mb-3">
        {title}
      </p>
      <ul className="space-y-2 text-ink-700 [&_a]:transition-colors [&_a:hover]:text-marigold-600">
        {Array.isArray(children) ? (
          children.map((c, i) => <li key={i}>{c}</li>)
        ) : (
          <li>{children}</li>
        )}
      </ul>
    </div>
  );
}
