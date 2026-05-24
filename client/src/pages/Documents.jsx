import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowUpRight } from 'lucide-react';

import { workspaceApi } from '@/api/workspaces';
import { documentApi } from '@/api/documents';
import { apiError } from '@/api/axios';
import Spinner from '@/components/ui/Spinner';

export default function Documents() {
  const [workspaceDocs, setWorkspaceDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const wsRes = await workspaceApi.list();
        const workspaces = wsRes.data.data.workspaces;
        const all = await Promise.all(
          workspaces.map(async (ws) => {
            try {
              const r = await documentApi.listByWorkspace(ws._id);
              return { workspace: ws, documents: r.data.data.documents };
            } catch {
              return { workspace: ws, documents: [] };
            }
          })
        );
        if (active) setWorkspaceDocs(all.filter((w) => w.documents.length > 0));
      } catch (err) {
        toast.error(apiError(err, 'Failed to load documents'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner tone="marigold" /></div>;
  }

  const totalDocs = workspaceDocs.reduce((acc, w) => acc + w.documents.length, 0);

  return (
    <div className="px-12 py-12 max-w-7xl mx-auto">
      <div className="flex items-baseline justify-between border-b border-ink-900/10 pb-4 mb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § Documents / All
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 tabular-nums">
          {totalDocs.toString().padStart(2, '0')} pages · {workspaceDocs.length} rooms
        </p>
      </div>

      <header className="mb-12">
        <p className="eyebrow mb-3">All your pages</p>
        <h1 className="font-display text-display-sm leading-[1.0]">
          Documents
        </h1>
        <p className="mt-3 text-ink-500 max-w-md">
          Every document across every workspace you're in, most recent first.
        </p>
      </header>

      {workspaceDocs.length === 0 ? (
        <div className="border border-ink-900/10 bg-white/50 px-10 py-16 text-center">
          <p className="eyebrow mb-3">§ Blank shelf</p>
          <h3 className="font-display text-3xl mb-2">No documents yet.</h3>
          <p className="text-ink-500 mb-6">
            Open a workspace and start the first page.
          </p>
          <Link to="/workspaces" className="btn-primary">Go to workspaces</Link>
        </div>
      ) : (
        <div className="space-y-12">
          {workspaceDocs.map(({ workspace, documents }) => (
            <section key={workspace._id}>
              <header className="flex items-end justify-between mb-4">
                <div>
                  <p className="eyebrow mb-1.5">§ {workspace.slug}</p>
                  <h2 className="font-display text-2xl text-ink-900">
                    {workspace.name}
                  </h2>
                </div>
                <Link
                  to={`/workspaces/${workspace._id}`}
                  className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500 hover:text-marigold-600 transition-colors"
                >
                  Open workspace →
                </Link>
              </header>
              <ol className="border-t border-ink-900/10">
                {documents.map((doc, idx) => (
                  <li key={doc._id}>
                    <Link
                      to={`/documents/${doc._id}`}
                      className="group grid grid-cols-[40px_1fr_auto] items-center gap-6 py-4 border-b border-ink-900/10 hover:border-marigold-500 transition-colors"
                    >
                      <span className="numeral">{String(idx + 1).padStart(2, '0')}</span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg text-ink-900 truncate">
                          {doc.title || 'Untitled'}
                        </h3>
                        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                          {new Date(doc.updatedAt).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric',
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
