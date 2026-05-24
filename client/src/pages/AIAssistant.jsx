import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { Plus, ArrowUp, X, Sparkles, Loader2 } from 'lucide-react';

import { aiApi } from '@/api/ai';
import { apiError } from '@/api/axios';
import { useAIStore } from '@/store/aiStore';
import Spinner from '@/components/ui/Spinner';

const SUGGESTIONS = [
  { tag: 'Summarise', body: 'Boil down a long brief into 3 bullets.' },
  { tag: 'Improve',   body: 'Rewrite this paragraph in fewer, better words.' },
  { tag: 'Draft',     body: 'A Monday morning standup message, friendly.' },
  { tag: 'Explain',   body: 'JWT authentication, like I am a junior dev.' },
];

export default function AIAssistant() {
  const {
    conversations,
    activeId,
    activeConversation,
    loadingList,
    loadingActive,
    sending,
    status,
    setConversations,
    upsertConversation,
    removeConversation,
    setActive,
    setActiveConversation,
    appendMessage,
    setLoadingList,
    setLoadingActive,
    setSending,
    setStatus,
  } = useAIStore();

  const [draft, setDraft] = useState('');
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    aiApi.status()
      .then((res) => setStatus(res.data.data))
      .catch(() => setStatus({ enabled: false }));

    setLoadingList(true);
    aiApi.list()
      .then((res) => {
        const list = res.data.data.conversations;
        setConversations(list);
        if (list.length > 0 && !activeId) selectConversation(list[0]._id);
      })
      .catch((err) => toast.error(apiError(err)))
      .finally(() => setLoadingList(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages?.length, sending]);

  async function selectConversation(id) {
    if (id === activeId) return;
    setActive(id, null);
    setLoadingActive(true);
    try {
      const res = await aiApi.get(id);
      setActiveConversation(res.data.data.conversation);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoadingActive(false);
    }
  }

  async function newConversation() {
    try {
      const res = await aiApi.create();
      const conv = res.data.data.conversation;
      upsertConversation({ ...conv, messageCount: 0 });
      setActive(conv._id, conv);
      setDraft('');
      textareaRef.current?.focus();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  async function deleteConversation(id) {
    if (!confirm('Delete this conversation? This cannot be undone.')) return;
    try {
      await aiApi.remove(id);
      removeConversation(id);
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  async function send() {
    const text = draft.trim();
    if (!text || sending) return;

    let conversationId = activeId;
    let conv = activeConversation;
    if (!conversationId) {
      try {
        const res = await aiApi.create();
        conv = res.data.data.conversation;
        conversationId = conv._id;
        upsertConversation({ ...conv, messageCount: 0 });
        setActive(conv._id, conv);
      } catch (err) {
        toast.error(apiError(err));
        return;
      }
    }

    const optimisticUser = {
      _id: `tmp-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    appendMessage(optimisticUser);
    setDraft('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    setSending(true);
    try {
      const res = await aiApi.send(conversationId, text);
      const { userMessage, aiMessage, title } = res.data.data;

      useAIStore.setState((s) => {
        if (!s.activeConversation || s.activeConversation._id !== conversationId) return {};
        const filtered = s.activeConversation.messages.filter(
          (m) => m._id !== optimisticUser._id
        );
        return {
          activeConversation: {
            ...s.activeConversation,
            title,
            messages: [...filtered, userMessage, aiMessage],
          },
        };
      });

      upsertConversation({
        _id: conversationId,
        title,
        updatedAt: new Date().toISOString(),
        messageCount: (conv?.messages?.length || 0) + 2,
        preview: text.slice(0, 100),
      });
    } catch (err) {
      useAIStore.setState((s) => {
        if (!s.activeConversation) return {};
        return {
          activeConversation: {
            ...s.activeConversation,
            messages: s.activeConversation.messages.filter(
              (m) => m._id !== optimisticUser._id
            ),
          },
        };
      });
      toast.error(apiError(err, 'AI request failed'));
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  const canSend = draft.trim().length > 0 && !sending;

  return (
    <div className="flex h-full">
      {/* SIDEBAR */}
      <aside className="w-[268px] shrink-0 border-r border-ink-900/10 flex flex-col bg-cream-100/60 backdrop-blur-sm">
        <div className="px-4 py-4 border-b border-ink-900/10">
          <button
            onClick={newConversation}
            className="group w-full flex items-center justify-between px-3 py-2 bg-marigold-400 text-ink-950 hover:bg-marigold-300 transition-colors font-display"
            style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.18)' }}
          >
            <span className="text-sm">New conversation</span>
            <Plus className="h-3.5 w-3.5 transition-transform group-hover:rotate-90" strokeWidth={2.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          <p className="px-4 mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
            § Recent
          </p>

          {loadingList ? (
            <div className="flex justify-center py-6"><Spinner /></div>
          ) : conversations.length === 0 ? (
            <p className="px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              Your chats appear here
            </p>
          ) : (
            conversations.map((c) => (
              <div
                key={c._id}
                onClick={() => selectConversation(c._id)}
                className={clsx(
                  'relative group flex items-center gap-2 mx-2 my-0.5 px-3 py-2 cursor-pointer text-[13px] transition-colors',
                  activeId === c._id
                    ? 'text-ink-900 bg-ink-900/[0.06]'
                    : 'text-ink-600 hover:text-ink-900 hover:bg-ink-900/[0.04]'
                )}
              >
                {activeId === c._id && (
                  <span className="absolute left-0 top-1 bottom-1 w-[2px] bg-marigold-500" />
                )}
                <span className="flex-1 truncate">{c.title || 'Untitled'}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteConversation(c._id); }}
                  className="opacity-0 group-hover:opacity-100 text-ink-400 hover:text-vermillion-500 transition-all"
                  title="Delete"
                >
                  <X className="h-3 w-3" strokeWidth={2.5} />
                </button>
              </div>
            ))
          )}
        </div>

        {status && (
          <div className="px-4 py-3 border-t border-ink-900/10">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
              <span className={clsx(
                'h-1.5 w-1.5 rounded-full',
                status.enabled ? 'bg-moss-500' : 'bg-marigold-500 animate-pulse-dot'
              )} />
              <span className="text-ink-500 truncate">
                {status.enabled ? status.model : 'Demo mode'}
              </span>
            </p>
          </div>
        )}
      </aside>

      {/* MAIN ============================================================ */}
      <main className="flex-1 flex flex-col bg-cream-50 min-w-0">
        <header className="border-b border-ink-900/10 px-6 py-3 flex items-center justify-between gap-4 bg-cream-50/90 backdrop-blur sticky top-0 z-10">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 mb-0.5">
              § AI desk · Gemini
            </p>
            <h2 className="font-display text-xl truncate text-ink-900">
              {activeConversation?.title || 'A blank page is waiting.'}
            </h2>
          </div>
          {sending && (
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-marigold-600 flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.5} />
              Thinking
            </span>
          )}
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {loadingActive ? (
            <div className="flex justify-center py-20"><Spinner tone="marigold" /></div>
          ) : !activeConversation || activeConversation.messages.length === 0 ? (
            <EmptyState onSuggest={(text) => setDraft(text)} />
          ) : (
            <div className="max-w-3xl mx-auto py-8 px-6 space-y-8">
              {activeConversation.messages.map((m) => (
                <AIMessage key={m._id} message={m} />
              ))}
              {sending && <ThinkingBubble />}
            </div>
          )}
        </div>

        <div className="border-t border-ink-900/10 px-4 py-3 bg-cream-50">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end gap-2 border border-ink-900/12 bg-white px-2.5 py-1.5 focus-within:border-marigold-500 transition-colors">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => { setDraft(e.target.value); autoResize(); }}
                onKeyDown={handleKey}
                placeholder="Ask anything…"
                rows={1}
                disabled={sending}
                className="flex-1 resize-none bg-transparent outline-none text-ink-900 placeholder:text-ink-400 text-sm py-2 px-1 max-h-44"
              />
              <button
                onClick={send}
                disabled={!canSend}
                className={`grid place-items-center h-8 w-8 transition-all ${
                  canSend
                    ? 'bg-marigold-400 text-ink-950 hover:bg-marigold-300'
                    : 'bg-ink-900/[0.06] text-ink-400 cursor-not-allowed'
                }`}
                style={canSend ? { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.18)' } : undefined}
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>
            <p className="text-center mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              {status?.enabled
                ? `Powered by ${status.model} · Enter to send`
                : 'Demo mode — add GEMINI_API_KEY to server/.env for live responses'}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function AIMessage({ message }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end animate-fade-up">
        <div className="max-w-[78%] bg-white border border-ink-900/10 px-4 py-2.5 text-ink-900 whitespace-pre-wrap text-sm leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <article className="grid grid-cols-[24px_1fr] gap-4 animate-fade-up">
      <div className="pt-1">
        <span className="h-6 w-6 grid place-items-center bg-marigold-400 text-ink-950">
          <Sparkles className="h-3 w-3" strokeWidth={2.5} />
        </span>
      </div>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 mb-2">
          § AI desk
        </p>
        <div className="text-ink-800 whitespace-pre-wrap leading-relaxed text-[15px]">
          {message.content}
        </div>
      </div>
    </article>
  );
}

function ThinkingBubble() {
  return (
    <article className="grid grid-cols-[24px_1fr] gap-4 animate-fade-up">
      <div className="pt-1">
        <span className="h-6 w-6 grid place-items-center bg-marigold-400 text-ink-950">
          <Sparkles className="h-3 w-3 animate-pulse" strokeWidth={2.5} />
        </span>
      </div>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 mb-2">
          § AI desk · drafting
        </p>
        <div className="flex gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-marigold-500 animate-bounce" />
          <span className="h-1.5 w-1.5 rounded-full bg-marigold-500 animate-bounce [animation-delay:0.15s]" />
          <span className="h-1.5 w-1.5 rounded-full bg-marigold-500 animate-bounce [animation-delay:0.3s]" />
        </div>
      </div>
    </article>
  );
}

function EmptyState({ onSuggest }) {
  return (
    <div className="max-w-3xl mx-auto py-16 px-6">
      <div className="text-center mb-12">
        <p className="eyebrow mb-4">§ Ready when you are</p>
        <h2 className="font-display text-display-sm text-ink-900 leading-[1.0]">
          What are we writing,<br />
          <em className="wonky text-marigold-600">today?</em>
        </h2>
        <p className="mt-4 text-ink-500 max-w-md mx-auto">
          The desk is set. Type a question below, or pick a prompt to get going.
        </p>
      </div>

      <p className="eyebrow mb-3 text-center">§ Try one of these</p>
      <div className="grid sm:grid-cols-2 gap-px bg-ink-900/10 border border-ink-900/10">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.tag}
            onClick={() => onSuggest(`${s.tag}: ${s.body}`)}
            className="group bg-cream-50 text-left px-4 py-4 hover:bg-white transition-colors"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-marigold-600 mb-1.5">
              {s.tag}
            </p>
            <p className="font-display text-base text-ink-800 group-hover:text-ink-900 transition-colors">
              {s.body}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
