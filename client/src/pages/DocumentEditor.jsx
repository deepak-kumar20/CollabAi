import { useCallback, useEffect, useState, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Copy, Sparkles, Trash2, X } from "lucide-react";

import { aiApi } from "@/api/ai";
import { documentApi } from "@/api/documents";
import { apiError } from "@/api/axios";
import { useAuthStore } from "@/store/authStore";
import CollabEditor from "@/components/editor/CollabEditor";
import Spinner from "@/components/ui/Spinner";
import { getSocket } from "@/lib/socket";

const SUMMARY_LIMIT = 20_000;

export default function DocumentEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("connecting");
  const [activeUsers, setActiveUsers] = useState([]);
  const [savedAt, setSavedAt] = useState(null);
  const [summary, setSummary] = useState("");
  const [summaryNote, setSummaryNote] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const titleTimer = useRef(null);
  const socketRef = useRef(null);
  const liveTextRef = useRef("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    documentApi
      .get(id)
      .then((res) => {
        if (!active) return;
        setDoc(res.data.data.document);
        setTitle(res.data.data.document.title);
        setRole(res.data.data.role || "viewer");
        setSavedAt(new Date(res.data.data.document.updatedAt));
      })
      .catch((err) => {
        toast.error(apiError(err, "Failed to load document"));
        navigate(-1);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id, navigate]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    socketRef.current = socket;

    const handleTitleUpdated = ({
      documentId,
      title: nextTitle,
      updatedAt,
    }) => {
      if (documentId !== id) return;
      const safeTitle =
        typeof nextTitle === "string" && nextTitle.trim().length > 0
          ? nextTitle.trim()
          : "Untitled";

      setTitle(safeTitle);
      setDoc((prev) =>
        prev
          ? {
              ...prev,
              title: safeTitle,
              updatedAt: updatedAt || prev.updatedAt,
            }
          : prev,
      );
      setSavedAt(updatedAt ? new Date(updatedAt) : new Date());
    };

    socket.on("doc:title:updated", handleTitleUpdated);
    return () => socket.off("doc:title:updated", handleTitleUpdated);
  }, [id]);

  const onTitleChange = (e) => {
    const value = e.target.value;
    setTitle(value);
    if (titleTimer.current) clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(() => {
      const desired = value || "Untitled";
      documentApi
        .rename(id, desired)
        .then((res) => {
          const updated = res?.data?.data?.document;
          const nextTitle = updated?.title || desired;
          setTitle(nextTitle);
          setDoc((prev) =>
            prev
              ? {
                  ...prev,
                  title: nextTitle,
                  updatedAt: updated?.updatedAt || prev.updatedAt,
                }
              : prev,
          );
          setSavedAt(
            updated?.updatedAt ? new Date(updated.updatedAt) : new Date(),
          );

          const socket = socketRef.current || getSocket();
          socket?.emit("doc:title:update", {
            documentId: id,
            title: nextTitle,
            updatedAt: updated?.updatedAt,
          });
        })
        .catch((err) => {
          toast.error(apiError(err, "Could not rename"));
        });
    }, 600);
  };

  const handlePlainTextChange = useCallback((text) => {
    liveTextRef.current = text || "";
  }, []);

  const handleSummarize = async () => {
    if (summarizing) return;
    setSummarizing(true);
    setSummaryOpen(true);
    setSummary("");
    setSummaryNote("");

    try {
      let serverText = "";
      try {
        const textRes = await documentApi.plainText(id);
        serverText = textRes?.data?.data?.text || "";
      } catch {
        serverText = "";
      }

      const localText = liveTextRef.current || "";
      const baseText = localText.trim().length > 0 ? localText : serverText;
      const trimmed = baseText.trim();

      if (!trimmed) {
        setSummary("Document is empty. Add some content to summarize.");
        toast.error("Document is empty");
        return;
      }

      let clipped = trimmed;
      let note = "";
      if (clipped.length > SUMMARY_LIMIT) {
        clipped = clipped.slice(0, SUMMARY_LIMIT);
        note = "Summarized first 20,000 characters.";
      }

      const aiRes = await aiApi.quick("summarize", clipped);
      setSummary(aiRes?.data?.data?.result || "");
      setSummaryNote(note);
    } catch (err) {
      toast.error(apiError(err, "Summarize failed"));
    } finally {
      setSummarizing(false);
    }
  };

  const handleCopySummary = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      toast.success("Summary copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this document? This cannot be undone.")) return;
    try {
      await documentApi.remove(id);
      toast.success("Document deleted");
      navigate(`/workspaces/${doc.workspace}`);
    } catch (err) {
      toast.error(apiError(err, "Failed to delete"));
    }
  };

  if (loading || !doc || !user) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-cream-50">
        <Spinner tone="marigold" />
      </div>
    );
  }

  const canEditTitle = role && role !== "viewer";

  return (
    <div className="min-h-screen bg-cream-50 text-ink-900">
      {/* HEADER ============================================================ */}
      <header className="sticky top-0 z-30 border-b border-ink-900/10 bg-cream-50/90 backdrop-blur">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-14 flex items-center gap-4">
          <Link
            to={`/workspaces/${doc.workspace}`}
            className="group flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 hover:text-marigold-600 transition-colors"
            title="Back to workspace"
          >
            <ArrowLeft
              className="h-3 w-3 transition-transform group-hover:-translate-x-0.5"
              strokeWidth={2.5}
            />
            Workspace
          </Link>

          <span className="text-ink-900/20">/</span>

          <input
            value={title}
            onChange={canEditTitle ? onTitleChange : undefined}
            placeholder="Untitled"
            readOnly={!canEditTitle}
            aria-readonly={!canEditTitle}
            title={
              canEditTitle
                ? "Rename document"
                : "Read-only: ask an admin to upgrade your role"
            }
            className={`flex-1 font-display text-lg bg-transparent border-0 outline-none px-1 transition-colors ${
              canEditTitle
                ? "text-ink-900 placeholder:text-ink-400 focus:bg-ink-900/[0.04]"
                : "text-ink-400 placeholder:text-ink-300 cursor-not-allowed"
            }`}
          />

          <ConnectionPill status={status} />
          <ActiveUsersStack users={activeUsers} />

          <button
            onClick={handleSummarize}
            disabled={summarizing}
            className="flex items-center gap-2 h-8 px-3 border border-ink-900/12 bg-white/60 text-ink-600 hover:text-ink-900 hover:bg-white transition-colors font-mono text-[10px] uppercase tracking-[0.12em] disabled:opacity-50 disabled:cursor-not-allowed"
            title="Summarize this document"
          >
            <Sparkles
              className={summarizing ? "h-3 w-3 animate-pulse" : "h-3 w-3"}
              strokeWidth={2.5}
            />
            {summarizing ? "Summarizing..." : "Summarize"}
          </button>

          <button
            onClick={handleDelete}
            className="text-ink-400 hover:text-vermillion-500 hover:bg-vermillion-500/10 p-1.5 transition-colors"
            title="Delete document"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </header>

      {/* DOC METADATA STRIP ================================================ */}
      <div className="border-b border-ink-900/10">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          <span>
            Document /{" "}
            <span className="text-ink-700">
              {new Date(doc.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </span>
          <span>
            {savedAt && (
              <>
                Autosaved ·{" "}
                {savedAt.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </>
            )}
          </span>
        </div>
      </div>

      {summaryOpen && (
        <section className="border-b border-ink-900/10 bg-cream-50">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-5">
            <div
              className="paper grain border border-ink-900/10 px-5 py-4"
              style={{ boxShadow: "0 18px 40px -24px rgba(12,9,7,0.18)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <p className="eyebrow-paper">§ Summary</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopySummary}
                    disabled={!summary}
                    className="flex items-center gap-1.5 px-2 py-1 border border-ink-900/12 text-ink-600 hover:text-ink-900 hover:bg-white/80 transition-colors font-mono text-[10px] uppercase tracking-[0.12em] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Copy className="h-3 w-3" strokeWidth={2.5} />
                    Copy
                  </button>
                  <button
                    onClick={() => setSummaryOpen(false)}
                    className="flex items-center gap-1.5 px-2 py-1 border border-ink-900/12 text-ink-600 hover:text-ink-900 hover:bg-white/80 transition-colors font-mono text-[10px] uppercase tracking-[0.12em]"
                  >
                    <X className="h-3 w-3" strokeWidth={2.5} />
                    Close
                  </button>
                </div>
              </div>

              {summarizing ? (
                <div className="flex items-center gap-2 text-ink-500">
                  <Spinner className="h-4 w-4" tone="marigold" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
                    Summarizing...
                  </span>
                </div>
              ) : (
                <p className="text-ink-800 whitespace-pre-wrap leading-relaxed text-sm">
                  {summary || "No summary yet."}
                </p>
              )}

              {summaryNote && (
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                  {summaryNote}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* PAPER ============================================================= */}
      <main className="px-6 lg:px-10 py-10">
        <div
          className="paper grain mx-auto max-w-3xl relative"
          style={{
            boxShadow:
              "0 30px 60px -20px rgba(12,9,7,0.15), 0 0 0 1px rgba(12,9,7,0.06)",
          }}
        >
          <CollabEditor
            documentId={id}
            user={user}
            onStatusChange={setStatus}
            onUsersChange={setActiveUsers}
            onSaved={() => setSavedAt(new Date())}
            onPlainTextChange={handlePlainTextChange}
          />
        </div>

        <p className="text-center mt-6 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          {statusLabel(status)} · CRDT autosave every 3s
        </p>
      </main>
    </div>
  );
}

function ConnectionPill({ status }) {
  const cfg = {
    connected: { label: "Live", dot: "bg-moss-500", pulse: false },
    connecting: { label: "Connecting…", dot: "bg-marigold-500", pulse: true },
    disconnected: { label: "Offline", dot: "bg-vermillion-500", pulse: false },
  }[status] || { label: status, dot: "bg-ink-400", pulse: false };

  return (
    <span className="flex items-center gap-2 px-2 py-1 border border-ink-900/12 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-600 bg-white/40">
      <span
        className={`h-1.5 w-1.5 rounded-full ${cfg.dot} ${cfg.pulse ? "animate-pulse-dot" : ""}`}
      />
      {cfg.label}
    </span>
  );
}

function statusLabel(s) {
  return (
    {
      connected: "Live with the room",
      connecting: "Joining…",
      disconnected: "Working offline",
    }[s] || s
  );
}

function ActiveUsersStack({ users }) {
  const valid = (users || []).filter((u) => u && u.name);
  if (valid.length === 0) return null;
  return (
    <div className="flex -space-x-2">
      {valid.slice(0, 5).map((u) => (
        <span
          key={u.clientId}
          title={u.name}
          className="h-6 w-6 rounded-sm ring-2 ring-cream-50 grid place-items-center font-mono text-[10px] uppercase font-semibold text-cream-50"
          style={{ backgroundColor: u.color || "#c98a0d" }}
        >
          {u.name.charAt(0).toUpperCase()}
        </span>
      ))}
      {valid.length > 5 && (
        <span className="h-6 w-6 rounded-sm ring-2 ring-cream-50 bg-ink-900/10 text-ink-700 grid place-items-center font-mono text-[10px]">
          +{valid.length - 5}
        </span>
      )}
    </div>
  );
}
