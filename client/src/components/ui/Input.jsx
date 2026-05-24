import { forwardRef } from 'react';
import clsx from 'clsx';

/**
 * Editorial input — borderless except for a bottom rule.
 * Pass `paper` for the cream-paper scope (auth pages, modals over paper).
 */
const Input = forwardRef(function Input(
  { label, error, paper = false, className = '', id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className={paper ? 'label-paper' : 'label'}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={ref}
        className={clsx(
          paper ? 'field-paper' : 'field',
          error && '!border-vermillion-500 focus:!border-vermillion-500',
          className
        )}
        {...props}
      />
      {error && (
        <p className="mt-1.5 font-mono text-[11px] uppercase tracking-marquee text-vermillion-400">
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;
