import { useEffect, useRef } from 'react';
import MessageItem from './MessageItem';

export default function MessageList({
  messages,
  currentUserId,
  onReact,
  onEdit,
  onDelete,
  onLoadMore,
  hasMore,
  loading,
}) {
  const scrollRef = useRef(null);
  const prevLengthRef = useRef(0);
  const wasNearBottomRef = useRef(true);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const fromBottom = el.scrollHeight - (el.scrollTop + el.clientHeight);
    wasNearBottomRef.current = fromBottom < 100;
    if (el.scrollTop < 60 && hasMore && !loading) {
      const heightBefore = el.scrollHeight;
      onLoadMore?.().then(() => {
        requestAnimationFrame(() => {
          if (!scrollRef.current) return;
          scrollRef.current.scrollTop =
            scrollRef.current.scrollHeight - heightBefore;
        });
      });
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const added = messages.length - prevLengthRef.current;
    prevLengthRef.current = messages.length;
    if (added > 0 && wasNearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto py-4"
    >
      {loading && (
        <div className="text-center font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 py-3">
          Loading…
        </div>
      )}
      {!hasMore && messages.length > 0 && (
        <div className="my-6 flex items-center gap-3 px-6">
          <span className="h-px flex-1 bg-ink-900/10" />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
            Beginning of the conversation
          </span>
          <span className="h-px flex-1 bg-ink-900/10" />
        </div>
      )}
      {messages.length === 0 && !loading && (
        <div className="text-center py-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 mb-2">
            § Empty thread
          </p>
          <p className="font-display text-2xl text-ink-500">
            The first word is the hardest.
          </p>
        </div>
      )}
      {messages.map((m, idx) => {
        const prev = messages[idx - 1];
        const showHeader =
          !prev ||
          prev.sender?._id !== m.sender?._id ||
          new Date(m.createdAt) - new Date(prev.createdAt) > 5 * 60 * 1000;
        return (
          <MessageItem
            key={m._id}
            message={m}
            isMine={m.sender?._id === currentUserId}
            showHeader={showHeader}
            onReact={onReact}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        );
      })}
    </div>
  );
}
