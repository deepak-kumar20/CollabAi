import * as Y from 'yjs';
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate } from 'y-protocols/awareness';

/**
 * Custom Yjs provider that transports updates over an existing socket.io client.
 *
 * Emits:
 *   - 'status'    : { status: 'connecting' | 'connected' | 'disconnected' }
 *   - 'synced'    : (boolean) — initial state received from server
 *
 * Wire protocol (base64-encoded binary payloads):
 *   - socket.emit('doc:join', { documentId }, ack({ ok, state, role }))
 *   - socket.emit('doc:update', { documentId, update })
 *   - socket.emit('awareness:update', { documentId, update })
 *   - socket.emit('doc:leave', { documentId })
 *   - socket.on('doc:update', { update, from })
 *   - socket.on('awareness:update', { update, from })
 */
export class SocketIOProvider {
  constructor({ socket, documentId, doc, user }) {
    this.socket = socket;
    this.documentId = documentId;
    this.doc = doc;
    this.awareness = new Awareness(doc);
    this.synced = false;
    this.role = 'viewer';
    this._listeners = new Map();

    if (user) {
      this.awareness.setLocalStateField('user', {
        id: user.id || user._id,
        name: user.name,
        color: userColor(user.id || user._id || user.name),
      });
    }

    this._onDocUpdate = (update, origin) => {
      if (origin === this) return;
      this.socket.emit('doc:update', {
        documentId: this.documentId,
        update: toBase64(update),
      });
    };
    this.doc.on('update', this._onDocUpdate);

    this._onAwarenessUpdate = ({ added, updated, removed }) => {
      const changed = added.concat(updated).concat(removed);
      const update = encodeAwarenessUpdate(this.awareness, changed);
      this.socket.emit('awareness:update', {
        documentId: this.documentId,
        update: toBase64(update),
      });
    };
    this.awareness.on('update', this._onAwarenessUpdate);

    this._onRemoteDoc = ({ update }) => {
      try {
        Y.applyUpdate(this.doc, fromBase64(update), this);
      } catch (err) {
        console.error('[provider] applyUpdate failed', err);
      }
    };
    this._onRemoteAwareness = ({ update }) => {
      try {
        applyAwarenessUpdate(this.awareness, fromBase64(update), this);
      } catch (err) {
        console.error('[provider] awareness apply failed', err);
      }
    };

    this.socket.on('doc:update', this._onRemoteDoc);
    this.socket.on('awareness:update', this._onRemoteAwareness);

    this._connect();
  }

  on(event, fn) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(fn);
  }
  off(event, fn) {
    this._listeners.get(event)?.delete(fn);
  }
  _emit(event, payload) {
    this._listeners.get(event)?.forEach((fn) => fn(payload));
  }

  async _connect() {
    this._emit('status', { status: 'connecting' });
    this.socket.emit('doc:join', { documentId: this.documentId }, (res) => {
      if (!res?.ok) {
        console.error('[provider] join failed:', res?.error);
        this._emit('status', { status: 'disconnected' });
        return;
      }
      this.role = res.role;
      if (res.state) {
        try {
          Y.applyUpdate(this.doc, fromBase64(res.state), this);
        } catch (err) {
          console.error('[provider] initial state apply failed', err);
        }
      }
      this.synced = true;
      this._emit('synced', true);
      this._emit('status', { status: 'connected' });

      // Broadcast our awareness now that we're in the room
      const local = this.awareness.getLocalState();
      if (local) {
        const update = encodeAwarenessUpdate(this.awareness, [this.doc.clientID]);
        this.socket.emit('awareness:update', {
          documentId: this.documentId,
          update: toBase64(update),
        });
      }
    });
  }

  destroy() {
    this.doc.off('update', this._onDocUpdate);
    this.awareness.off('update', this._onAwarenessUpdate);
    this.socket.off('doc:update', this._onRemoteDoc);
    this.socket.off('awareness:update', this._onRemoteAwareness);
    this.socket.emit('doc:leave', { documentId: this.documentId });
    this.awareness.destroy();
    this._listeners.clear();
  }
}

function toBase64(uint8) {
  let binary = '';
  for (let i = 0; i < uint8.length; i += 1) binary += String.fromCharCode(uint8[i]);
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899',
];
function userColor(seed) {
  const str = String(seed || 'user');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return COLORS[Math.abs(hash) % COLORS.length];
}
