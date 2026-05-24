import { useEffect, useState } from "react";
import clsx from "clsx";
import toast from "react-hot-toast";
import { Plus, Hash, Lock, Loader2 } from "lucide-react";

import { chatApi } from "@/api/chat";
import { workspaceApi } from "@/api/workspaces";
import { apiError } from "@/api/axios";
import { useAuthStore } from "@/store/authStore";

export default function ChannelSidebar({
  workspaces,
  activeWorkspaceId,
  onWorkspaceChange,
  channels,
  dms,
  activeChannelId,
  onChannelSelect,
  onlineUsers,
  canCreateChannel,
  onChannelCreated,
  onDMStarted,
}) {
  const me = useAuthStore((s) => s.user);
  const [showCreate, setShowCreate] = useState(false);
  const [showNewDM, setShowNewDM] = useState(false);

  return (
    <aside className="w-[268px] shrink-0 border-r border-ink-900/10 flex flex-col h-full bg-cream-100/60 backdrop-blur-sm">
      {/* Workspace switcher */}
      <div className="px-4 py-4 border-b border-ink-900/10">
        <label className="label">Workspace</label>
        <select
          value={activeWorkspaceId || ""}
          onChange={(e) => onWorkspaceChange(e.target.value)}
          className="w-full bg-white text-ink-900 px-2.5 py-1.5 text-sm border border-ink-900/12 focus:border-marigold-500 outline-none transition-colors font-display"
        >
          <option value="" disabled>
            Select…
          </option>
          {workspaces.map((ws) => (
            <option key={ws._id} value={ws._id}>
              {ws.name}
            </option>
          ))}
        </select>
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        <Section
          title="Channels"
          action={
            activeWorkspaceId && (
              <button
                onClick={() => canCreateChannel && setShowCreate((v) => !v)}
                className={clsx(
                  "transition-colors",
                  canCreateChannel
                    ? "text-ink-400 hover:text-marigold-600"
                    : "text-ink-300 cursor-not-allowed",
                )}
                title={
                  canCreateChannel
                    ? "New channel"
                    : "Viewer access cannot create channels"
                }
                disabled={!canCreateChannel}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            )
          }
        >
          {!canCreateChannel && activeWorkspaceId && (
            <p className="px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              Viewer access · cannot create channels
            </p>
          )}
          {showCreate && (
            <CreateChannelForm
              workspaceId={activeWorkspaceId}
              onCancel={() => setShowCreate(false)}
              onCreated={(ch) => {
                setShowCreate(false);
                onChannelCreated?.(ch);
              }}
            />
          )}
          {channels.length === 0 && !showCreate && (
            <p className="px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              No channels yet
            </p>
          )}
          {channels.map((c) => (
            <ChannelRow
              key={c._id}
              active={activeChannelId === c._id}
              onClick={() => onChannelSelect(c)}
            >
              {c.isPrivate ? (
                <Lock
                  className="h-3 w-3 text-ink-400 shrink-0"
                  strokeWidth={2}
                />
              ) : (
                <Hash
                  className="h-3.5 w-3.5 text-ink-400 shrink-0"
                  strokeWidth={2}
                />
              )}
              <span className="truncate">{c.name}</span>
            </ChannelRow>
          ))}
        </Section>

        <Section
          title="Direct messages"
          action={
            activeWorkspaceId && (
              <button
                onClick={() => setShowNewDM((v) => !v)}
                className="text-ink-400 hover:text-marigold-600 transition-colors"
                title="New DM"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            )
          }
        >
          {showNewDM && (
            <NewDMForm
              workspaceId={activeWorkspaceId}
              onCancel={() => setShowNewDM(false)}
              onCreated={(ch) => {
                setShowNewDM(false);
                onDMStarted?.(ch);
              }}
            />
          )}
          {dms.length === 0 && !showNewDM && (
            <p className="px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              No DMs yet
            </p>
          )}
          {dms.map((c) => {
            const other =
              (c.members || []).find((m) => m._id !== me?._id) ||
              c.members?.[0];
            const isOnline = other && onlineUsers?.has?.(other._id);
            return (
              <ChannelRow
                key={c._id}
                active={activeChannelId === c._id}
                onClick={() => onChannelSelect(c)}
              >
                <span className="relative shrink-0">
                  <span className="h-5 w-5 grid place-items-center font-mono text-[9px] uppercase bg-ink-900/[0.06] border border-ink-900/12 text-ink-700">
                    {(other?.name || "?").charAt(0).toUpperCase()}
                  </span>
                  <span
                    className={clsx(
                      "absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full ring-2 ring-cream-100",
                      isOnline ? "bg-moss-500" : "bg-ink-300",
                    )}
                  />
                </span>
                <span className="truncate">
                  {other?.name || "Direct message"}
                </span>
              </ChannelRow>
            );
          })}
        </Section>
      </nav>
    </aside>
  );
}

