import { useState } from "react";
import clsx from "clsx";
import {
  Smile,
  Pencil,
  Trash2,
  FileText,
  Film,
  Music,
  File,
} from "lucide-react";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🔥", "👀"];

const KIND_ICON = {
  pdf: FileText,
  document: FileText,
  video: Film,
  audio: Music,
  other: File,
};

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Attachment({ attachment }) {
  if (attachment.kind === "image") {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block border border-ink-900/12 hover:border-marigold-500 transition-colors"
      >
        <img
          src={attachment.url}
          alt={attachment.name}
          className="max-h-72 max-w-xs object-cover"
        />
      </a>
    );
  }
  if (attachment.kind === "video") {
    return (
      <video
        src={attachment.url}
        controls
        className="max-h-72 max-w-xs border border-ink-900/12"
      />
    );
  }
  if (attachment.kind === "audio") {
    return <audio src={attachment.url} controls className="max-w-xs" />;
  }
  const Icon = KIND_ICON[attachment.kind] || File;
  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 px-3 py-2.5 bg-white border border-ink-900/10 hover:border-marigold-500/60 transition-colors max-w-sm"
    >
      <span className="h-9 w-9 grid place-items-center bg-ink-900/[0.04] border border-ink-900/10 text-marigold-600 shrink-0">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-ink-900 truncate">{attachment.name}</p>
        {attachment.size != null && (
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
            {formatSize(attachment.size)} · Download →
          </p>
        )}
      </div>
    </a>
  );
}

export default function MessageItem({
  message,
  isMine,
  showHeader = true,
  onReact,
  onEdit,
  onDelete,
}) {
  const [showActions, setShowActions] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  if (message.deletedAt) {
    const deletedBy = message.deletedBy?.name || "someone";
    return (
      <div className="px-6 py-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          Message deleted by {deletedBy}
        </p>
      </div>
    );
  }

  const sender = message.sender || {};
  const initial = (sender.name || "?").charAt(0).toUpperCase();
  const senderColor = colorForId(sender._id || sender.name);

  const saveEdit = async () => {
    const text = draft.trim();
    if (!text || text === message.content) {
      setEditing(false);
      return;
    }
    await onEdit?.(message._id, text);
    setEditing(false);
  };

  return (
    <div
      className={clsx(
        "group relative flex gap-3 px-6 hover:bg-ink-900/[0.025]",
        showHeader ? "pt-3 pb-1" : "py-0.5",
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => {
        setShowActions(false);
        setShowEmojis(false);
      }}
    >
      <div className="w-9 shrink-0">
        {showHeader ? (
          <span
            className="h-9 w-9 grid place-items-center font-display text-sm text-cream-50"
            style={{
              backgroundColor: senderColor,
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.25), inset 0 -1px 0 rgba(0,0,0,0.18)",
            }}
          >
            {initial}
          </span>
        ) : (
          <span className="block h-px w-0" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        {showHeader && (
          <div className="flex items-baseline gap-2 mb-0.5">
            <span className="font-display text-[15px] text-ink-900">
              {sender.name}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
              {new Date(message.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
              {message.editedAt && (
                <span className="ml-1.5 text-ink-400">· edited</span>
              )}
            </span>
          </div>
        )}

        {message.replyTo && (
          <div className="mt-1 mb-1 pl-3 border-l-2 border-marigold-500/50">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-marigold-600 mb-0.5">
              ↩ {message.replyTo.sender?.name}
            </p>
            <p className="text-[13px] text-ink-500 line-clamp-1">
              {message.replyTo.content}
            </p>
          </div>
        )}

        {editing ? (
          <div className="mt-1">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full bg-white text-ink-900 border border-marigold-500/50 px-3 py-2 text-sm outline-none min-h-[64px] resize-y"
              autoFocus
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={saveEdit}
                className="px-3 py-1 bg-marigold-400 text-ink-950 hover:bg-marigold-300 font-mono text-[10px] uppercase tracking-[0.12em]"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setDraft(message.content);
                }}
                className="px-3 py-1 text-ink-500 hover:text-ink-900 font-mono text-[10px] uppercase tracking-[0.12em]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            {message.content && (
              <p className="text-[14.5px] leading-relaxed text-ink-800 whitespace-pre-wrap break-words">
                {message.content}
              </p>
            )}
            {message.attachments?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {message.attachments.map((a, i) => (
                  <Attachment key={`${a.url}-${i}`} attachment={a} />
                ))}
              </div>
            )}
          </>
        )}

        {message.reactions?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                onClick={() => onReact?.(message._id, r.emoji)}
                className="px-2 py-0.5 text-xs flex items-center gap-1 border border-ink-900/12 bg-white hover:border-marigold-500/60 hover:bg-marigold-50 transition-colors text-ink-800"
              >
                <span>{r.emoji}</span>
                <span className="font-mono text-[10px] tabular-nums text-ink-500">
                  {r.users.length}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {showActions && !editing && (
        <div className="absolute -top-2 right-6 flex gap-px bg-white border border-ink-900/12 shadow-[0_8px_24px_-12px_rgba(12,9,7,0.18)]">
          <button
            onClick={() => setShowEmojis((v) => !v)}
            className="p-1.5 text-ink-500 hover:text-marigold-600 hover:bg-ink-900/[0.04] transition-colors"
            title="Add reaction"
          >
            <Smile className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
          {isMine && (
            <>
              <button
                onClick={() => setEditing(true)}
                className="p-1.5 text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.04] transition-colors"
                title="Edit"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
              <button
                onClick={() => onDelete?.(message._id)}
                className="p-1.5 text-ink-500 hover:text-vermillion-500 hover:bg-vermillion-500/10 transition-colors"
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </>
          )}

          {showEmojis && (
            <div className="absolute top-full right-0 mt-1 flex gap-px bg-white border border-ink-900/12 p-1 shadow-[0_8px_24px_-12px_rgba(12,9,7,0.18)]">
              {QUICK_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => {
                    onReact?.(message._id, e);
                    setShowEmojis(false);
                  }}
                  className="text-base hover:bg-ink-900/[0.06] px-1.5 py-0.5 transition-colors"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const AVATAR_COLORS = [
  "#c98a0d",
  "#dc3a2b",
  "#7d9148",
  "#3b6f8f",
  "#7c5e9a",
  "#a06b0b",
  "#5b8c87",
  "#b1281c",
  "#8a7250",
  "#7a510a",
];
function colorForId(seed) {
  const str = String(seed || "user");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1)
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
