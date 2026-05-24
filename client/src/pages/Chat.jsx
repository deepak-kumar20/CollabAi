import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { workspaceApi } from "@/api/workspaces";
import { chatApi } from "@/api/chat";
import { apiError } from "@/api/axios";
import { getSocket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";

import ChannelSidebar from "@/components/chat/ChannelSidebar";
import MessageList from "@/components/chat/MessageList";
import MessageInput from "@/components/chat/MessageInput";
import Spinner from "@/components/ui/Spinner";

export default function Chat() {
  const me = useAuthStore((s) => s.user);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(null);
  const [activeChannel, setActiveChannel] = useState(null);
  const [loadingWs, setLoadingWs] = useState(true);
  const [workspaceMembers, setWorkspaceMembers] = useState([]);
  const [channelMembers, setChannelMembers] = useState([]);
  const [loadingWorkspaceMembers, setLoadingWorkspaceMembers] = useState(false);
  const [loadingChannelMembers, setLoadingChannelMembers] = useState(false);

  const channelsByWorkspace = useChatStore((s) => s.channelsByWorkspace);
  const setChannels = useChatStore((s) => s.setChannels);
  const upsertChannel = useChatStore((s) => s.upsertChannel);
  const removeChannel = useChatStore((s) => s.removeChannel);
  const threads = useChatStore((s) => s.threads);
  const setThread = useChatStore((s) => s.setThread);
  const prependMessages = useChatStore((s) => s.prependMessages);
  const appendMessage = useChatStore((s) => s.appendMessage);
  const updateMessage = useChatStore((s) => s.updateMessage);
  const updateReactions = useChatStore((s) => s.updateReactions);
  const markDeleted = useChatStore((s) => s.markDeleted);
  const typingByChannel = useChatStore((s) => s.typingByChannel);
  const setTyping = useChatStore((s) => s.setTyping);
  const onlineByWorkspace = useChatStore((s) => s.onlineByWorkspace);
  const setOnline = useChatStore((s) => s.setOnline);
  const addOnline = useChatStore((s) => s.addOnline);
  const removeOnline = useChatStore((s) => s.removeOnline);

  const wsChannels = channelsByWorkspace[activeWorkspaceId] || {
    channels: [],
    dms: [],
  };
  const onlineUsers = onlineByWorkspace[activeWorkspaceId] || new Set();
  const activeChannelId = activeChannel?._id || null;
  const thread = activeChannelId ? threads[activeChannelId] : null;
  const activeWorkspace =
    workspaces.find((ws) => ws._id === activeWorkspaceId) || null;
  const canCreateChannel =
    activeWorkspace?.myRole && activeWorkspace.myRole !== "viewer";

  useEffect(() => {
    let active = true;
    workspaceApi
      .list()
      .then((res) => {
        if (!active) return;
        const list = res.data.data.workspaces;
        setWorkspaces(list);
        if (list.length > 0 && !activeWorkspaceId)
          setActiveWorkspaceId(list[0]._id);
      })
      .catch((err) => toast.error(apiError(err)))
      .finally(() => active && setLoadingWs(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    chatApi
      .listChannels(activeWorkspaceId)
      .then((res) => {
        const { channels, dms } = res.data.data;
        setChannels(activeWorkspaceId, { channels, dms });
        if (!activeChannel && channels.length > 0)
          setActiveChannel(channels[0]);
      })
      .catch((err) => toast.error(apiError(err)));

    let active = true;
    setLoadingWorkspaceMembers(true);
    workspaceApi
      .get(activeWorkspaceId)
      .then((res) => {
        if (!active) return;
        const members = (res.data.data.workspace.members || [])
          .map((m) => m.user)
          .filter(Boolean);
        setWorkspaceMembers(members);
      })
      .catch((err) => toast.error(apiError(err, "Failed to load members")))
      .finally(() => active && setLoadingWorkspaceMembers(false));

    const socket = getSocket();
    socket?.emit("presence:list", { workspaceId: activeWorkspaceId }, (res) => {
      if (res?.ok) setOnline(activeWorkspaceId, res.online);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkspaceId]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const onMessage = ({ message }) => appendMessage(message.channel, message);
    const onEdit = ({ message }) => updateMessage(message.channel, message);
    const onDelete = ({ messageId, channelId, deletedBy, deletedAt }) =>
      markDeleted(channelId, messageId, deletedBy, deletedAt);
    const onReaction = ({ messageId, reactions }) => {
      Object.keys(useChatStore.getState().threads).forEach((chId) => {
        const t = useChatStore.getState().threads[chId];
        if (t.messages.some((m) => m._id === messageId)) {
          updateReactions(chId, messageId, reactions);
        }
      });
    };
    const onTyping = ({ channelId, userId, isTyping }) => {
      if (userId === me?._id) return;
      setTyping(channelId, userId, isTyping);
    };
    const onOnline = ({ userId }) => addOnline(userId);
    const onOffline = ({ userId }) => removeOnline(userId);

    const onChannelCreated = ({ workspaceId, channel }) => {
      if (!workspaceId || !channel) return;
      upsertChannel(workspaceId, channel);
      if (!activeChannelId && workspaceId === activeWorkspaceId) {
        setActiveChannel(channel);
      }
    };

    const onChannelUpdated = ({ workspaceId, channel }) => {
      if (!workspaceId || !channel) return;
      upsertChannel(workspaceId, channel);
      if (activeChannelId === channel._id) setActiveChannel(channel);
    };

    const onChannelDeleted = ({ workspaceId, channelId }) => {
      if (!workspaceId || !channelId) return;
      removeChannel(workspaceId, channelId);
      if (activeChannelId === channelId) setActiveChannel(null);
    };

    socket.on("chat:message", onMessage);
    socket.on("chat:edit", onEdit);
    socket.on("chat:delete", onDelete);
    socket.on("chat:reaction", onReaction);
    socket.on("chat:typing", onTyping);
    socket.on("presence:online", onOnline);
    socket.on("presence:offline", onOffline);
    socket.on("channel:created", onChannelCreated);
    socket.on("channel:updated", onChannelUpdated);
    socket.on("channel:deleted", onChannelDeleted);

    return () => {
      socket.off("chat:message", onMessage);
      socket.off("chat:edit", onEdit);
      socket.off("chat:delete", onDelete);
      socket.off("chat:reaction", onReaction);
      socket.off("chat:typing", onTyping);
      socket.off("presence:online", onOnline);
      socket.off("presence:offline", onOffline);
      socket.off("channel:created", onChannelCreated);
      socket.off("channel:updated", onChannelUpdated);
      socket.off("channel:deleted", onChannelDeleted);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    me?._id,
    activeWorkspaceId,
    activeChannelId,
    upsertChannel,
    removeChannel,
    addOnline,
    removeOnline,
    setTyping,
  ]);

  useEffect(() => {
    if (!activeChannelId) return undefined;
    const channelId = activeChannelId;
    const socket = getSocket();
    if (!socket) return undefined;
    socket.emit("chat:join", { channelId });
    if (!threads[channelId]) {
      setThread(channelId, { loading: true, messages: [] });
      chatApi
        .history(channelId, { limit: 50 })
        .then((res) => {
          const { messages, nextCursor, hasMore } = res.data.data;
          setThread(channelId, {
            messages,
            nextCursor,
            hasMore,
            loading: false,
          });
        })
        .catch((err) => {
          setThread(channelId, { loading: false });
          toast.error(apiError(err));
        });
    }
    return () => {
      socket.emit("chat:leave", { channelId });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChannelId]);

  useEffect(() => {
    let active = true;
    if (!activeChannel) {
      setChannelMembers([]);
      return () => {
        active = false;
      };
    }

    if (activeChannel.type === "dm") {
      setChannelMembers(activeChannel.members || []);
      return () => {
        active = false;
      };
    }

    if (activeChannel.isPrivate) {
      setLoadingChannelMembers(true);
      chatApi
        .getChannel(activeChannel._id)
        .then((res) => {
          if (!active) return;
          setChannelMembers(res.data.data.channel.members || []);
        })
        .catch((err) =>
          toast.error(apiError(err, "Failed to load channel members")),
        )
        .finally(() => active && setLoadingChannelMembers(false));
      return () => {
        active = false;
      };
    }

    setChannelMembers(workspaceMembers);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeChannelId,
    activeChannel?.type,
    activeChannel?.isPrivate,
    workspaceMembers,
  ]);

  const loadOlder = useCallback(async () => {
    if (!activeChannel) return;
    const channelId = activeChannel._id;
    const current = useChatStore.getState().threads[channelId];
    if (!current?.nextCursor || !current.hasMore) return;
    setThread(channelId, { loading: true });
    try {
      const res = await chatApi.history(channelId, {
        limit: 50,
        before: current.nextCursor,
      });
      const { messages, nextCursor, hasMore } = res.data.data;
      prependMessages(channelId, messages, nextCursor, hasMore);
    } catch (err) {
      setThread(channelId, { loading: false });
      toast.error(apiError(err));
    }
  }, [activeChannel, prependMessages, setThread]);

  const send = useCallback(
    async (_content, payload) => {
      if (!activeChannel) return;
      getSocket()?.emit(
        "chat:send",
        {
          channelId: activeChannel._id,
          content: payload.content,
          attachments: payload.attachments,
        },
        (res) => {
          if (!res?.ok) toast.error(res?.error || "Failed to send");
        },
      );
    },
    [activeChannel],
  );

  const emitTyping = useCallback(
    (isTyping) => {
      if (!activeChannel) return;
      getSocket()?.emit("chat:typing", {
        channelId: activeChannel._id,
        isTyping,
      });
    },
    [activeChannel],
  );

  const react = useCallback((messageId, emoji) => {
    getSocket()?.emit("chat:react", { messageId, emoji });
  }, []);

  const editMsg = useCallback((messageId, content) => {
    getSocket()?.emit("chat:edit", { messageId, content });
  }, []);

  const deleteMsg = useCallback((messageId) => {
    if (!confirm("Delete this message?")) return;
    getSocket()?.emit("chat:delete", { messageId });
  }, []);

  const typingUsers = useMemo(() => {
    if (!activeChannel) return [];
    const ids = Array.from(typingByChannel[activeChannel._id] || []);
    const lookup = new Map();
    (activeChannel.members || []).forEach((m) => {
      if (m && m._id) lookup.set(m._id, m.name);
    });
    return ids.map((id) => lookup.get(id) || "Someone");
  }, [typingByChannel, activeChannel]);

  const membersForChannel = useMemo(() => {
    if (!activeChannel) return [];
    if (activeChannel.type === "dm") return activeChannel.members || [];
    if (activeChannel.isPrivate) return channelMembers || [];
    return workspaceMembers || [];
  }, [activeChannel, channelMembers, workspaceMembers]);

  const memberCount = membersForChannel.length;

  const isMembersLoading = activeChannel
    ? activeChannel.isPrivate
      ? loadingChannelMembers
      : loadingWorkspaceMembers
    : false;

  if (loadingWs) {
    return (
      <div className="flex justify-center items-center h-full">
        <Spinner tone="marigold" />
      </div>
    );
  }
  if (workspaces.length === 0) {
    return (
      <div className="p-10 max-w-3xl">
        <p className="eyebrow mb-3">§ Chat</p>
        <h1 className="font-display text-display-sm leading-tight">
          No room yet.
        </h1>
        <p className="mt-3 text-ink-500">
          Create a workspace first, then start a channel.
        </p>
      </div>
    );
  }

  const otherDmUser =
    activeChannel?.type === "dm"
      ? (activeChannel.members || []).find((m) => m._id !== me?._id)
      : null;
  const isDM = activeChannel?.type === "dm";

  return (
    <div className="flex h-full">
      <ChannelSidebar
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onWorkspaceChange={(id) => {
          setActiveWorkspaceId(id);
          setActiveChannel(null);
        }}
        channels={wsChannels.channels}
        dms={wsChannels.dms}
        activeChannelId={activeChannel?._id}
        onChannelSelect={setActiveChannel}
        onlineUsers={onlineUsers}
        canCreateChannel={canCreateChannel}
        onChannelCreated={(ch) => {
          upsertChannel(activeWorkspaceId, ch);
          setActiveChannel(ch);
        }}
        onDMStarted={(ch) => {
          upsertChannel(activeWorkspaceId, ch);
          setActiveChannel(ch);
        }}
      />

      <main className="flex-1 flex flex-col bg-cream-50 min-w-0">
        <header className="border-b border-ink-900/10 px-6 py-3 flex items-center justify-between gap-4 bg-cream-50/90 backdrop-blur sticky top-0 z-10">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 mb-0.5">
              {isDM
                ? "Direct message"
                : activeChannel?.isPrivate
                  ? "Private channel"
                  : "Channel"}
            </p>
            <h2 className="font-display text-xl truncate flex items-center gap-2 text-ink-900">
              {isDM ? (
                <>
                  <Dot online={onlineUsers.has(otherDmUser?._id)} />
                  {otherDmUser?.name || "Direct message"}
                </>
              ) : activeChannel ? (
                <>
                  <span className="text-marigold-600">#</span>
                  {activeChannel.name}
                </>
              ) : (
                <span className="text-ink-400">Select a room</span>
              )}
            </h2>
            {activeChannel?.description && (
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 mt-1 truncate">
                {activeChannel.description}
              </p>
            )}
          </div>
          {activeChannel && !isDM && (
            <span className="hidden md:inline-block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
              {memberCount} members
            </span>
          )}
        </header>

        {activeChannel ? (
          <>
            <MembersBar
              members={membersForChannel}
              loading={isMembersLoading}
              onlineUsers={onlineUsers}
            />
            <MessageList
              messages={thread?.messages || []}
              currentUserId={me?._id}
              onReact={react}
              onEdit={editMsg}
              onDelete={deleteMsg}
              onLoadMore={loadOlder}
              hasMore={thread?.hasMore}
              loading={thread?.loading}
            />
            <TypingIndicator names={typingUsers} />
            <MessageInput
              placeholder={
                isDM
                  ? `Message ${otherDmUser?.name}`
                  : `Message #${activeChannel.name}`
              }
              onSend={send}
              onTyping={emitTyping}
            />
          </>
        ) : (
          <div className="flex-1 grid place-items-center text-ink-400">
            <div className="text-center">
              <p className="eyebrow mb-3">§ Empty room</p>
              <p className="font-display text-2xl">Choose a channel or DM →</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Dot({ online }) {
  return (
    <span
      className={`h-2 w-2 rounded-full ${online ? "bg-moss-500" : "bg-ink-300"}`}
      title={online ? "Online" : "Offline"}
    />
  );
}

function TypingIndicator({ names }) {
  if (!names || names.length === 0) return <div className="h-6" />;
  const label =
    names.length === 1
      ? `${names[0]} is typing…`
      : names.length === 2
        ? `${names[0]} and ${names[1]} are typing…`
        : "Several people are typing…";
  return (
    <div className="px-6 h-6 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 flex items-center gap-2">
      <span className="flex gap-0.5">
        <span className="h-1 w-1 rounded-full bg-marigold-500 animate-bounce" />
        <span className="h-1 w-1 rounded-full bg-marigold-500 animate-bounce [animation-delay:0.15s]" />
        <span className="h-1 w-1 rounded-full bg-marigold-500 animate-bounce [animation-delay:0.3s]" />
      </span>
      {label}
    </div>
  );
}

function MembersBar({ members, loading, onlineUsers }) {
  if (loading) {
    return (
      <div className="border-b border-ink-900/10 bg-cream-50/80">
        <div className="px-6 py-2 flex items-center gap-2">
          <Spinner tone="marigold" className="h-4 w-4" />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
            Loading members…
          </span>
        </div>
      </div>
    );
  }

  if (!members || members.length === 0) {
    return (
      <div className="border-b border-ink-900/10 bg-cream-50/80">
        <div className="px-6 py-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
            No members to show
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-ink-900/10 bg-cream-50/80">
      <div className="px-6 py-2 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          Members ({members.length})
        </span>
        <div className="flex flex-wrap gap-2">
          {members.map((m) => {
            const name = m?.name || "Member";
            const id = m?._id || name;
            const online = onlineUsers?.has?.(m?._id);
            return (
              <span
                key={id}
                className="flex items-center gap-2 px-2 py-1 border border-ink-900/12 bg-white/70 text-ink-700"
              >
                <span className="h-5 w-5 grid place-items-center font-mono text-[9px] uppercase bg-ink-900/[0.06] border border-ink-900/12">
                  {name.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs truncate max-w-[120px]">{name}</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${online ? "bg-moss-500" : "bg-ink-300"}`}
                  title={online ? "Online" : "Offline"}
                />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
