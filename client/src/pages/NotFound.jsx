import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen grain bg-cream-50 grid place-items-center px-6">
      <div className="text-center max-w-xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500 mb-4">
          § 404 / Page not found
        </p>
        <p className="font-display text-[12rem] leading-none text-marigold-600 [&_em]:wonky tabular-nums">
          4<em>0</em>4
        </p>
        <h1 className="mt-6 font-display text-3xl text-ink-900">
          The page is <em className="wonky text-marigold-600">missing</em>.
        </h1>
        <p className="mt-3 text-ink-500 max-w-md mx-auto">
          You may have followed a broken link, or the address is from a future issue.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-marigold-600 hover:text-marigold-500 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
          Back to the cover
        </Link>
      </div>
    </div>
  );
}