function Section({ title, action, children }) {
  return (
    <div className="mb-5">
      <div className="px-4 mb-1.5 flex items-center justify-between h-5">
        <h3 className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § {title}
        </h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function ChannelRow({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "relative w-full text-left pl-5 pr-3 py-1.5 text-[13px] flex items-center gap-2 transition-colors",
        active
          ? "text-ink-900 bg-ink-900/[0.06]"
          : "text-ink-600 hover:text-ink-900 hover:bg-ink-900/[0.04]",
      )}
    >
      {active && (
        <span className="absolute left-0 top-1 bottom-1 w-[2px] bg-marigold-500" />
      )}
      {children}
    </button>
  );
}

function CreateChannelForm({ workspaceId, onCancel, onCreated }) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await chatApi.createChannel(workspaceId, {
        name: name.trim().toLowerCase().replace(/\s+/g, "-"),
      });
      onCreated?.(res.data.data.channel);
    } catch (err) {
      toast.error(apiError(err, "Could not create channel"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="px-4 py-2 space-y-2">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="channel-name"
        className="w-full bg-white text-ink-900 px-2 py-1.5 text-sm border border-ink-900/12 focus:border-marigold-500 outline-none font-mono placeholder:text-ink-400"
      />
      <div className="flex gap-1">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1 px-3 py-1 bg-marigold-400 text-ink-950 hover:bg-marigold-300 font-mono text-[10px] uppercase tracking-[0.12em] disabled:opacity-50"
        >
          {loading && (
            <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.5} />
          )}
          Create
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1 text-ink-500 hover:text-ink-900 font-mono text-[10px] uppercase tracking-[0.12em]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function NewDMForm({ workspaceId, onCancel, onCreated }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const me = useAuthStore((s) => s.user);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await workspaceApi.get(workspaceId);
        if (!active) return;
        setMembers(
          (res.data.data.workspace.members || [])
            .map((m) => m.user)
            .filter((u) => u && u._id !== me?._id),
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      active = false;
    };
  }, [workspaceId, me?._id]);

  const start = async (userId) => {
    setLoading(true);
    try {
      const res = await chatApi.startDM(workspaceId, userId);
      onCreated?.(res.data.data.channel);
    } catch (err) {
      toast.error(apiError(err, "Could not start DM"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 py-2 max-h-48 overflow-y-auto space-y-0.5">
      {members.length === 0 ? (
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 py-1">
          No other members
        </p>
      ) : (
        members.map((u) => (
          <button
            key={u._id}
            disabled={loading}
            onClick={() => start(u._id)}
            className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-ink-700 hover:text-ink-900 hover:bg-ink-900/[0.04] text-left transition-colors"
          >
            <span className="h-5 w-5 grid place-items-center font-mono text-[9px] uppercase bg-ink-900/[0.06] border border-ink-900/12 text-ink-700">
              {u.name.charAt(0).toUpperCase()}
            </span>
            <span className="truncate">{u.name}</span>
          </button>
        ))
      )}
      <button
        onClick={onCancel}
        className="mt-1 px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 hover:text-ink-900"
      >
        Cancel
      </button>
    </div>
  );
}
