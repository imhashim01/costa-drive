import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, Eye, Search, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageTitle, SelectField, STATUS, StatusBadge, TextField } from '../../components/admin/AdminUi.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ConfirmDialog, useToast } from '../../components/ui/Overlay.jsx';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/States.jsx';
import { formatDate, formatMoney } from '../../utils/format.js';

const FILTER_KEYS = ['q', 'status', 'from', 'to', 'dateField', 'sort', 'page'];

function priceCell(b) {
  if (b.confirmedFare == null && b.fareAgreement === 'fixed') return <span className="font-bold text-gold-600">Precio cerrado</span>;
  if (b.confirmedFare == null && b.pricing?.type === 'meter') return <span className="text-muted">Taxímetro</span>;
  if (b.confirmedFare != null) return <span className="font-bold text-emerald-700">{formatMoney(b.confirmedFare)}</span>;
  if (b.pricing?.amount != null) return <span>{b.pricing.type === 'estimate' ? '≈ ' : ''}{formatMoney(b.pricing.amount)}</span>;
  return <span className="text-muted">A presupuestar</span>;
}

export function BookingsPage() {
  const [params, setParams] = useSearchParams();
  const { can } = useAuth();
  const toast = useToast();
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || '']));
  const [search, setSearch] = useState(filters.q);
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const [toDelete, setToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const query = { ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), limit: 20 };
  const queryKey = JSON.stringify(query);

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    adminApi.bookings
      .list(JSON.parse(queryKey))
      .then((data) => setState({ loading: false, data, error: '' }))
      .catch((e) => setState({ loading: false, data: null, error: toApiError(e).message }));
  }, [queryKey]);
  useEffect(load, [load]);

  // Debounced search box → URL
  useEffect(() => {
    const id = setTimeout(() => {
      if (search !== filters.q) update({ q: search });
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(patch) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  }

  const changeStatus = async (b, status) => {
    setBusyId(b.id);
    try {
      await adminApi.bookings.update(b.id, { status });
      toast.success(`${b.reference}: ${STATUS[status].label}`);
      load();
    } catch (e) {
      toast.error(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const doDelete = async () => {
    setBusyId(toDelete.id);
    try {
      await adminApi.bookings.remove(toDelete.id);
      toast.success(`Reserva ${toDelete.reference} eliminada`);
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = async () => {
    try {
      const { page, limit, ...rest } = query;
      const blob = await adminApi.bookings.exportCsv(rest);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reservas-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(toApiError(e).message);
    }
  };

  const d = state.data;
  const page = Number(filters.page) || 1;

  return (
    <>
      <PageTitle
        title="Reservas"
        subtitle={d ? `${d.total} resultado${d.total === 1 ? '' : 's'}` : ' '}
        actions={<Button variant="outline" onClick={exportCsv} className="!min-h-11"><Download className="size-4" aria-hidden="true" /> Exportar CSV</Button>}
      />

      <div className="mb-5 grid gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr]">
        <div className="relative">
          <label htmlFor="bk-search" className="mb-1.5 block text-[13px] font-semibold text-navy/75">Buscar</label>
          <Search className="pointer-events-none absolute bottom-3 left-3 size-4 text-muted" aria-hidden="true" />
          <input id="bk-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Referencia, cliente, email, teléfono, lugar…" className="h-11 w-full rounded-xl border border-line pr-3 pl-9 text-[15px] outline-none focus:border-navy focus:ring-4 focus:ring-gold/25" />
        </div>
        <SelectField label="Estado" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Todos</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </SelectField>
        <SelectField label="Filtrar fechas por" value={filters.dateField || 'pickup'} onChange={(e) => update({ dateField: e.target.value === 'pickup' ? '' : e.target.value })}>
          <option value="pickup">Fecha del servicio</option>
          <option value="created">Fecha de solicitud</option>
        </SelectField>
        <TextField label="Desde" type="date" value={filters.from} onChange={(e) => update({ from: e.target.value })} />
        <TextField label="Hasta" type="date" value={filters.to} onChange={(e) => update({ to: e.target.value })} />
        <SelectField label="Orden" value={filters.sort || '-createdAt'} onChange={(e) => update({ sort: e.target.value })}>
          <option value="-createdAt">Más recientes</option>
          <option value="createdAt">Más antiguas</option>
          <option value="pickupAt">Servicio más próximo</option>
          <option value="-pickupAt">Servicio más lejano</option>
        </SelectField>
      </div>

      {state.loading && !d ? (
        <Spinner />
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : d.items.length === 0 ? (
        <EmptyState message="No hay reservas con estos filtros." />
      ) : (
        <>
          {/* Desktop table */}
          <div className={`hidden overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-line lg:block ${state.loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-left text-[13.5px]">
              <caption className="sr-only">Listado de reservas</caption>
              <thead className="border-b border-line bg-mist text-[12px] tracking-wide text-muted uppercase">
                <tr>
                  {['Referencia', 'Cliente', 'Teléfono', 'Origen', 'Destino', 'Fecha', 'Hora', 'Pax', 'Vehículo', 'Precio', 'Estado', 'Acciones'].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3 font-bold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.items.map((b) => (
                  <tr key={b.id} className="align-top hover:bg-mist/60">
                    <td className="px-3 py-3 font-mono text-[12.5px] font-bold whitespace-nowrap text-navy"><Link to={`/admin/reservas/${b.id}`} className="hover:underline">{b.reference}</Link></td>
                    <td className="px-3 py-3 font-semibold text-navy">{b.customer.name}{b.source === 'whatsapp' && <span className="block text-[11.5px] font-bold text-[#128C4B]">WhatsApp</span>}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {b.customer.phone ? (
                        <a href={`tel:${b.customer.phoneCountryCode}${b.customer.phone.replace(/\D/g, '')}`} className="hover:underline">{b.customer.phoneCountryCode} {b.customer.phone}</a>
                      ) : (
                        <span className="text-muted">{b.source === 'whatsapp' ? 'Por WhatsApp' : '—'}</span>
                      )}
                    </td>
                    <td className="max-w-40 px-3 py-3">{b.pickup}</td>
                    <td className="max-w-40 px-3 py-3">{b.destination}{b.tripType === 'return' && <span className="block text-[11.5px] font-bold text-gold-600">Ida y vuelta</span>}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{formatDate(b.date, 'es', { day: '2-digit', month: 'short', year: '2-digit' })}</td>
                    <td className="px-3 py-3">{b.time}</td>
                    <td className="px-3 py-3 text-center">{b.passengers}</td>
                    <td className="px-3 py-3">{b.vehicleName || '—'}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{priceCell(b)}</td>
                    <td className="px-3 py-3">
                      <label className="sr-only" htmlFor={`st-${b.id}`}>Estado de {b.reference}</label>
                      <select
                        id={`st-${b.id}`}
                        value={b.status}
                        disabled={busyId === b.id}
                        onChange={(e) => changeStatus(b, e.target.value)}
                        className={`h-8 cursor-pointer rounded-full border-0 px-2 text-[12px] font-bold ${STATUS[b.status].cls}`}
                      >
                        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <Link to={`/admin/reservas/${b.id}`} aria-label={`Ver ${b.reference}`} className="grid size-8 place-items-center rounded-full text-navy hover:bg-line"><Eye className="size-4" aria-hidden="true" /></Link>
                        {can('owner', 'admin') && (
                          <button type="button" onClick={() => setToDelete(b)} aria-label={`Eliminar ${b.reference}`} className="grid size-8 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="grid gap-3 lg:hidden">
            {d.items.map((b) => (
              <li key={b.id} className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-line">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/admin/reservas/${b.id}`} className="font-mono text-[13px] font-bold text-navy">{b.reference}</Link>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-2 font-bold text-navy">{b.customer.name}</p>
                <p className="text-[13.5px] text-muted">{b.pickup} → {b.destination}</p>
                <p className="mt-1 text-[13.5px] text-navy">{formatDate(b.date, 'es')} · {b.time} · {b.passengers} pax</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[13.5px]">{priceCell(b)}</span>
                  <Link to={`/admin/reservas/${b.id}`} className="inline-flex min-h-10 items-center rounded-full bg-navy px-4 text-[13px] font-bold text-white">Gestionar</Link>
                </div>
              </li>
            ))}
          </ul>

          <nav aria-label="Paginación" className="mt-5 flex items-center justify-between gap-3">
            <p className="text-[13.5px] text-muted">Página {d.page} de {d.pages}</p>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-white px-4 text-[14px] font-bold text-navy ring-1 ring-line disabled:opacity-40">
                <ChevronLeft className="size-4" aria-hidden="true" /> Anterior
              </button>
              <button type="button" disabled={page >= d.pages} onClick={() => update({ page: String(page + 1) })} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-white px-4 text-[14px] font-bold text-navy ring-1 ring-line disabled:opacity-40">
                Siguiente <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </nav>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar reserva"
        message={toDelete ? `¿Eliminar definitivamente la reserva ${toDelete.reference} de ${toDelete.customer.name}? Esta acción no se puede deshacer. Si solo quieres anularla, cambia su estado a «Cancelada».` : ''}
        confirmLabel="Eliminar"
        danger
        loading={busyId === toDelete?.id}
        onConfirm={doDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
