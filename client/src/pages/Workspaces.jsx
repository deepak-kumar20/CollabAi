import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Users, X } from 'lucide-react';

import { workspaceApi } from '@/api/workspaces';
import { apiError } from '@/api/axios';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Spinner from '@/components/ui/Spinner';

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const refresh = () => {
    setLoading(true);
    workspaceApi
      .list()
      .then((res) => setWorkspaces(res.data.data.workspaces))
      .catch((err) => toast.error(apiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  return (
    <div className="px-12 py-12 max-w-7xl mx-auto">
      <div className="flex items-baseline justify-between border-b border-ink-900/10 pb-4 mb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § Workspaces / Index
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 tabular-nums">
          {workspaces.length.toString().padStart(2, '0')} total
        </p>
      </div>

      <header className="flex items-end justify-between mb-10 gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-2">All rooms</p>
          <h1 className="font-display text-display-sm leading-[1.0]">
            Workspaces
          </h1>
          <p className="mt-3 text-ink-500 max-w-md">
            Each workspace is a room: its own documents, channels and people.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
          New workspace
        </Button>
      </header>

      {showCreate && (
        <CreateWorkspaceForm
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); refresh(); }}
        />
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Spinner tone="marigold" /></div>
      ) : workspaces.length === 0 ? (
        <div className="border border-ink-900/10 bg-white/50 px-10 py-16 text-center">
          <p className="eyebrow mb-4">§ Blank page</p>
          <h3 className="font-display text-3xl mb-2">No workspaces yet.</h3>
          <p className="text-ink-500 mb-6">Make your first room above.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {workspaces.map((ws, idx) => (
            <Link
              key={ws._id}
              to={`/workspaces/${ws._id}`}
              className="group folio folio-hover p-5 animate-fade-up flex flex-col gap-4"
              style={{ animationDelay: `${idx * 40}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <Mark>{ws.name.charAt(0)}</Mark>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">
                  No. {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl text-ink-900 leading-tight">
                  {ws.name}
                </h3>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                  /{ws.slug} · {ws.myRole}
                </p>
              </div>
              <p className="text-sm text-ink-500 line-clamp-2 min-h-[40px]">
                {ws.description || <span className="italic text-ink-400">No description yet.</span>}
              </p>
              <div className="mt-auto pt-3 border-t border-ink-900/10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                <span className="flex items-center gap-1.5">
                  <Users className="h-3 w-3" strokeWidth={2} />
                  <span className="tabular-nums">{ws.memberCount}</span>
                </span>
                <span className="opacity-0 group-hover:opacity-100 text-marigold-600 transition-opacity">
                  Open →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Mark({ children }) {
  return (
    <span
      className="h-9 w-9 grid place-items-center font-display text-base bg-marigold-400 text-ink-950"
      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.2)' }}
    >
      {String(children).charAt(0).toUpperCase()}
    </span>
  );
}

function CreateWorkspaceForm({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await workspaceApi.create(form);
      toast.success('Workspace created');
      onCreated();
    } catch (err) {
      toast.error(apiError(err, 'Failed to create workspace'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="paper relative grain mb-10 p-8 animate-fade-up border border-ink-900/10"
         style={{ boxShadow: '0 18px 40px -20px rgba(12,9,7,0.18)' }}>
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 text-ink-500 hover:text-ink-900 transition-colors"
        title="Close"
      >
        <X className="h-4 w-4" strokeWidth={2.5} />
      </button>
      <p className="eyebrow-paper mb-3">§ Compose</p>
      <h2 className="font-display text-3xl text-ink-900 leading-tight mb-6">
        A new <em className="wonky text-marigold-600">workspace</em>.
      </h2>
      <form onSubmit={onSubmit} className="space-y-6">
        <Input paper label="Name" name="name" value={form.name} onChange={onChange}
               placeholder="Acme Marketing Team" required />
        <Input paper label="Description (optional)" name="description"
               value={form.description} onChange={onChange}
               placeholder="What lives in this room?" />
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500 hover:text-ink-900 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-ink-900 text-cream-50 hover:bg-ink-800 transition-colors font-display disabled:opacity-50"
          >
            {loading ? 'Creating…' : 'Create workspace'}
          </button>
        </div>
      </form>
    </div>
  );
}
