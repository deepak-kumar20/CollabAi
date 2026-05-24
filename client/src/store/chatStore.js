import { create } from "zustand";

export const useChatStore = create((set, get) => ({
  // workspace -> { channels, dms }
  channelsByWorkspace: {},
  // channelId -> { messages: [], nextCursor, hasMore, loading }
  threads: {},
  // channelId -> Set of userIds currently typing
  typingByChannel: {},
  // workspace -> Set of online userIds
  onlineByWorkspace: {},

  setChannels: (workspaceId, payload) =>
    set((s) => ({
      channelsByWorkspace: {
        ...s.channelsByWorkspace,
        [workspaceId]: payload,
      },
    })),

  upsertChannel: (workspaceId, channel) =>
    set((s) => {
      const existing = s.channelsByWorkspace[workspaceId] || {
        channels: [],
        dms: [],
      };
      const key = channel.type === "dm" ? "dms" : "channels";
      const list = existing[key].filter((c) => c._id !== channel._id);
      return {
        channelsByWorkspace: {
          ...s.channelsByWorkspace,
          [workspaceId]: { ...existing, [key]: [channel, ...list] },
        },
      };
    }),

  removeChannel: (workspaceId, channelId) =>
    set((s) => {
      const existing = s.channelsByWorkspace[workspaceId] || {
        channels: [],
        dms: [],
      };
      return {
        channelsByWorkspace: {
          ...s.channelsByWorkspace,
          [workspaceId]: {
            channels: existing.channels.filter((c) => c._id !== channelId),
            dms: existing.dms.filter((c) => c._id !== channelId),
          },
        },
      };
    }),

  setThread: (channelId, data) =>
    set((s) => ({
      threads: {
        ...s.threads,
        [channelId]: { ...(s.threads[channelId] || {}), ...data },
      },
    })),

  prependMessages: (channelId, messages, nextCursor, hasMore) =>
    set((s) => {
      const prev = s.threads[channelId] || { messages: [] };
      const existingIds = new Set(prev.messages.map((m) => m._id));
      const merged = [
        ...messages.filter((m) => !existingIds.has(m._id)),
        ...prev.messages,
      ];
      return {
        threads: {
          ...s.threads,
          [channelId]: {
            messages: merged,
            nextCursor,
            hasMore,
            loading: false,
          },
        },
      };
    }),

  appendMessage: (channelId, message) =>
    set((s) => {
      const prev = s.threads[channelId] || { messages: [], hasMore: false };
      if (prev.messages.some((m) => m._id === message._id)) return {};
      return {
        threads: {
          ...s.threads,
          [channelId]: { ...prev, messages: [...prev.messages, message] },
        },
      };
    }),

  updateMessage: (channelId, message) =>
    set((s) => {
      const prev = s.threads[channelId];
      if (!prev) return {};
      return {
        threads: {
          ...s.threads,
          [channelId]: {
            ...prev,
            messages: prev.messages.map((m) =>
              m._id === message._id ? message : m,
            ),
          },
        },
      };
    }),

  updateReactions: (channelId, messageId, reactions) =>
    set((s) => {
      const prev = s.threads[channelId];
      if (!prev) return {};
      return {
        threads: {
          ...s.threads,
          [channelId]: {
            ...prev,
            messages: prev.messages.map((m) =>
              m._id === messageId ? { ...m, reactions } : m,
            ),
          },
        },
      };
    }),

  markDeleted: (channelId, messageId, deletedBy, deletedAt) =>
    set((s) => {
      const prev = s.threads[channelId];
      if (!prev) return {};
      return {
        threads: {
          ...s.threads,
          [channelId]: {
            ...prev,
            messages: prev.messages.map((m) =>
              m._id === messageId
                ? {
                    ...m,
                    deletedAt: deletedAt || new Date().toISOString(),
                    deletedBy: deletedBy || m.deletedBy || null,
                    content: "",
                    attachments: [],
                  }
                : m,
            ),
          },
        },
      };
    }),

  setTyping: (channelId, userId, isTyping) =>
    set((s) => {
      const cur = new Set(s.typingByChannel[channelId] || []);
      if (isTyping) cur.add(userId);
      else cur.delete(userId);
      return {
        typingByChannel: { ...s.typingByChannel, [channelId]: cur },
      };
    }),

  setOnline: (workspaceId, userIds) =>
    set((s) => ({
      onlineByWorkspace: {
        ...s.onlineByWorkspace,
        [workspaceId]: new Set(userIds),
      },
    })),

  addOnline: (userId) =>
    set((s) => {
      const next = { ...s.onlineByWorkspace };
      Object.keys(next).forEach((wsId) => {
        const cur = new Set(next[wsId]);
        cur.add(userId);
        next[wsId] = cur;
      });
      return { onlineByWorkspace: next };
    }),

  removeOnline: (userId) =>
    set((s) => {
      const next = { ...s.onlineByWorkspace };
      Object.keys(next).forEach((wsId) => {
        const cur = new Set(next[wsId]);
        cur.delete(userId);
        next[wsId] = cur;
      });
      return { onlineByWorkspace: next };
    }),
}));
