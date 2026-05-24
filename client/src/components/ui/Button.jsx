import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  ink: 'btn-ink',
};

export default function Button({
  variant = 'primary',
  className = '',
  loading = false,
  children,
  ...props
}) {
  return (
    <button
      className={clsx(variants[variant] || variants.primary, className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.5} />}
      {children}
    </button>
  );
}
