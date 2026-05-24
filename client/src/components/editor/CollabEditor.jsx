import { useEffect, useMemo, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCursor from "@tiptap/extension-collaboration-cursor";
import Placeholder from "@tiptap/extension-placeholder";
import * as Y from "yjs";

import { getSocket } from "@/lib/socket";
import { SocketIOProvider } from "@/lib/yjsSocketProvider";
import EditorToolbar from "./EditorToolbar";

// Editorial palette for collab cursors — drawn from the Atelier scheme.
const COLORS = [
  "#dc3a2b", // vermillion
  "#e6a416", // marigold
  "#9bb069", // moss
  "#3b6f8f", // dusk
  "#7c5e9a", // plum
  "#c98a0d", // amber dark
  "#5b8c87", // sage
  "#b1281c", // brick
  "#6e6859", // ink mid
  "#b9a47b", // sand
];
function getColor(seed) {
  const str = String(seed || "user");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1)
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return COLORS[Math.abs(hash) % COLORS.length];
}

export default function CollabEditor({
  documentId,
  user,
  onStatusChange,
  onUsersChange,
  onSaved,
  onPlainTextChange,
}) {
  const ydoc = useMemo(() => new Y.Doc(), [documentId]);
  const [provider, setProvider] = useState(null);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    const p = new SocketIOProvider({ socket, documentId, doc: ydoc, user });

    p.on("status", ({ status: s }) => {
      onStatusChange?.(s);
    });

    const onAwarenessChange = () => {
      const states = Array.from(p.awareness.getStates().entries()).map(
        ([clientId, state]) => ({ clientId, ...state.user }),
      );
      onUsersChange?.(states);
    };
    p.awareness.on("change", onAwarenessChange);

    // Tap the doc update event for an "autosaved" pulse
    let saveSignalTimer = null;
    const handleUpdate = (_update, origin) => {
      if (origin === p) return; // remote
      clearTimeout(saveSignalTimer);
      saveSignalTimer = setTimeout(() => onSaved?.(), 3200);
    };
    ydoc.on("update", handleUpdate);

    setProvider(p);

    return () => {
      ydoc.off("update", handleUpdate);
      clearTimeout(saveSignalTimer);
      p.awareness.off("change", onAwarenessChange);
      p.destroy();
      ydoc.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({ history: false }),
        Placeholder.configure({
          placeholder: "Start writing — the page is listening.",
        }),
        Collaboration.configure({ document: ydoc, field: "content" }),
        provider &&
          CollaborationCursor.configure({
            provider,
            user: { name: user?.name, color: getColor(user?.id) },
          }),
      ].filter(Boolean),
      editorProps: {
        attributes: {
          class:
            "focus:outline-none min-h-[70vh] px-10 py-12 lg:px-16 lg:py-16",
        },
      },
    },
    [provider, ydoc],
  );

  useEffect(() => {
    if (!editor || !onPlainTextChange) return undefined;

    const emitPlainText = () => {
      onPlainTextChange(editor.getText());
    };

    emitPlainText();
    editor.on("update", emitPlainText);
    return () => editor.off("update", emitPlainText);
  }, [editor, onPlainTextChange]);

  if (!editor) return null;

  const isReadOnly = provider?.role === "viewer";
  if (editor && editor.isEditable === isReadOnly) {
    editor.setEditable(!isReadOnly);
  }

  return (
    <div className="tiptap-paper">
      <EditorToolbar editor={editor} readOnly={isReadOnly} />
      <EditorContent editor={editor} />
    </div>
  );
}
