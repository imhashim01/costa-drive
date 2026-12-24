import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { assetUrl } from '../../config/site.js';
import { DemoNotice, ImageUpload, LocalizedField, PageTitle, SelectField, TextField, Toggle } from '../../components/admin/AdminUi.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ConfirmDialog, Modal, useToast } from '../../components/ui/Overlay.jsx';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/States.jsx';
import { ICONS } from '../../components/ui/Icon.jsx';

/**
 * Generic list + modal editor used for services, vehicles and testimonials.
 * `toBody` strips server-managed fields; field errors from the API are shown inline.
 */
function CrudPage({ title, subtitle, resource, empty, newItem, renderRow, renderForm, toBody, itemLabel }) {
  const toast = useToast();
  const [state, setState] = useState({ loading: true, items: [], error: '' });
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(() => {
    resource
      .list()
      .then((items) => setState({ loading: false, items, error: '' }))
      .catch((e) => setState({ loading: false, items: [], error: toApiError(e).message }));
  }, [resource]);
  useEffect(load, [load]);

  const save = async () => {
    setBusy(true);
    setErrors({});
    try {
      const body = toBody(editing);
      if (editing.id) await resource.update(editing.id, body);
      else await resource.create(body);
      toast.success('Guardado');
      setEditing(null);
      load();
    } catch (e) {
      const err = toApiError(e);
      setErrors(err.fieldErrors);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const move = async (item, dir) => {
    const idx = state.items.findIndex((x) => x.id === item.id);
    const other = state.items[idx + dir];
    if (!other) return;
    try {
      // Re-number both items so the order is explicit even when sortOrder values were equal.
      await Promise.all([resource.update(item.id, { sortOrder: idx + dir }), resource.update(other.id, { sortOrder: idx })]);
      load();
    } catch (e) {
      toast.error(toApiError(e).message);
    }
  };

  const quickToggle = async (item, field) => {
    try {
      await resource.update(item.id, { [field]: !item[field] });
      load();
    } catch (e) {
      toast.error(toApiError(e).message);
    }
  };

  return (
    <>
      <PageTitle title={title} subtitle={subtitle} actions={<Button variant="navy" onClick={() => { setErrors({}); setEditing(newItem()); }} className="!min-h-11"><Plus className="size-4" aria-hidden="true" /> Añadir</Button>} />
      <DemoNotice show={state.items.some((x) => x.isDemo)} />
      {state.loading ? (
        <Spinner />
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : state.items.length === 0 ? (
        <EmptyState message={empty} />
      ) : (
        <ul className="grid gap-3">
          {state.items.map((item, i) => (
            <li key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line">
              <div className="flex flex-col">
                <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => move(item, -1)} className="grid size-7 place-items-center rounded text-navy hover:bg-mist disabled:opacity-30"><ArrowUp className="size-4" aria-hidden="true" /></button>
                <button type="button" aria-label="Bajar" disabled={i === state.items.length - 1} onClick={() => move(item, 1)} className="grid size-7 place-items-center rounded text-navy hover:bg-mist disabled:opacity-30"><ArrowDown className="size-4" aria-hidden="true" /></button>
              </div>
              <div className="min-w-0 flex-1">{renderRow(item, quickToggle)}</div>
              <div className="flex gap-1">
                <button type="button" onClick={() => { setErrors({}); setEditing(structuredClone(item)); }} aria-label={`Editar ${itemLabel(item)}`} className="grid size-10 place-items-center rounded-full text-navy hover:bg-mist"><Pencil className="size-4" aria-hidden="true" /></button>
                <button type="button" onClick={() => setToDelete(item)} aria-label={`Eliminar ${itemLabel(item)}`} className="grid size-10 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Editar: ${itemLabel(editing)}` : 'Nuevo'}
        size="lg"
        footer={<><Button variant="subtle" onClick={() => setEditing(null)} className="!min-h-11">Cancelar</Button><Button variant="navy" loading={busy} onClick={save} className="!min-h-11">Guardar</Button></>}
      >
        {editing && renderForm(editing, (patch) => setEditing((e) => ({ ...e, ...patch })), errors)}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar"
        message={toDelete ? `¿Eliminar «${itemLabel(toDelete)}»? Esta acción no se puede deshacer.` : ''}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          try {
            await resource.remove(toDelete.id);
            toast.success('Eliminado');
            setToDelete(null);
            load();
          } catch (e) {
            toast.error(toApiError(e).message);
          }
        }}
      />
    </>
  );
}

const ActiveBadge = ({ on, onClick, labels = ['Activo', 'Inactivo'] }) => (
  <button type="button" onClick={onClick} className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`} title="Cambiar">
    {on ? labels[0] : labels[1]}
  </button>
);
const Thumb = ({ src }) => (
  <span className="img-fallback block size-14 shrink-0 overflow-hidden rounded-xl">{src && <img src={assetUrl(src)} alt="" className="size-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />}</span>
);

function FeaturesEditor({ value = [], onChange, label }) {
  return (
    <div className="grid gap-3">
      <p className="text-[13px] font-semibold text-navy/75">{label}</p>
      {value.map((f, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1"><LocalizedField label={`#${i + 1}`} value={f} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} /></div>
          <button type="button" aria-label="Quitar" onClick={() => onChange(value.filter((_, j) => j !== i))} className="mt-7 grid size-10 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { es: '' }])} className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full bg-mist px-4 text-[14px] font-bold text-navy"><Plus className="size-4" aria-hidden="true" /> Añadir punto</button>
    </div>
  );
}

const slugify = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const clean = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const cleanLocalized = (o = {}) => Object.fromEntries(['es', 'ca', 'en', 'fr', 'de', 'ru', 'nl', 'zh'].map((l) => [l, o[l] || '']));

export function ServicesAdminPage() {
  return (
    <CrudPage
      title="Servicios"
      subtitle="Se muestran en la web en este orden. Los inactivos no son visibles."
      resource={adminApi.services}
      empty="Todavía no hay servicios."
      itemLabel={(s) => s.name?.es || 'Servicio'}
      newItem={() => ({ slug: '', name: { es: '' }, summary: {}, description: {}, features: [], icon: 'car', image: '', active: true, sortOrder: 99 })}
      toBody={(s) => ({ ...clean(s, ['slug', 'icon', 'image', 'active', 'sortOrder']), name: cleanLocalized(s.name), summary: cleanLocalized(s.summary), description: cleanLocalized(s.description), features: (s.features || []).map(cleanLocalized).filter((f) => f.es) })}
      renderRow={(s, toggle) => (
        <div className="flex items-center gap-4">
          <Thumb src={s.image} />
          <div className="min-w-0">
            <p className="font-extrabold text-navy">{s.name?.es} {s.isDemo && <span className="ml-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px]">DEMO</span>}</p>
            <p className="truncate text-[13px] text-muted">/servicios/{s.slug}</p>
          </div>
          <ActiveBadge on={s.active} onClick={() => toggle(s, 'active')} />
        </div>
      )}
      renderForm={(s, set, errors) => (
        <div className="grid gap-5">
          <LocalizedField label="Nombre" required value={s.name} onChange={(name) => set({ name, ...(!s.id && !s.slugTouched ? { slug: slugify(name.es) } : {}) })} error={errors['name.es']} />
          <TextField label="Slug (URL)" value={s.slug} onChange={(e) => set({ slug: e.target.value, slugTouched: true })} error={errors.slug} hint="Minúsculas y guiones. Cambiarlo rompe enlaces existentes." />
          <LocalizedField label="Resumen (tarjeta)" multiline rows={2} maxLength={300} value={s.summary} onChange={(summary) => set({ summary })} />
          <LocalizedField label="Descripción (página del servicio)" multiline rows={6} maxLength={5000} value={s.description} onChange={(description) => set({ description })} />
          <FeaturesEditor label="Qué incluye" value={s.features} onChange={(features) => set({ features })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Icono" value={s.icon} onChange={(e) => set({ icon: e.target.value })}>
              {['plane', 'train-front', 'car', 'moon', 'mountain', 'users', 'map-pin', 'briefcase', 'clock'].filter((k) => ICONS[k]).map((k) => <option key={k} value={k}>{k}</option>)}
            </SelectField>
            <Toggle label="Visible en la web" checked={s.active} onChange={(active) => set({ active })} />
          </div>
          <ImageUpload value={s.image} onChange={(image) => set({ image })} />
          {errors.image && <p className="text-[13px] font-semibold text-red-600">{errors.image}</p>}
        </div>
      )}
    />
  );
}

const CATEGORIES = { standard: 'Estándar', large: 'Gran capacidad', premium: 'Premium', adapted: 'Adaptado' };

export function VehiclesAdminPage() {
  return (
    <CrudPage
      title="Flota"
      subtitle="Vehículos que el cliente puede elegir al reservar. La capacidad se valida en cada reserva."
      resource={adminApi.vehicles}
      empty="Todavía no hay vehículos."
      itemLabel={(v) => v.name?.es || 'Vehículo'}
      newItem={() => ({ name: { es: '' }, tagline: {}, description: {}, features: [], category: 'standard', image: '', passengerCapacity: 4, luggageCapacity: 3, active: true, sortOrder: 99 })}
      toBody={(v) => ({ ...clean(v, ['category', 'image', 'active', 'sortOrder']), passengerCapacity: Number(v.passengerCapacity), luggageCapacity: Number(v.luggageCapacity), name: cleanLocalized(v.name), tagline: cleanLocalized(v.tagline), description: cleanLocalized(v.description), features: (v.features || []).map(cleanLocalized).filter((f) => f.es) })}
      renderRow={(v, toggle) => (
        <div className="flex items-center gap-4">
          <Thumb src={v.image} />
          <div className="min-w-0">
            <p className="font-extrabold text-navy">{v.name?.es} {v.isDemo && <span className="ml-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px]">DEMO</span>}</p>
            <p className="text-[13px] text-muted">{CATEGORIES[v.category]} · {v.passengerCapacity} pasajeros · {v.luggageCapacity} maletas</p>
          </div>
          <ActiveBadge on={v.active} onClick={() => toggle(v, 'active')} labels={['Disponible', 'No disponible']} />
        </div>
      )}
      renderForm={(v, set, errors) => (
        <div className="grid gap-5">
          <LocalizedField label="Nombre" required value={v.name} onChange={(name) => set({ name })} error={errors['name.es']} />
          <LocalizedField label="Subtítulo" value={v.tagline} onChange={(tagline) => set({ tagline })} />
          <LocalizedField label="Descripción" multiline value={v.description} onChange={(description) => set({ description })} />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Categoría" value={v.category} onChange={(e) => set({ category: e.target.value })}>
              {Object.entries(CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </SelectField>
            <TextField label="Pasajeros" type="number" min={1} max={16} value={v.passengerCapacity} onChange={(e) => set({ passengerCapacity: e.target.value })} error={errors.passengerCapacity} />
            <TextField label="Maletas" type="number" min={0} max={30} value={v.luggageCapacity} onChange={(e) => set({ luggageCapacity: e.target.value })} error={errors.luggageCapacity} />
          </div>
          <FeaturesEditor label="Características" value={v.features} onChange={(features) => set({ features })} />
          <Toggle label="Disponible para reservar" checked={v.active} onChange={(active) => set({ active })} />
          <ImageUpload value={v.image} onChange={(image) => set({ image })} />
        </div>
      )}
    />
  );
}

export function TestimonialsAdminPage() {
  return (
    <CrudPage
      title="Opiniones"
      subtitle="Los clientes dejan su opinión en /valorar (puedes enviarles ese enlace por WhatsApp). Llegan ocultas: revísalas y pulsa «Oculta» para publicarlas. Solo las publicadas cuentan para las estrellas de la web."
      resource={adminApi.testimonials}
      empty="Todavía no hay opiniones."
      itemLabel={(t) => t.authorName}
      newItem={() => ({ authorName: '', context: '', quote: '', rating: 5, source: '', verified: false, published: false, sortOrder: 99 })}
      toBody={(t) => ({ ...clean(t, ['authorName', 'context', 'quote', 'source', 'verified', 'published', 'sortOrder']), rating: t.rating ? Number(t.rating) : null })}
      renderRow={(t, toggle) => (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-extrabold text-navy">
              {t.authorName}{' '}
              {t.rating ? <span className="ml-1 text-gold-600" aria-label={`${t.rating} estrellas`}>{'★'.repeat(t.rating)}<span className="text-navy/20">{'★'.repeat(5 - t.rating)}</span></span> : null}
              {t.origin === 'customer' && !t.published && <span className="ml-2 rounded-full bg-gold-100 px-2 py-0.5 text-[11px]">Nueva de un cliente · revisar</span>}
              {t.isDemo && <span className="ml-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px]">DEMO</span>}{' '}
              {t.verified && <span className="ml-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] text-sky-800">Viaje verificado</span>}
            </p>
            {(t.context || t.bookingReference || t.createdAt) && (
              <p className="text-[12.5px] text-muted">
                {[t.context, t.bookingReference && `Reserva ${t.bookingReference}`, t.createdAt && new Date(t.createdAt).toLocaleDateString('es-ES')].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="line-clamp-2 text-[13.5px] text-muted">“{t.quote}”</p>
          </div>
          <ActiveBadge on={t.published} onClick={() => toggle(t, 'published')} labels={['Publicada', 'Oculta']} />
        </div>
      )}
      renderForm={(t, set, errors) => (
        <div className="grid gap-4">
          <TextField label="Nombre del cliente (o iniciales)" value={t.authorName} onChange={(e) => set({ authorName: e.target.value })} error={errors.authorName} />
          <TextField label="Contexto (ej. Traslado al aeropuerto)" value={t.context} onChange={(e) => set({ context: e.target.value })} />
          <TextField label="Opinión" as="textarea" rows={4} maxLength={600} value={t.quote} onChange={(e) => set({ quote: e.target.value })} error={errors.quote} />
          <SelectField label="Estrellas" value={t.rating ?? ''} onChange={(e) => set({ rating: e.target.value ? Number(e.target.value) : null })} error={errors.rating}>
            <option value="">Sin estrellas</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>
            ))}
          </SelectField>
          <TextField label="Fuente (ej. Google, email)" value={t.source} onChange={(e) => set({ source: e.target.value })} />
          <Toggle label="Opinión verificada" hint="Se marca sola si el cliente indicó la referencia de un viaje completado. Márcala tú solo si puedes demostrar que es un cliente real." checked={t.verified} onChange={(verified) => set({ verified })} />
          <Toggle label="Publicar en la web" checked={t.published} onChange={(published) => set({ published })} />
        </div>
      )}
    />
  );
}
