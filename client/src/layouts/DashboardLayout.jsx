import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  FolderOpen,
  FileText,
  MessageSquare,
  Sparkles,
  LogOut,
  Settings2,
} from 'lucide-react';

import { useAuthStore } from '@/store/authStore';
import { disconnectSocket } from '@/lib/socket';
import { Logo } from '@/pages/Landing';

const sections = [
  {
    label: 'Studio',
    items: [
      { to: '/dashboard',  label: 'Today',      Icon: LayoutDashboard },
      { to: '/workspaces', label: 'Workspaces', Icon: FolderOpen },
      { to: '/documents',  label: 'Documents',  Icon: FileText },
    ],
  },
  {
    label: 'Talk',
    items: [
      { to: '/chat',       label: 'Chat',       Icon: MessageSquare },
      { to: '/ai',         label: 'AI desk',    Icon: Sparkles },
    ],
  },
];

export default function DashboardLayout() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const handleLogout = () => {
    disconnectSocket();
    clearAuth();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-screen bg-cream-50 text-ink-900">
      {/* RAIL ================================================================ */}
      <aside className="w-[280px] shrink-0 border-r border-ink-900/10 flex flex-col bg-cream-100/60 backdrop-blur-sm">
        {/* Wordmark */}
        <div className="h-[68px] px-6 flex items-center justify-between border-b border-ink-900/10">
          <div className="flex items-center gap-3">
            <Logo size={26} />
            <span className="font-display text-lg tracking-tight text-ink-900">CollabAI</span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
            v0.4
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-6 px-3">
          {sections.map((section) => (
            <div key={section.label} className="mb-8">
              <p className="px-3 mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-400">
                § {section.label}
              </p>
              {section.items.map((it) => (
                <NavItem key={it.to} {...it} />
              ))}
            </div>
          ))}
        </nav>

        {/* Account block */}
        <div className="border-t border-ink-900/10 p-3 space-y-1">
          <div className="flex items-center gap-3 px-2.5 py-2.5">
            <Avatar name={user?.name} />
            <div className="flex-1 min-w-0">
              <p className="text-[14px] truncate text-ink-900 font-medium">{user?.name}</p>
              <p
                className="text-[12px] truncate text-ink-400 leading-tight"
                title={user?.email}
              >
                {user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="w-full flex items-center gap-3 px-2.5 py-2 text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.04] transition-colors text-[14px]"
            title="Settings (coming soon)"
          >
            <Settings2 className="h-4 w-4" strokeWidth={1.75} />
            <span>Settings</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-2.5 py-2 text-ink-500 hover:text-vermillion-500 hover:bg-vermillion-500/10 transition-colors text-[14px]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* CONTENT ============================================================ */}
      <main className="flex-1 overflow-auto grain">
        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, label, Icon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          'group relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-[14px] transition-colors',
          isActive
            ? 'text-ink-900 bg-ink-900/[0.06]'
            : 'text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.04]',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute left-0 top-2 bottom-2 w-[2px] bg-marigold-500" />
          )}
          <Icon
            className={`h-4 w-4 ${isActive ? 'text-marigold-600' : 'text-ink-400'}`}
            strokeWidth={isActive ? 2.25 : 1.75}
          />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

function Avatar({ name }) {
  const initial = (name || 'U').charAt(0).toUpperCase();
  return (
    <span
      className="h-9 w-9 rounded-sm grid place-items-center font-display text-base bg-marigold-400 text-ink-950"
      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.18)' }}
    >
      {initial}
    </span>
  );
}
