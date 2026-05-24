import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowUpRight, Users } from 'lucide-react';

import { useAuthStore } from '@/store/authStore';
import { workspaceApi } from '@/api/workspaces';
import { apiError } from '@/api/axios';
import Spinner from '@/components/ui/Spinner';

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    workspaceApi
      .list()
      .then((res) => {
        if (active) setWorkspaces(res.data.data.workspaces);
      })
      .catch((err) => toast.error(apiError(err, 'Failed to load workspaces')))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });

  const totalMembers = workspaces.reduce((acc, w) => acc + (w.memberCount || 0), 0);
  const ownerCount = workspaces.filter((w) => w.myRole === 'owner').length;

  return (
    <div className="px-12 py-12 max-w-7xl mx-auto">
      {/* Masthead */}
      <div className="flex items-baseline justify-between border-b border-ink-900/10 pb-4 mb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § Today · {today}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 tabular-nums">
          Vol. 01 / No. 04
        </p>
      </div>

      {/* Headline */}
      <header className="grid lg:grid-cols-12 gap-8 mb-10">
        <div className="lg:col-span-8">
          <p className="eyebrow mb-3">Welcome back</p>
          <h1 className="font-display text-display-sm text-ink-900 leading-[1.0]">
            Hello, <em className="wonky text-marigold-600">{user?.name?.split(' ')[0]}</em>.
            <br />
            <span className="text-ink-500">
              Let's open a page.
            </span>
          </h1>
        </div>
        <div className="lg:col-span-4 flex flex-col justify-end gap-3">
          <Link
            to="/workspaces"
            className="group flex items-center justify-between border-b border-ink-900/15 pb-3 hover:border-marigold-500 transition-colors"
          >
            <span className="font-display text-xl text-ink-900">Open a workspace</span>
            <ArrowUpRight
              className="h-5 w-5 text-marigold-600 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.75}
            />
          </Link>
          <Link
            to="/ai"
            className="group flex items-center justify-between border-b border-ink-900/15 pb-3 hover:border-marigold-500 transition-colors"
          >
            <span className="font-display text-xl text-ink-700 group-hover:text-ink-900">
              Ask the AI desk
            </span>
            <ArrowUpRight
              className="h-5 w-5 text-ink-400 group-hover:text-marigold-600 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.75}
            />
          </Link>
        </div>
      </header>

      {/* Stat row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-ink-900/10 border-y border-ink-900/10 mb-12">
        <Stat n={workspaces.length} label="Workspaces" />
        <Stat n={totalMembers} label="Teammates" />
        <Stat n={ownerCount} label="You own" />
        <Stat n="2.5" label="Gemini" mono />
      </section>

      {/* Workspaces ledger */}
      <section>
        <header className="flex items-end justify-between mb-4 gap-4">
          <div>
            <p className="eyebrow mb-2">§ The ledger</p>
            <h2 className="font-display text-3xl">Your workspaces</h2>
          </div>
          <Link
            to="/workspaces"
            className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500 hover:text-marigold-600 transition-colors"
          >
            Manage all →
          </Link>
        </header>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner tone="marigold" /></div>
        ) : workspaces.length === 0 ? (
          <EmptyLedger />
        ) : (
          <ol className="border-t border-ink-900/10">
            {workspaces.slice(0, 6).map((ws, idx) => (
              <li key={ws._id}>
                <LedgerRow ws={ws} index={idx} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function Stat({ n, label, mono = false }) {
  return (
    <div className="bg-cream-50 px-6 py-7">
      <p className={`text-ink-900 ${mono ? 'font-mono text-3xl' : 'font-display text-4xl'} tabular-nums leading-none`}>
        {n}
      </p>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
        {label}
      </p>
    </div>
  );
}

function LedgerRow({ ws, index }) {
  return (
    <Link
      to={`/workspaces/${ws._id}`}
      className="group grid grid-cols-[40px_1fr_auto_auto] items-center gap-6 px-1 py-5 border-b border-ink-900/10 hover:border-marigold-500 transition-colors animate-fade-up"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <span className="numeral">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="min-w-0">
        <h3 className="font-display text-xl text-ink-900 truncate">
          {ws.name}
          <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 align-middle">
            /{ws.slug}
          </span>
        </h3>
        <p className="mt-1 text-ink-500 text-sm truncate">
          {ws.description || <span className="text-ink-400 italic">No description yet.</span>}
        </p>
      </div>
      <div className="hidden sm:flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
        <Users className="h-3 w-3" strokeWidth={2} />
        <span className="tabular-nums">{ws.memberCount}</span>
      </div>
      <RoleChip role={ws.myRole} />
    </Link>
  );
}

function RoleChip({ role }) {
  const color = {
    owner: 'text-marigold-600 border-marigold-500/40 bg-marigold-50',
    admin: 'text-ink-900 border-ink-900/22',
    member: 'text-ink-600 border-ink-900/15',
    viewer: 'text-ink-500 border-ink-900/12',
  }[role] || 'text-ink-600 border-ink-900/15';
  return (
    <span className={`px-2 py-0.5 border font-mono text-[9px] uppercase tracking-[0.12em] ${color}`}>
      {role}
    </span>
  );
}

function EmptyLedger() {
  return (
    <div className="border border-ink-900/10 px-10 py-16 text-center bg-white/50">
      <p className="eyebrow mb-4">§ Blank page</p>
      <h3 className="font-display text-3xl mb-2">No workspaces yet.</h3>
      <p className="text-ink-500 mb-8 max-w-md mx-auto">
        A workspace is a folder for a single brain. Make one for marketing,
        another for product. Invite a few people.
      </p>
      <Link to="/workspaces" className="btn-primary">Create your first</Link>
    </div>
  );
}
