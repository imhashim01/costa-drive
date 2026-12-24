import { useId, useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { shrinkImage } from '../../utils/shrinkImage.js';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { assetUrl } from '../../config/site.js';
import { useToast } from '../ui/Overlay.jsx';

export const STATUS = {
  pending: { label: 'Pendiente', cls: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Confirmada', cls: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Rechazada', cls: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelada', cls: 'bg-slate-200 text-slate-700' },
  completed: { label: 'Completada', cls: 'bg-sky-100 text-sky-800' },
};

export function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, cls: 'bg-mist text-navy' };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-bold whitespace-nowrap ${s.cls}`}>{s.label}</span>;
}

export function PageTitle({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-extrabold text-navy md:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[14.5px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = '', actions }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-extrabold text-navy">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function DemoNotice({ show, children = 'Contenido de demostración: sustitúyelo por datos reales confirmados por el cliente.' }) {
  if (!show) return null;
  return <p className="mb-4 rounded-xl bg-gold-100 px-4 py-2.5 text-[13.5px] font-semibold text-navy">{children}</p>;
}

export const LANGS = [
  ['es', 'ES'],
  ['ca', 'CA'],
  ['en', 'EN'],
  ['fr', 'FR'],
  ['de', 'DE'],
  ['ru', 'RU'],
  ['nl', 'NL'],
  ['zh', 'ZH'],
];

/** Edits a { es, ca, en, fr, nl } object with language tabs. Spanish is required where marked. */
export function LocalizedField({ label, value = {}, onChange, multiline = false, required = false, rows = 3, maxLength, error }) {
  const [lang, setLang] = useState('es');
  const id = useId();
  const Comp = multiline ? 'textarea' : 'input';
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-navy/75">
          {label} {required && <span className="text-gold-600">*</span>}
        </label>
        <div role="tablist" aria-label={`Idioma de ${label}`} className="flex gap-1">
          {LANGS.map(([code, short]) => (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={lang === code}
              onClick={() => setLang(code)}
              className={`min-h-7 rounded-md px-2 text-[11.5px] font-bold ${lang === code ? 'bg-navy text-white' : value?.[code] ? 'bg-mist text-navy' : 'text-muted hover:bg-mist'}`}
            >
              {short}
            </button>
          ))}
        </div>
      </div>
      <Comp
        id={id}
        rows={multiline ? rows : undefined}
        maxLength={maxLength}
        value={value?.[lang] || ''}
        placeholder={lang !== 'es' && value?.es ? `(Usa el texto en español si se deja vacío) ${value.es.slice(0, 60)}` : ''}
        onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
        className={`w-full rounded-xl border bg-white px-3.5 text-[15px] text-navy outline-none focus:border-navy focus:ring-4 focus:ring-gold/25 ${multiline ? 'py-2.5' : 'h-11'} ${error ? 'border-red-400' : 'border-line'}`}
      />
      {error && <p className="mt-1 text-[12.5px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}

const inputCls = 'w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-navy outline-none focus:border-navy focus:ring-4 focus:ring-gold/25 disabled:bg-mist';

export function TextField({ label, error, hint, className = '', as = 'input', ...props }) {
  const id = useId();
  const Comp = as;
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-navy/75">{label}</label>}
      <Comp id={id} aria-invalid={Boolean(error)} className={`${inputCls} ${as === 'textarea' ? 'py-2.5' : 'h-11'} ${error ? '!border-red-400' : ''}`} {...props} />
      {error ? <p className="mt-1 text-[12.5px] font-semibold text-red-600">{error}</p> : hint ? <p className="mt-1 text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function SelectField({ label, error, className = '', children, ...props }) {
  const id = useId();
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-navy/75">{label}</label>}
      <select id={id} className={`${inputCls} h-11 cursor-pointer`} {...props}>{children}</select>
      {error && <p className="mt-1 text-[12.5px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input id={id} type="checkbox" role="switch" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 cursor-pointer accent-navy" />
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-[14.5px] font-semibold text-navy">{label}</span>
        {hint && <span className="block text-[12.5px] text-muted">{hint}</span>}
      </label>
    </div>
  );
}

/** Uploads to /api/admin/media (validated server-side) and returns the stored URL. */
export function ImageUpload({ label = 'Imagen', value, onChange }) {
  const toast = useToast();
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Formato no permitido. Usa JPG, PNG o WebP.');
    setBusy(true);
    try {
      const small = await shrinkImage(file); // resized in the browser: small uploads, small downloads
      if (small.size > 4 * 1024 * 1024) {
        toast.error('La imagen supera 4 MB incluso reducida. Prueba con otra foto.');
        return;
      }
      const media = await adminApi.uploadImage(small);
      onChange(media.url);
      toast.success('Imagen subida');
    } catch (e) {
      toast.error(toApiError(e).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-navy/75">{label}</p>
      <div className="flex items-center gap-4">
        <div className="img-fallback grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl">
          {value && <img src={assetUrl(value)} alt="" className="size-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-mist px-4 text-[14px] font-bold text-navy hover:bg-line">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />} Subir imagen
          </button>
          {value && (
            <button type="button" onClick={() => onChange('')} className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-[14px] font-bold text-red-600 hover:bg-red-50">
              <Trash2 className="size-4" aria-hidden="true" /> Quitar
            </button>
          )}
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} aria-label={label} />
        </div>
      </div>
      <p className="mt-1.5 text-[12px] text-muted">JPG, PNG o WebP · se reduce automáticamente a 1600 px. También se admiten rutas /images/… del sitio.</p>
    </div>
  );
}

/** Turns server field errors (e.g. "name.es", "contact.phone") into a flat map. */
export const fieldErrorsFrom = (err) => toApiError(err).fieldErrors;
