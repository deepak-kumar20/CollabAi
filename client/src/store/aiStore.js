import { create } from 'zustand';

export const useAIStore = create((set) => ({
  conversations: [],
  activeId: null,
  activeConversation: null,
  loadingList: false,
  loadingActive: false,
  sending: false,
  status: null, // { enabled, provider, model }

  setStatus: (status) => set({ status }),
  setConversations: (conversations) => set({ conversations }),
  upsertConversation: (conv) =>
    set((s) => {
      const others = s.conversations.filter((c) => c._id !== conv._id);
      return { conversations: [conv, ...others] };
    }),
  removeConversation: (id) =>
    set((s) => ({
      conversations: s.conversations.filter((c) => c._id !== id),
      activeId: s.activeId === id ? null : s.activeId,
      activeConversation: s.activeConversation?._id === id ? null : s.activeConversation,
    })),
  setActive: (id, conversation) => set({ activeId: id, activeConversation: conversation }),
  setActiveConversation: (conversation) => set({ activeConversation: conversation }),
  appendMessage: (message) =>
    set((s) => {
      if (!s.activeConversation) return {};
      return {
        activeConversation: {
          ...s.activeConversation,
          messages: [...s.activeConversation.messages, message],
        },
      };
    }),

  setLoadingList: (v) => set({ loadingList: v }),
  setLoadingActive: (v) => set({ loadingActive: v }),
  setSending: (v) => set({ sending: v }),
}));
