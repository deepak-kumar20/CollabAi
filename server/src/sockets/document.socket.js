const Y = require("yjs");

const Document = require("../models/Document.model");
const DocumentVersion = require("../models/DocumentVersion.model");
const Workspace = require("../models/Workspace.model");

/**
 * In-memory cache of active Y.Docs keyed by documentId.
 *   { ydoc, dirty, saveTimer, listeners, lastVersionAt }
 * Evicted when no clients remain in the room.
 */
const docs = new Map();

const AUTOSAVE_DEBOUNCE_MS = 3_000;
const VERSION_SNAPSHOT_MS = 60_000; // snapshot at most once per minute per doc

function roomName(documentId) {
  return `doc:${documentId}`;
}

async function userCanAccessDocument(documentId, userId) {
  const doc = await Document.findById(documentId).select("workspace");
  if (!doc) return null;
  const workspace = await Workspace.findById(doc.workspace).select("members");
  if (!workspace) return null;
  const member = workspace.findMember(userId);
  if (!member) return null;
  return { doc, role: member.role };
}

async function loadDocState(documentId) {
  if (docs.has(documentId)) return docs.get(documentId);

  const dbDoc = await Document.findById(documentId).select("yState");
  const ydoc = new Y.Doc();
  if (dbDoc?.yState && dbDoc.yState.length > 0) {
    try {
      Y.applyUpdate(ydoc, new Uint8Array(dbDoc.yState));
    } catch (err) {
      console.error(
        `[doc] failed to load yState for ${documentId}:`,
        err.message,
      );
    }
  }

  const entry = {
    ydoc,
    dirty: false,
    saveTimer: null,
    lastVersionAt: 0,
    lastEditorId: null,
  };
  docs.set(documentId, entry);
  return entry;
}

async function persist(documentId, entry, userId) {
  if (!entry.dirty) return;
  entry.dirty = false;

  const yState = Buffer.from(Y.encodeStateAsUpdate(entry.ydoc));
  const plainText = entry.ydoc.getText("content").toString().slice(0, 100_000);

  try {
    await Document.findByIdAndUpdate(documentId, {
      yState,
      plainText,
      lastEditedBy: userId || entry.lastEditorId,
    });

    const now = Date.now();
    if (now - entry.lastVersionAt > VERSION_SNAPSHOT_MS) {
      entry.lastVersionAt = now;
      await DocumentVersion.create({
        document: documentId,
        yState,
        plainText,
        savedBy: userId || entry.lastEditorId,
      });
    }
  } catch (err) {
    console.error(`[doc] save error for ${documentId}:`, err.message);
    entry.dirty = true;
  }
}

function scheduleSave(documentId, entry, userId) {
  entry.dirty = true;
  if (entry.lastEditorId !== userId) entry.lastEditorId = userId;
  if (entry.saveTimer) return;
  entry.saveTimer = setTimeout(async () => {
    entry.saveTimer = null;
    await persist(documentId, entry, entry.lastEditorId);
  }, AUTOSAVE_DEBOUNCE_MS);
}

async function evictIfEmpty(io, documentId) {
  const room = io.sockets.adapter.rooms.get(roomName(documentId));
  if (room && room.size > 0) return;

  const entry = docs.get(documentId);
  if (!entry) return;

  if (entry.saveTimer) {
    clearTimeout(entry.saveTimer);
    entry.saveTimer = null;
  }
  if (entry.dirty) await persist(documentId, entry, entry.lastEditorId);
  docs.delete(documentId);
}

function registerDocumentHandlers(io, socket) {
  socket.on("doc:join", async ({ documentId }, ack) => {
    try {
      if (!documentId) throw new Error("documentId required");
      const access = await userCanAccessDocument(documentId, socket.user.id);
      if (!access) throw new Error("Document not found or access denied");

      const entry = await loadDocState(documentId);
      socket.join(roomName(documentId));
      socket.data.currentDocumentId = documentId;

      const state = Buffer.from(Y.encodeStateAsUpdate(entry.ydoc)).toString(
        "base64",
      );

      // Tell others a new presence joined
      socket.to(roomName(documentId)).emit("presence:join", {
        socketId: socket.id,
        user: socket.user,
      });

      ack?.({
        ok: true,
        state,
        role: access.role,
      });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });

  socket.on("doc:update", async ({ documentId, update }) => {
    if (!documentId || !update) return;
    if (documentId !== socket.data.currentDocumentId) return;

    const access = await userCanAccessDocument(documentId, socket.user.id);
    if (!access || access.role === "viewer") return;

    const entry = docs.get(documentId);
    if (!entry) return;

    try {
      const bytes = new Uint8Array(Buffer.from(update, "base64"));
      Y.applyUpdate(entry.ydoc, bytes, socket.id);
      socket.to(roomName(documentId)).emit("doc:update", {
        update,
        from: socket.id,
      });
      scheduleSave(documentId, entry, socket.user.id);
    } catch (err) {
      console.error("[doc:update] error:", err.message);
    }
  });

  socket.on(
    "doc:title:update",
    async ({ documentId, title, updatedAt }, ack) => {
      try {
        if (!documentId) throw new Error("documentId required");
        const access = await userCanAccessDocument(documentId, socket.user.id);
        if (!access || access.role === "viewer") throw new Error("Read-only");

        const raw = typeof title === "string" ? title.trim() : "";
        const safeTitle = raw.length > 0 ? raw.slice(0, 200) : "Untitled";

        socket.to(roomName(documentId)).emit("doc:title:updated", {
          documentId,
          title: safeTitle,
          updatedAt: updatedAt || null,
          by: socket.user.id,
        });

        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    },
  );

  socket.on("awareness:update", ({ documentId, update }) => {
    if (!documentId || !update) return;
    if (documentId !== socket.data.currentDocumentId) return;
    socket.to(roomName(documentId)).emit("awareness:update", {
      update,
      from: socket.id,
    });
  });

  socket.on("doc:leave", async ({ documentId }) => {
    if (!documentId) return;
    socket.leave(roomName(documentId));
    socket
      .to(roomName(documentId))
      .emit("presence:leave", { socketId: socket.id });
    socket.data.currentDocumentId = null;
    await evictIfEmpty(io, documentId);
  });

  socket.on("disconnect", async () => {
    const documentId = socket.data.currentDocumentId;
    if (documentId) {
      socket
        .to(roomName(documentId))
        .emit("presence:leave", { socketId: socket.id });
      await evictIfEmpty(io, documentId);
    }
  });
}

module.exports = { registerDocumentHandlers };
