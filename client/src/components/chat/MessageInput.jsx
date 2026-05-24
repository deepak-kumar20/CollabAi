import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Paperclip, ArrowUp, X, Loader2,
  FileText, Film, Music, File as FileIcon,
} from 'lucide-react';

import { uploadApi } from '@/api/uploads';
import { apiError } from '@/api/axios';

const KIND_ICON = {
  pdf: FileText,
  document: FileText,
  video: Film,
  audio: Music,
  other: FileIcon,
};

export default function MessageInput({ disabled, placeholder, onSend, onTyping }) {
  const [value, setValue] = useState('');
  const [pending, setPending] = useState([]);
  const [uploading, setUploading] = useState(false);
  const typingRef = useRef(false);
  const stopTypingTimer = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => () => clearTimeout(stopTypingTimer.current), []);

  const emitTyping = (isTyping) => {
    if (typingRef.current === isTyping) return;
    typingRef.current = isTyping;
    onTyping?.(isTyping);
  };

  const handleChange = (e) => {
    setValue(e.target.value);
    if (e.target.value.length > 0) {
      emitTyping(true);
      clearTimeout(stopTypingTimer.current);
      stopTypingTimer.current = setTimeout(() => emitTyping(false), 2000);
    } else {
      emitTyping(false);
    }
    autoResize();
  };

  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';
    setUploading(true);
    try {
      const uploaded = [];
      for (const f of files.slice(0, 5)) {
        const res = await uploadApi.uploadOne(f);
        const u = res.data.data.upload;
        uploaded.push({
          url: u.url,
          name: u.name,
          mimeType: u.mimeType,
          size: u.size,
          kind: u.kind,
          publicId: u.publicId,
          storage: u.storage,
        });
      }
      setPending((p) => [...p, ...uploaded].slice(0, 5));
    } catch (err) {
      toast.error(apiError(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const removePending = (index) => setPending((p) => p.filter((_, i) => i !== index));

  const submit = async () => {
    const text = value.trim();
    if ((!text && pending.length === 0) || disabled) return;
    const payload = { content: text, attachments: pending };
    setValue('');
    setPending([]);
    emitTyping(false);
    clearTimeout(stopTypingTimer.current);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    await onSend?.(text, payload);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const canSend = (value.trim().length > 0 || pending.length > 0) && !uploading && !disabled;

  return (
    <div className="border-t border-ink-900/10 px-4 py-3 bg-cream-50">
      {pending.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2.5">
          {pending.map((a, i) => (
            <AttachmentChip key={`${a.url}-${i}`} attachment={a} onRemove={() => removePending(i)} />
          ))}
        </div>
      )}

      <div className="flex items-end gap-2 border border-ink-900/12 bg-white px-2.5 py-1.5 focus-within:border-marigold-500 transition-colors">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || pending.length >= 5}
          className="text-ink-500 hover:text-marigold-600 p-1.5 transition-colors disabled:opacity-30"
          title="Attach file"
        >
          {uploading
            ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
            : <Paperclip className="h-4 w-4" strokeWidth={2} />}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFiles}
          className="hidden"
        />

        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKey}
          placeholder={placeholder || 'Type a message…'}
          disabled={disabled || uploading}
          rows={1}
          className="flex-1 resize-none bg-transparent text-ink-900 placeholder:text-ink-400 outline-none text-sm py-2 px-1 max-h-40"
        />

        <button
          onClick={submit}
          disabled={!canSend}
          className={`grid place-items-center h-8 w-8 transition-all ${
            canSend
              ? 'bg-marigold-400 text-ink-950 hover:bg-marigold-300'
              : 'bg-ink-900/[0.06] text-ink-400 cursor-not-allowed'
          }`}
          title="Send (Enter)"
          style={canSend ? { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.18)' } : undefined}
        >
          <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>

      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 mt-2 px-1">
        Enter to send · Shift+Enter newline · 5 files · 10 MB ea.
      </p>
    </div>
  );
}

function AttachmentChip({ attachment, onRemove }) {
  const isImage = attachment.kind === 'image';
  const Icon = KIND_ICON[attachment.kind] || FileIcon;
  return (
    <div className="relative flex items-center gap-2 pr-7 pl-1.5 py-1.5 bg-white border border-ink-900/12 text-ink-800 animate-fade-up">
      {isImage ? (
        <img src={attachment.url} alt={attachment.name} className="h-8 w-8 object-cover" />
      ) : (
        <span className="h-8 w-8 grid place-items-center bg-cream-100 text-marigold-600">
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </span>
      )}
      <span className="max-w-[160px] truncate text-xs">{attachment.name}</span>
      <button
        onClick={onRemove}
        className="absolute top-1 right-1 text-ink-400 hover:text-vermillion-500 transition-colors p-0.5"
        title="Remove"
      >
        <X className="h-3 w-3" strokeWidth={2.5} />
      </button>
    </div>
  );
}
