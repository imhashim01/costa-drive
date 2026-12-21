import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { Card, PageTitle, StatusBadge } from '../../components/admin/AdminUi.jsx';
import { ErrorState, Spinner } from '../../components/ui/States.jsx';
import { formatDate } from '../../utils/format.js';

function Stat({ label, value, to, accent }) {
  const body = (
    <>
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className={`mt-2 text-[32px] leading-none font-extrabold ${accent || 'text-navy'}`}>{value}</p>
    </>
  );
  return to ? (
    <Link to={to} className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line transition hover:ring-navy">{body}</Link>
  ) : (
    <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">{body}</div>
  );
}

/** Small bar chart of booking requests per day (last 30 days). Plain SVG, no chart library. */
function DailyChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${data.length * 10} 60`} className="h-32 w-full" preserveAspectRatio="none" role="img" aria-label={`Solicitudes por día en los últimos 30 días: ${total} en total`}>
        {data.map((d, i) => {
          const h = (d.count / max) * 54;
          return (
            <rect key={d.date} x={i * 10 + 1.5} y={58 - h} width={7} height={Math.max(h, 0.8)} rx={1.5} fill={d.count ? '#101d2b' : '#e4e8ee'}>
              <title>{`${d.date}: ${d.count}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex justify-between text-[12px] text-muted">
        <span>{formatDate(data[0]?.date, 'es', { day: 'numeric', month: 'short' })}</span>
        <span>{total} solicitudes en 30 días</span>
        <span>Hoy</span>
      </figcaption>
    </figure>
  );
}

function BookingList({ items, empty }) {
  if (!items.length) return <p className="text-[14.5px] text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((b) => (
        <li key={b.id}>
          <Link to={`/admin/reservas/${b.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-mist">
            <span className="min-w-0">
              <span className="block text-[14.5px] font-bold text-navy">{b.customer?.name} <span className="font-mono text-[12px] text-muted">{b.reference}</span></span>
              <span className="block truncate text-[13px] text-muted">{b.pickup} → {b.destination}</span>
            </span>
            <span className="flex items-center gap-3 text-[13px] text-navy">
              {formatDate(b.date, 'es', { day: 'numeric', month: 'short' })} · {b.time}
              <StatusBadge status={b.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DashboardPage() {
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    adminApi
      .stats()
      .then((data) => setState({ loading: false, data, error: '' }))
      .catch((e) => setState({ loading: false, data: null, error: toApiError(e).message }));
  }, []);
  useEffect(load, [load]);

  const d = state.data;
  return (
    <>
      <PageTitle title="Panel" subtitle="Resumen de las solicitudes de reserva" />
      {state.loading && !d ? (
        <Spinner />
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            <Stat label="Total" value={d.total} to="/admin/reservas" />
            <Stat label="Pendientes" value={d.pending} to="/admin/reservas?status=pending" accent="text-amber-600" />
            <Stat label="Confirmadas" value={d.confirmed} to="/admin/reservas?status=confirmed" accent="text-emerald-600" />
            <Stat label="Completadas" value={d.completed} to="/admin/reservas?status=completed" />
            <Stat label="Canceladas" value={d.cancelled} to="/admin/reservas?status=cancelled" />
            <Stat label="Hoy" value={d.today} />
            <Stat label="Próximas" value={d.upcoming} />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card title="Próximos servicios" actions={<Link to="/admin/reservas?sort=pickupAt" className="inline-flex items-center gap-1 text-[13px] font-bold text-navy">Ver todas <ArrowRight className="size-3.5" aria-hidden="true" /></Link>}>
              <BookingList items={d.nextBookings} empty="No hay servicios próximos." />
            </Card>
            <Card title="Últimas solicitudes">
              <BookingList items={d.recentBookings} empty="Todavía no hay reservas." />
            </Card>
          </div>
          <Card title="Solicitudes recibidas (30 días)" className="mt-6">
            <DailyChart data={d.last30Days} />
          </Card>
        </>
      )}
    </>
  );
}
