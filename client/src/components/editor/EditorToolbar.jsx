import clsx from 'clsx';
import {
  Bold, Italic, Strikethrough, Code,
  Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code2,
  Undo2, Redo2,
} from 'lucide-react';

const Btn = ({ active, disabled, onClick, title, children }) => (
  <button
    type="button"
    title={title}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    disabled={disabled}
    className={clsx(
      'h-8 min-w-[2rem] px-1.5 grid place-items-center transition-colors border border-transparent',
      active
        ? 'bg-marigold-100 text-ink-900 border-marigold-300'
        : 'text-ink-600 hover:text-ink-900 hover:bg-ink-900/[0.05]',
      disabled && 'opacity-30 cursor-not-allowed'
    )}
  >
    {children}
  </button>
);

const Divider = () => <span className="w-px h-5 bg-ink-900/15 mx-1" aria-hidden />;

const ICON_PROPS = { className: 'h-3.5 w-3.5', strokeWidth: 2 };

export default function EditorToolbar({ editor, readOnly }) {
  if (!editor) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-0.5 px-4 py-2 border-b border-ink-900/10 sticky top-14 z-20"
      style={{ background: 'rgba(245, 239, 226, 0.92)', backdropFilter: 'blur(8px)' }}
    >
      <span className="hidden sm:inline-block pr-3 mr-1 border-r border-ink-900/10 font-mono text-[9px] uppercase tracking-marquee text-ink-500">
        Format
      </span>

      <Btn title="Bold (Ctrl+B)" active={editor.isActive('bold')}
           onClick={() => editor.chain().focus().toggleBold().run()} disabled={readOnly}>
        <Bold {...ICON_PROPS} />
      </Btn>
      <Btn title="Italic (Ctrl+I)" active={editor.isActive('italic')}
           onClick={() => editor.chain().focus().toggleItalic().run()} disabled={readOnly}>
        <Italic {...ICON_PROPS} />
      </Btn>
      <Btn title="Strikethrough" active={editor.isActive('strike')}
           onClick={() => editor.chain().focus().toggleStrike().run()} disabled={readOnly}>
        <Strikethrough {...ICON_PROPS} />
      </Btn>
      <Btn title="Inline code" active={editor.isActive('code')}
           onClick={() => editor.chain().focus().toggleCode().run()} disabled={readOnly}>
        <Code {...ICON_PROPS} />
      </Btn>

      <Divider />

      <Btn title="Heading 1" active={editor.isActive('heading', { level: 1 })}
           onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} disabled={readOnly}>
        <Heading1 {...ICON_PROPS} />
      </Btn>
      <Btn title="Heading 2" active={editor.isActive('heading', { level: 2 })}
           onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} disabled={readOnly}>
        <Heading2 {...ICON_PROPS} />
      </Btn>
      <Btn title="Heading 3" active={editor.isActive('heading', { level: 3 })}
           onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} disabled={readOnly}>
        <Heading3 {...ICON_PROPS} />
      </Btn>

      <Divider />

      <Btn title="Bullet list" active={editor.isActive('bulletList')}
           onClick={() => editor.chain().focus().toggleBulletList().run()} disabled={readOnly}>
        <List {...ICON_PROPS} />
      </Btn>
      <Btn title="Ordered list" active={editor.isActive('orderedList')}
           onClick={() => editor.chain().focus().toggleOrderedList().run()} disabled={readOnly}>
        <ListOrdered {...ICON_PROPS} />
      </Btn>
      <Btn title="Blockquote" active={editor.isActive('blockquote')}
           onClick={() => editor.chain().focus().toggleBlockquote().run()} disabled={readOnly}>
        <Quote {...ICON_PROPS} />
      </Btn>
      <Btn title="Code block" active={editor.isActive('codeBlock')}
           onClick={() => editor.chain().focus().toggleCodeBlock().run()} disabled={readOnly}>
        <Code2 {...ICON_PROPS} />
      </Btn>

      <Divider />

      <Btn title="Undo (Ctrl+Z)"
           onClick={() => editor.chain().focus().undo().run()} disabled={readOnly}>
        <Undo2 {...ICON_PROPS} />
      </Btn>
      <Btn title="Redo (Ctrl+Y)"
           onClick={() => editor.chain().focus().redo().run()} disabled={readOnly}>
        <Redo2 {...ICON_PROPS} />
      </Btn>

      {readOnly && (
        <span className="ml-auto px-2 py-0.5 border border-ink-900/15 font-mono text-[9px] uppercase tracking-marquee text-ink-500">
          Read-only
        </span>
      )}
    </div>
  );
}
