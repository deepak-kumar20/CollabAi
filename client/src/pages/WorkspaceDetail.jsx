import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowUpRight, Plus, X } from 'lucide-react';

import { workspaceApi } from '@/api/workspaces';
import { documentApi } from '@/api/documents';
import { apiError } from '@/api/axios';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Spinner from '@/components/ui/Spinner';

export default function WorkspaceDetail() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState(null);
  const [role, setRole] = useState(null);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const refresh = () => {
    setLoading(true);
    Promise.all([workspaceApi.get(workspaceId), documentApi.listByWorkspace(workspaceId)])
      .then(([wsRes, docsRes]) => {
        setWorkspace(wsRes.data.data.workspace);
        setRole(wsRes.data.data.role);
        setDocs(docsRes.data.data.documents);
      })
      .catch((err) => toast.error(apiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const canEdit = role && role !== 'viewer';
  const canManage = role === 'owner' || role === 'admin';

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await documentApi.create(workspaceId, { title: 'Untitled' });
      const newDoc = res.data.data.document;
      navigate(`/documents/${newDoc._id}`);
    } catch (err) {
      toast.error(apiError(err, 'Failed to create document'));
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner tone="marigold" /></div>;
  }
  if (!workspace) return null;

  return (
    <div className="px-12 py-12 max-w-7xl mx-auto">
      {/* Breadcrumb */}
      <Link
        to="/workspaces"
        className="group inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 hover:text-marigold-600 transition-colors mb-8"
      >
        <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" strokeWidth={2.5} />
        Workspaces
      </Link>

      {/* Masthead */}
      <div className="flex items-baseline justify-between border-b border-ink-900/10 pb-4 mb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § Workspace / {workspace.slug}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          {workspace.members.length} members · You are {role}
        </p>
      </div>

      {/* Header */}
      <header className="grid lg:grid-cols-12 gap-8 mb-16">
        <div className="lg:col-span-9">
          <div className="flex items-start gap-5">
            <span
              className="h-16 w-16 grid place-items-center font-display text-3xl bg-marigold-400 text-ink-950"
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.22)' }}
            >
              {workspace.name.charAt(0).toUpperCase()}
            </span>
            <div className="pt-1">
              <h1 className="font-display text-display-sm text-ink-900 leading-[1.0]">
                {workspace.name}
              </h1>
              <p className="mt-3 text-ink-600 max-w-xl">
                {workspace.description || <span className="italic text-ink-400">No description yet.</span>}
              </p>
            </div>
          </div>
        </div>
        {canEdit && (
          <div className="lg:col-span-3 flex lg:justify-end items-start">
            <Button onClick={handleCreate} loading={creating}>
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
              New document
            </Button>
          </div>
        )}
      </header>

      {/* Documents */}
      <section className="mb-20">
        <header className="flex items-end justify-between mb-6">
          <div>
            <p className="eyebrow mb-2">§ The folio</p>
            <h2 className="font-display text-3xl">Documents</h2>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 tabular-nums">
            {docs.length.toString().padStart(2, '0')} pages
          </p>
        </header>

        {docs.length === 0 ? (
          <div className="border border-ink-900/10 bg-white/50 px-10 py-16 text-center">
            <p className="eyebrow mb-3">§ Empty drawer</p>
            <h3 className="font-display text-2xl mb-2">No documents yet.</h3>
            <p className="text-ink-500 mb-6">Start the first page of this workspace.</p>
            {canEdit && (
              <Button onClick={handleCreate} loading={creating}>
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                Create the first one
              </Button>
            )}
          </div>
        ) : (
          <ol className="border-t border-ink-900/10">
            {docs.map((doc, idx) => (
              <li key={doc._id}>
                <Link
                  to={`/documents/${doc._id}`}
                  className="group grid grid-cols-[40px_1fr_auto] items-center gap-6 py-5 border-b border-ink-900/10 hover:border-marigold-500 transition-colors animate-fade-up"
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  <span className="numeral">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl text-ink-900 truncate">
                      {doc.title || 'Untitled'}
                    </h3>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                      {doc.lastEditedBy?.name && (
                        <>By {doc.lastEditedBy.name} · </>
                      )}
                      {new Date(doc.updatedAt).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric',
                      })}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-ink-400 group-hover:text-marigold-600 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.75}
                  />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Members */}
      <MembersSection
        workspace={workspace}
        canManage={canManage}
        onChange={refresh}
      />
    </div>
  );
}

function MembersSection({ workspace, canManage, onChange }) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);

  const invite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      await workspaceApi.invite(workspace._id, {
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
      });
      toast.success(`Added ${inviteEmail}`);
      setInviteEmail('');
      onChange?.();
    } catch (err) {
      toast.error(apiError(err, 'Failed to add member'));
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (userId, role) => {
    try {
      await workspaceApi.updateMember(workspace._id, userId, { role });
      onChange?.();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const removeMember = async (userId, name) => {
    if (!confirm(`Remove ${name} from this workspace?`)) return;
    try {
      await workspaceApi.removeMember(workspace._id, userId);
      toast.success('Member removed');
      onChange?.();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <section>
      <header className="flex items-end justify-between mb-6">
        <div>
          <p className="eyebrow mb-2">§ The roster</p>
          <h2 className="font-display text-3xl">Members</h2>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 tabular-nums">
          {workspace.members.length.toString().padStart(2, '0')} on board
        </p>
      </header>

      {canManage && (
        <form
          onSubmit={invite}
          className="folio p-5 mb-6 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-4 items-end"
        >
          <Input
            label="Invite by email"
            type="email"
            placeholder="teammate@example.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
          />
          <div className="min-w-[140px]">
            <label className="label">Role</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="field bg-white px-3"
            >
              <option value="admin">Admin</option>
              <option value="member">Member</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <Button type="submit" loading={inviting}>
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            Add
          </Button>
        </form>
      )}

      <ol className="border-t border-ink-900/10">
        {workspace.members.map((m, idx) => {
          const u = m.user;
          if (!u) return null;
          const isOwner = m.role === 'owner';
          return (
            <li
              key={u._id}
              className="grid grid-cols-[40px_auto_1fr_auto] sm:grid-cols-[40px_auto_1fr_auto_auto] items-center gap-4 py-4 border-b border-ink-900/10"
            >
              <span className="numeral">{String(idx + 1).padStart(2, '0')}</span>
              <span
                className="h-9 w-9 rounded-full grid place-items-center font-display text-sm bg-ink-900/[0.06] text-ink-900 border border-ink-900/12"
              >
                {(u.name || '?').charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-ink-900 truncate">{u.name}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400 truncate">
                  {u.email}
                </p>
              </div>
              {canManage && !isOwner ? (
                <>
                  <select
                    value={m.role}
                    onChange={(e) => changeRole(u._id, e.target.value)}
                    className="bg-white border border-ink-900/12 px-2 py-1 text-xs font-mono uppercase tracking-[0.12em] text-ink-900 focus:border-marigold-500 outline-none"
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button
                    onClick={() => removeMember(u._id, u.name)}
                    className="text-ink-400 hover:text-vermillion-500 transition-colors"
                    title="Remove member"
                  >
                    <X className="h-4 w-4" strokeWidth={2} />
                  </button>
                </>
              ) : (
                <span className="px-2 py-0.5 border border-marigold-500/40 font-mono text-[9px] uppercase tracking-[0.12em] text-marigold-600 col-span-2 justify-self-end">
                  {m.role}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
