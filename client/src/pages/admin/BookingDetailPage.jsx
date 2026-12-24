import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Pencil, Phone, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, PageTitle, SelectField, STATUS, StatusBadge, TextField } from '../../components/admin/AdminUi.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ConfirmDialog, Modal, useToast } from '../../components/ui/Overlay.jsx';
import { ErrorState, Spinner } from '../../components/ui/States.jsx';
import { WhatsAppIcon } from '../../components/ui/Icon.jsx';
import { COUNTRY_CODES } from '../../config/site.js';
import { formatDate, formatDateTime, formatMoney } from '../../utils/format.js';

const NOTIF = { sent: 'Enviado', failed: 'Error al enviar', not_configured: 'Email no configurado', disabled: 'Desactivado', no_recipient: 'Sin destinatario', no_email: 'El cliente no dio email' };

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-3 border-b border-line py-2.5 text-[14.5px] last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold break-words text-navy">{children || '—'}</dd>
    </div>
  );
}

function EditBookingModal({ booking, open, onClose, onSaved }) {
  const toast = useToast();
  const [vehicles, setVehicles] = useState([]);
  const [v, setV] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    adminApi.vehicles.list().then(setVehicles).catch(() => setVehicles([]));
    setErrors({});
    setV({
      name: booking.customer.name,
      email: booking.customer.email,
      phoneCountryCode: booking.customer.phoneCountryCode,
      phone: booking.customer.phone,
      pickup: booking.pickup,
      destination: booking.destination,
      date: booking.date,
      time: booking.time,
      passengers: booking.passengers,
      vehicleId: booking.vehicle || '',
      tripType: booking.tripType,
      returnDate: booking.returnTrip?.date || '',
      returnTime: booking.returnTrip?.time || '',
      flightNumber: booking.flightNumber,
      childSeats: booking.childSeats,
      luggage: booking.luggage,
      specialRequests: booking.specialRequests,
    });
  }, [open, booking]);

  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    setBusy(true);
    setErrors({});
    try {
      const body = { ...v, passengers: Number(v.passengers), childSeats: Number(v.childSeats), vehicleId: v.vehicleId || null };
      if (body.tripType !== 'return') {
        delete body.returnDate;
        delete body.returnTime;
      }
      const updated = await adminApi.bookings.update(booking.id, body);
      toast.success('Reserva actualizada');
      onSaved(updated);
    } catch (e) {
      const err = toApiError(e);
      setErrors(err.fieldErrors);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Editar ${booking.reference}`} size="lg" footer={<><Button variant="subtle" onClick={onClose} className="!min-h-11">Cancelar</Button><Button variant="navy" loading={busy} onClick={save} className="!min-h-11">Guardar cambios</Button></>}>
      <p className="mb-4 rounded-xl bg-mist p-3 text-[13px] text-muted">El precio estimado original se conserva. Para fijar el precio final usa «Precio confirmado» en la ficha.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Nombre" value={v.name || ''} onChange={set('name')} error={errors.name} />
        <TextField label="Email" type="email" value={v.email || ''} onChange={set('email')} error={errors.email} />
        <SelectField label="Prefijo" value={v.phoneCountryCode || '+34'} onChange={set('phoneCountryCode')}>
          {COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
        </SelectField>
        <TextField label="Teléfono" value={v.phone || ''} onChange={set('phone')} error={errors.phone} />
        <TextField label="Origen" value={v.pickup || ''} onChange={set('pickup')} error={errors.pickup} />
        <TextField label="Destino" value={v.destination || ''} onChange={set('destination')} error={errors.destination} />
        <TextField label="Fecha" type="date" value={v.date || ''} onChange={set('date')} error={errors.date} />
        <TextField label="Hora" type="time" value={v.time || ''} onChange={set('time')} error={errors.time} />
        <TextField label="Pasajeros" type="number" min={1} max={16} value={v.passengers || 1} onChange={set('passengers')} error={errors.passengers} />
        <SelectField label="Vehículo" value={v.vehicleId || ''} onChange={set('vehicleId')} error={errors.vehicleId}>
          <option value="">Sin preferencia</option>
          {vehicles.map((x) => <option key={x.id} value={x.id}>{x.name.es} ({x.passengerCapacity} pax){x.active ? '' : ' — inactivo'}</option>)}
        </SelectField>
        <SelectField label="Tipo" value={v.tripType || 'one_way'} onChange={set('tripType')}>
          <option value="one_way">Solo ida</option>
          <option value="return">Ida y vuelta</option>
        </SelectField>
        <TextField label="Nº de vuelo" value={v.flightNumber || ''} onChange={set('flightNumber')} error={errors.flightNumber} />
        {v.tripType === 'return' && (
          <>
            <TextField label="Fecha vuelta" type="date" value={v.returnDate || ''} onChange={set('returnDate')} error={errors.returnDate} />
            <TextField label="Hora vuelta" type="time" value={v.returnTime || ''} onChange={set('returnTime')} error={errors.returnTime} />
          </>
        )}
        <TextField label="Sillas infantiles" type="number" min={0} max={4} value={v.childSeats ?? 0} onChange={set('childSeats')} error={errors.childSeats} />
        <TextField label="Equipaje" value={v.luggage || ''} onChange={set('luggage')} />
        <TextField label="Peticiones especiales" as="textarea" rows={3} className="sm:col-span-2" value={v.specialRequests || ''} onChange={set('specialRequests')} />
      </div>
    </Modal>
  );
}

export function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();
  const [state, setState] = useState({ loading: true, booking: null, error: '' });
  const [status, setStatus] = useState({ value: '', note: '' });
  const [fare, setFare] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const apply = (b) => {
    setState({ loading: false, booking: b, error: '' });
    setStatus({ value: b.status, note: '' });
    setFare(b.confirmedFare ?? '');
    setNotes(b.adminNotes || '');
  };
  const load = useCallback(() => {
    adminApi.bookings
      .get(id)
      .then(apply)
      .catch((e) => setState({ loading: false, booking: null, error: toApiError(e).message }));
  }, [id]);
  useEffect(load, [load]);

  const patch = async (key, body, msg) => {
    setBusy(key);
    try {
      const b = await adminApi.bookings.update(id, body);
      apply({ ...b, statusHistory: b.statusHistory });
      load(); // refresh populated history
      toast.success(msg);
    } catch (e) {
      toast.error(toApiError(e).message);
    } finally {
      setBusy('');
    }
  };

  if (state.loading) return <Spinner />;
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;
  const b = state.booking;
  const phoneDigits = b.customer.phone ? `${b.customer.phoneCountryCode}${b.customer.phone}`.replace(/\D/g, '') : '';

  return (
    <>
      <Link to="/admin/reservas" className="mb-3 inline-flex min-h-10 items-center gap-2 text-[14px] font-bold text-navy"><ArrowLeft className="size-4" aria-hidden="true" /> Reservas</Link>
      <PageTitle
        title={<span className="flex flex-wrap items-center gap-3"><span className="font-mono">{b.reference}</span> <StatusBadge status={b.status} /></span>}
        subtitle={`Solicitada el ${formatDateTime(b.createdAt)} · actualizada el ${formatDateTime(b.updatedAt)}`}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditing(true)} className="!min-h-11"><Pencil className="size-4" aria-hidden="true" /> Editar</Button>
            {can('owner', 'admin') && <Button variant="danger" onClick={() => setConfirmDelete(true)} className="!min-h-11"><Trash2 className="size-4" aria-hidden="true" /> Eliminar</Button>}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-6">
          <Card title="Cliente">
            <dl>
              <Row label="Nombre">{b.customer.name}</Row>
              <Row label="Email">{b.customer.email && <a href={`mailto:${b.customer.email}`} className="hover:underline">{b.customer.email}</a>}</Row>
              <Row label="Teléfono">{phoneDigits ? <a href={`tel:+${phoneDigits}`} className="hover:underline">{b.customer.phoneCountryCode} {b.customer.phone}</a> : 'No indicado (búscalo en el chat de WhatsApp)'}</Row>
              <Row label="Canal">{b.source === 'whatsapp' ? 'Formulario web + WhatsApp' : 'Formulario web'}</Row>
              <Row label="Idioma">{b.locale?.toUpperCase()}</Row>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {phoneDigits && <Button href={`tel:+${phoneDigits}`} variant="navy" className="!min-h-10 !px-4 !text-[14px]"><Phone className="size-4" aria-hidden="true" /> Llamar</Button>}
              {phoneDigits && <Button href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hola ${b.customer.name.split(' ')[0]}, le escribimos sobre su reserva ${b.reference}.`)}`} target="_blank" rel="noreferrer" variant="subtle" className="!min-h-10 !px-4 !text-[14px]"><WhatsAppIcon /> WhatsApp</Button>}
              {b.customer.email && <Button href={`mailto:${b.customer.email}?subject=${encodeURIComponent(`Reserva ${b.reference}`)}`} variant="subtle" className="!min-h-10 !px-4 !text-[14px]"><Mail className="size-4" aria-hidden="true" /> Email</Button>}
            </div>
          </Card>

          <Card title="Trayecto">
            <dl>
              <Row label="Origen">{b.pickup}</Row>
              <Row label="Destino">{b.destination}</Row>
              <Row label="Fecha y hora">{formatDate(b.date, 'es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {b.time}</Row>
              <Row label="Tipo">{b.tripType === 'return' ? 'Ida y vuelta' : 'Solo ida'}</Row>
              {b.tripType === 'return' && <Row label="Vuelta">{formatDate(b.returnTrip.date, 'es')} · {b.returnTrip.time}</Row>}
              <Row label="Pasajeros">{b.passengers}</Row>
              <Row label="Forma de pago">
                {b.fareAgreement === 'fixed' ? (
                  <span className="font-bold text-gold-600">Precio cerrado · acordar el precio con el cliente antes del viaje</span>
                ) : (
                  'Según taxímetro'
                )}
              </Row>
              <Row label="Vehículo">{b.vehicleName || 'Sin preferencia'}</Row>
              <Row label="Servicio">{b.serviceName}</Row>
              <Row label="Nº de vuelo">{b.flightNumber}</Row>
              <Row label="Sillas infantiles">{String(b.childSeats ?? 0)}</Row>
              <Row label="Equipaje">{b.luggage}</Row>
              <Row label="Peticiones"><span className="whitespace-pre-line">{b.specialRequests}</span></Row>
            </dl>
          </Card>

          <Card title="Historial">
            <ol className="grid gap-3">
              {b.statusHistory.map((h, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 text-[14px]">
                  <StatusBadge status={h.status} />
                  <span className="text-muted">{formatDateTime(h.at)}</span>
                  {h.by?.name && <span className="text-muted">· {h.by.name}</span>}
                  {h.note && <span className="w-full text-navy">“{h.note}”</span>}
                </li>
              ))}
            </ol>
            <dl className="mt-4 grid gap-1 text-[13px] text-muted">
              {b.confirmedAt && <div>Confirmada: {formatDateTime(b.confirmedAt)}</div>}
              {b.rejectedAt && <div>Rechazada: {formatDateTime(b.rejectedAt)}</div>}
              {b.cancelledAt && <div>Cancelada: {formatDateTime(b.cancelledAt)}</div>}
              {b.completedAt && <div>Completada: {formatDateTime(b.completedAt)}</div>}
              <div>Privacidad aceptada: {formatDateTime(b.privacyAcceptedAt)} {b.privacyPolicyVersion && `(v. ${b.privacyPolicyVersion})`}</div>
            </dl>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card title="Estado">
            <SelectField label="Nuevo estado" value={status.value} onChange={(e) => setStatus({ ...status, value: e.target.value })}>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectField>
            <TextField label="Nota (opcional)" as="textarea" rows={2} maxLength={500} className="mt-3" value={status.note} onChange={(e) => setStatus({ ...status, note: e.target.value })} />
            <Button
              variant="navy"
              className="mt-4 w-full !min-h-11"
              loading={busy === 'status'}
              disabled={status.value === b.status}
              onClick={() => patch('status', { status: status.value, statusNote: status.note }, `Estado: ${STATUS[status.value].label}`)}
            >
              Actualizar estado
            </Button>
            <p className="mt-2 text-[12px] text-muted">Cambiar el estado no envía ningún aviso automático al cliente: comunícaselo por teléfono, WhatsApp o email.</p>
          </Card>

          <Card title="Precio">
            <dl>
              <Row label="Cálculo inicial">
                {b.pricing.type === 'meter' ? 'Según taxímetro' : b.pricing.type === 'quote' || b.pricing.amount == null ? 'A presupuestar' : `${b.pricing.type === 'estimate' ? 'Estimación ≈ ' : 'Precio de ruta '}${formatMoney(b.pricing.amount, b.pricing.currency)}`}
              </Row>
              {b.pricing.distanceKm && <Row label="Distancia aprox.">{Math.round(b.pricing.distanceKm)} km</Row>}
            </dl>
            {b.pricing.breakdown?.length > 0 && (
              <ul className="mt-2 grid gap-1 text-[13px] text-muted">
                {b.pricing.breakdown.map((x, i) => <li key={i} className="flex justify-between"><span>{x.label}</span><span>{formatMoney(x.amount)}</span></li>)}
              </ul>
            )}
            <div className="mt-4 flex items-end gap-2">
              <TextField label="Importe cobrado (€, opcional)" type="number" min={0} step="0.01" className="flex-1" value={fare} onChange={(e) => setFare(e.target.value)} />
              <Button variant="navy" className="!min-h-11" loading={busy === 'fare'} onClick={() => patch('fare', { confirmedFare: fare === '' ? null : Number(fare) }, 'Precio guardado')}>Guardar</Button>
            </div>
          </Card>

          <Card title="Notas internas">
            <TextField as="textarea" rows={4} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} hint="Solo visibles para el equipo." />
            <Button variant="subtle" className="mt-3 !min-h-11" loading={busy === 'notes'} onClick={() => patch('notes', { adminNotes: notes }, 'Notas guardadas')}>Guardar notas</Button>
          </Card>

          <Card title="Notificaciones por email">
            <dl>
              <Row label="Aviso a la empresa">{NOTIF[b.notifications?.admin] || b.notifications?.admin}</Row>
              <Row label="Email al cliente">{NOTIF[b.notifications?.customer] || b.notifications?.customer}</Row>
              {b.notifications?.lastError && <Row label="Último error">{b.notifications.lastError}</Row>}
            </dl>
          </Card>
        </div>
      </div>

      <EditBookingModal booking={b} open={editing} onClose={() => setEditing(false)} onSaved={(u) => { setEditing(false); apply(u); load(); }} />
      <ConfirmDialog
        open={confirmDelete}
        title="Eliminar reserva"
        message={`¿Eliminar definitivamente la reserva ${b.reference}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        danger
        loading={busy === 'delete'}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setBusy('delete');
          try {
            await adminApi.bookings.remove(b.id);
            toast.success('Reserva eliminada');
            navigate('/admin/reservas', { replace: true });
          } catch (e) {
            toast.error(toApiError(e).message);
            setBusy('');
          }
        }}
      />
    </>
  );
}
