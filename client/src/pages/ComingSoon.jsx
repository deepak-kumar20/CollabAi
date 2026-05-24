import { Construction } from 'lucide-react';

export default function ComingSoon({ title, phase }) {
  return (
    <div className="px-12 py-12 max-w-4xl mx-auto">
      <div className="flex items-baseline justify-between border-b border-ink-900/10 pb-4 mb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
          § {title}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-marigold-600">
          {phase}
        </p>
      </div>

      <header className="mb-12">
        <p className="eyebrow mb-3">Not in this issue</p>
        <h1 className="font-display text-display-sm leading-[1.0]">
          {title}
        </h1>
        <p className="mt-3 text-ink-500 max-w-md">
          This section is being typeset. It will ship in {phase}.
        </p>
      </header>

      <div className="border border-ink-900/10 bg-white/50 px-10 py-16 text-center">
        <span className="inline-grid place-items-center h-12 w-12 border border-ink-900/15 text-marigold-600 mb-6">
          <Construction className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <h2 className="font-display text-2xl mb-2">Coming in {phase}</h2>
        <p className="text-ink-500 max-w-md mx-auto">
          The current edition ships authentication, workspaces, the document
          editor, chat and the AI desk.
        </p>
      </div>
    </div>
  );
}
