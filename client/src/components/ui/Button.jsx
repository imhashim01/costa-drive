import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

// Button styles from the prototype.
const base =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold whitespace-nowrap transition-all duration-300 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60';
const variants = {
  gold: 'bg-gold text-navy hover:bg-[#ffc94d] hover:shadow-[0_10px_30px_-10px_rgb(245_184_46_/_0.8)]',
  navy: 'bg-navy text-white hover:bg-navy-700',
  ghostLight: 'border border-white/30 text-white backdrop-blur-sm hover:border-white hover:bg-white/10',
  outline: 'border border-navy/15 text-navy hover:border-navy hover:bg-navy hover:text-white',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  subtle: 'bg-mist text-navy hover:bg-line',
};

export function Button({ variant = 'gold', to, href, loading = false, className = '', children, ...props }) {
  const cls = `${base} ${variants[variant]} ${className}`;
  const content = (
    <>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </>
  );
  if (to) return <Link to={to} className={cls} {...props}>{content}</Link>;
  if (href) return <a href={href} className={cls} {...props}>{content}</a>;
  return (
    <button type="button" className={cls} {...props} disabled={loading || props.disabled} aria-busy={loading || undefined}>
      {content}
    </button>
  );
}
