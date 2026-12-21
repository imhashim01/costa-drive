import { forwardRef, useId } from 'react';

const inputBase =
  'peer w-full rounded-xl border bg-white text-[16px] text-navy outline-none transition placeholder:text-navy/35 focus:border-navy focus:ring-4 focus:ring-gold/25 disabled:bg-mist disabled:text-navy/50';
const ok = 'border-line hover:border-navy/30';
const bad = 'border-red-400 focus:border-red-600 focus:ring-red-100';

/** Label + control + error/hint, wired for screen readers. Renders children with the generated id. */
export function Field({ label, error, hint, required, children, className = '', labelClassName = '' }) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    // min-w-0: lets the field shrink inside grid/flex rows instead of overflowing them.
    <div className={`min-w-0 ${className}`}>
      {label && (
        <label htmlFor={id} className={`mb-1.5 block text-[13px] font-semibold text-navy/75 ${labelClassName}`}>
          {label}
          {required && <span className="text-gold-600" aria-hidden="true"> *</span>}
        </label>
      )}
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy, 'aria-required': required || undefined })}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-[13px] font-semibold text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ icon: IconC, error, className = '', ...props }, ref) {
  return (
    <div className="relative min-w-0">
      {IconC && <IconC className="pointer-events-none absolute top-1/2 left-4 z-10 size-[18px] -translate-y-1/2 text-navy/40" aria-hidden="true" />}
      <input ref={ref} className={`${inputBase} ${error ? bad : ok} h-[52px] ${IconC ? 'pl-11' : 'pl-4'} pr-4 ${className}`} {...props} />
    </div>
  );
});

export const Select = forwardRef(function Select({ icon: IconC, error, className = '', children, ...props }, ref) {
  return (
    <div className="relative">
      {IconC && <IconC className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-navy/40" aria-hidden="true" />}
      <select ref={ref} className={`${inputBase} ${error ? bad : ok} h-[52px] cursor-pointer appearance-none ${IconC ? 'pl-11' : 'pl-4'} pr-10 ${className}`} {...props}>
        {children}
      </select>
      <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-navy/50" fill="currentColor">
        <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
      </svg>
    </div>
  );
});

export const Textarea = forwardRef(function Textarea({ error, className = '', rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={`${inputBase} ${error ? bad : ok} px-4 py-3 ${className}`} {...props} />;
});

export function Checkbox({ id, label, error, ...props }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[14.5px] text-navy">
      <input id={id} type="checkbox" className={`mt-0.5 size-5 shrink-0 cursor-pointer rounded accent-navy ${error ? 'outline-2 outline-red-400' : ''}`} {...props} />
      <span>{label}</span>
    </label>
  );
}
