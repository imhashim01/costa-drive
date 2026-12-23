import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { Card, DemoNotice, PageTitle, SelectField, TextField, Toggle } from '../../components/admin/AdminUi.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ConfirmDialog, Modal, useToast } from '../../components/ui/Overlay.jsx';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/States.jsx';
import { formatMoney } from '../../utils/format.js';

const CATS = { any: 'Cualquier vehículo', standard: 'Estándar', large: 'Gran capacidad', premium: 'Premium', adapted: 'Adaptado' };
const money = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

function TariffsCard() {
  const toast = useToast();
  const [cfg, setCfg] = useState(null);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.pricingConfig.get().then(setCfg).catch((e) => setError(toApiError(e).message));
  }, []);
  if (error) return <ErrorState message={error} />;
  if (!cfg) return <Spinner />;

  const set = (k) => (e) => setCfg((c) => ({ ...c, [k]: e.target.value }));
  const save = async () => {
    setBusy(true);
    setErrors({});
    try {
      const body = {
        fareMode: cfg.fareMode || 'meter',
        estimatesEnabled: Boolean(cfg.estimatesEnabled),
        baseFare: money(cfg.baseFare),
        perKm: money(cfg.perKm),
        minimumFare: money(cfg.minimumFare),
        roadFactor: Number(cfg.roadFactor) || 1.3,
        categoryMultipliers: Object.fromEntries(Object.entries(cfg.categoryMultipliers || {}).map(([k, v]) => [k, Number(v) || 0])),
        extraPassengerFee: money(cfg.extraPassengerFee),
        extraPassengerFrom: Number(cfg.extraPassengerFrom) || 5,
        childSeatFee: money(cfg.childSeatFee),
        nightSurchargePercent: money(cfg.nightSurchargePercent),
        nightStart: cfg.nightStart,
        nightEnd: cfg.nightEnd,
        additionalFees: (cfg.additionalFees || []).filter((f) => f.label).map((f) => ({ label: f.label, amount: Number(f.amount) || 0, active: f.active !== false })),
        disclaimer: cfg.disclaimer || '',
      };
      setCfg(await adminApi.pricingConfig.update(body));
      toast.success('Tarifas guardadas');
    } catch (e) {
      const err = toApiError(e);
      setErrors(err.fieldErrors);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const ready = cfg.baseFare !== null && cfg.baseFare !== '' && cfg.perKm !== null && cfg.perKm !== '';
  return (
    <Card title="Cómo se cobra">
      <div role="radiogroup" aria-label="Modo de precio" className="grid gap-3 sm:grid-cols-2">
        {[
          ['meter', 'Según taxímetro', 'La web no muestra precios: indica que se paga según el taxímetro del vehículo (tarifa oficial).'],
          ['tariffs', 'Precios fijos / estimaciones', 'La web muestra precios de rutas fijas o estimaciones con las tarifas de abajo.'],
        ].map(([value, label, hint]) => (
          <label key={value} className={`cursor-pointer rounded-2xl border p-4 ${(cfg.fareMode || 'meter') === value ? 'border-navy bg-mist ring-2 ring-navy' : 'border-line'}`}>
            <input type="radio" name="fareMode" value={value} checked={(cfg.fareMode || 'meter') === value} onChange={() => setCfg((c) => ({ ...c, fareMode: value }))} className="sr-only" />
            <span className="block font-extrabold text-navy">{label}</span>
            <span className="mt-1 block text-[13px] text-muted">{hint}</span>
          </label>
        ))}
      </div>
      {(cfg.fareMode || 'meter') === 'meter' ? (
        <Button variant="navy" className="mt-5 !min-h-11" loading={busy} onClick={save}>Guardar</Button>
      ) : (
      <>
      <h3 className="mt-6 mb-2 text-[16px] font-extrabold text-navy">Tarifas para estimaciones</h3>
      <p className="mb-4 text-[14px] text-muted">
        Si activas las estimaciones, la web calculará un precio <strong>orientativo</strong> (distancia aproximada × tarifa) para trayectos entre lugares con coordenadas configuradas en Ajustes → Lugares. Deja los campos vacíos si el cliente aún no ha confirmado precios: la web mostrará «Solicita presupuesto para tu trayecto».
      </p>
      <Toggle label="Mostrar estimaciones de precio en la web" checked={cfg.estimatesEnabled} onChange={(estimatesEnabled) => setCfg((c) => ({ ...c, estimatesEnabled }))} hint={ready ? 'Requiere tarifa base y precio por km.' : 'Rellena tarifa base y precio por km para poder activarlas.'} />
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <TextField label="Tarifa base (€)" type="number" min={0} step="0.01" value={cfg.baseFare ?? ''} onChange={set('baseFare')} error={errors.baseFare} />
        <TextField label="Precio por km (€)" type="number" min={0} step="0.01" value={cfg.perKm ?? ''} onChange={set('perKm')} error={errors.perKm} />
        <TextField label="Tarifa mínima (€)" type="number" min={0} step="0.01" value={cfg.minimumFare ?? ''} onChange={set('minimumFare')} error={errors.minimumFare} />
        <TextField label="Factor de carretera" type="number" min={1} max={3} step="0.05" value={cfg.roadFactor ?? 1.3} onChange={set('roadFactor')} hint="Distancia en línea recta × factor ≈ distancia real." />
        <TextField label="Suplemento silla infantil (€/ud.)" type="number" min={0} step="0.01" value={cfg.childSeatFee ?? ''} onChange={set('childSeatFee')} />
        <TextField label="Suplemento nocturno (%)" type="number" min={0} max={100} value={cfg.nightSurchargePercent ?? ''} onChange={set('nightSurchargePercent')} />
        <TextField label="Noche desde" type="time" value={cfg.nightStart} onChange={set('nightStart')} />
        <TextField label="Noche hasta" type="time" value={cfg.nightEnd} onChange={set('nightEnd')} />
        <div />
        <TextField label="Suplemento por pasajero extra (€)" type="number" min={0} step="0.01" value={cfg.extraPassengerFee ?? ''} onChange={set('extraPassengerFee')} />
        <TextField label="…a partir del pasajero nº" type="number" min={1} max={16} value={cfg.extraPassengerFrom} onChange={set('extraPassengerFrom')} />
      </div>
      <p className="mt-6 mb-2 text-[13px] font-semibold text-navy/75">Multiplicador por categoría de vehículo</p>
      <div className="grid gap-4 sm:grid-cols-4">
        {['standard', 'large', 'premium', 'adapted'].map((k) => (
          <TextField key={k} label={CATS[k]} type="number" min={0} max={10} step="0.05" value={cfg.categoryMultipliers?.[k] ?? 1} onChange={(e) => setCfg((c) => ({ ...c, categoryMultipliers: { ...c.categoryMultipliers, [k]: e.target.value } }))} />
        ))}
      </div>
      <p className="mt-6 mb-2 text-[13px] font-semibold text-navy/75">Suplementos adicionales (se suman a cada trayecto)</p>
      <div className="grid gap-2">
        {(cfg.additionalFees || []).map((f, i) => (
          <div key={i} className="grid grid-cols-[1fr_120px_auto_auto] items-end gap-2">
            <TextField label={i === 0 ? 'Concepto' : undefined} value={f.label} onChange={(e) => setCfg((c) => ({ ...c, additionalFees: c.additionalFees.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) }))} />
            <TextField label={i === 0 ? 'Importe (€)' : undefined} type="number" min={0} step="0.01" value={f.amount} onChange={(e) => setCfg((c) => ({ ...c, additionalFees: c.additionalFees.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)) }))} />
            <label className="flex h-11 items-center gap-2 text-[13px]"><input type="checkbox" checked={f.active !== false} onChange={(e) => setCfg((c) => ({ ...c, additionalFees: c.additionalFees.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)) }))} className="size-4 accent-navy" /> Activo</label>
            <button type="button" aria-label="Quitar" onClick={() => setCfg((c) => ({ ...c, additionalFees: c.additionalFees.filter((_, j) => j !== i) }))} className="grid size-11 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
          </div>
        ))}
        <button type="button" onClick={() => setCfg((c) => ({ ...c, additionalFees: [...(c.additionalFees || []), { label: '', amount: 0, active: true }] }))} className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full bg-mist px-4 text-[14px] font-bold text-navy"><Plus className="size-4" aria-hidden="true" /> Añadir suplemento</button>
      </div>
      <TextField label="Nota legal sobre precios (opcional)" as="textarea" rows={2} maxLength={500} className="mt-5" value={cfg.disclaimer || ''} onChange={set('disclaimer')} />
      <Button variant="navy" className="mt-5 !min-h-11" loading={busy} onClick={save}>Guardar tarifas</Button>
      </>
      )}
    </Card>
  );
}

function RoutesCard() {
  const toast = useToast();
  const [state, setState] = useState({ loading: true, items: [], error: '' });
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(() => {
    adminApi.routes
      .list()
      .then((items) => setState({ loading: false, items, error: '' }))
      .catch((e) => setState({ loading: false, items: [], error: toApiError(e).message }));
  }, []);
  useEffect(load, [load]);

  const save = async () => {
    setBusy(true);
    setErrors({});
    const body = {
      origin: editing.origin,
      destination: editing.destination,
      vehicleCategory: editing.vehicleCategory,
      fixedFare: money(editing.fixedFare),
      fareNight: money(editing.fareNight),
      bidirectional: Boolean(editing.bidirectional),
      featured: Boolean(editing.featured),
      active: Boolean(editing.active),
      sortOrder: Number(editing.sortOrder) || 0,
    };
    try {
      if (editing.id) await adminApi.routes.update(editing.id, body);
      else await adminApi.routes.create(body);
      toast.success('Ruta guardada');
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

  return (
    <Card title="Tarifas por destino (tabla de la web)" actions={<Button variant="navy" className="!min-h-10 !px-4 !text-[14px]" onClick={() => { setErrors({}); setEditing({ origin: '', destination: '', vehicleCategory: 'any', fixedFare: '', fareNight: '', bidirectional: true, featured: false, active: true, sortOrder: 0 }); }}><Plus className="size-4" aria-hidden="true" /> Añadir ruta</Button>}>
      <DemoNotice show={state.items.some((r) => r.isDemo)}>Rutas de demostración sin precio. Introduce los precios reales confirmados por el cliente o elimínalas.</DemoNotice>
      <p className="mb-4 text-[14px] text-muted">Las rutas tienen prioridad sobre las estimaciones. Sin precio = «precio a consultar». Las rutas «destacadas» aparecen en la sección Tarifas de la web. El origen/destino debe escribirse igual que en los lugares para que coincida con lo que eligen los clientes.</p>
      {state.loading ? (
        <Spinner />
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : state.items.length === 0 ? (
        <EmptyState message="No hay rutas configuradas." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line text-[12px] text-muted uppercase">
              <tr>
                <th className="py-2 pr-3">Ruta</th>
                <th className="py-2 pr-3">Vehículo</th>
                <th className="py-2 pr-3">Precio</th>
                <th className="py-2 pr-3">Estado</th>
                <th className="py-2"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {state.items.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-3 font-semibold text-navy">{r.origin} {r.bidirectional ? '⇄' : '→'} {r.destination}{r.isDemo && <span className="ml-2 rounded-full bg-gold-100 px-2 py-0.5 text-[11px]">DEMO</span>}</td>
                  <td className="py-3 pr-3">{CATS[r.vehicleCategory]}</td>
                  <td className="py-3 pr-3">{r.fixedFare != null ? formatMoney(r.fixedFare) : <span className="text-muted">A consultar</span>}{r.fareNight != null && <span className="block text-[12.5px] text-muted">Noche/finde: {formatMoney(r.fareNight)}</span>}</td>
                  <td className="py-3 pr-3 text-[12.5px]">{r.active ? 'Activa' : 'Inactiva'}{r.featured && ' · Destacada'}</td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <button type="button" aria-label="Editar ruta" onClick={() => { setErrors({}); setEditing({ ...r, fixedFare: r.fixedFare ?? '', fareNight: r.fareNight ?? '' }); }} className="inline-grid size-9 place-items-center rounded-full hover:bg-mist"><Pencil className="size-4" aria-hidden="true" /></button>
                    <button type="button" aria-label="Eliminar ruta" onClick={() => setToDelete(r)} className="inline-grid size-9 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Editar ruta' : 'Nueva ruta'} footer={<><Button variant="subtle" onClick={() => setEditing(null)} className="!min-h-11">Cancelar</Button><Button variant="navy" loading={busy} onClick={save} className="!min-h-11">Guardar</Button></>}>
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Origen" value={editing.origin} onChange={(e) => setEditing({ ...editing, origin: e.target.value })} error={errors.origin} />
            <TextField label="Destino" value={editing.destination} onChange={(e) => setEditing({ ...editing, destination: e.target.value })} error={errors.destination} />
            <SelectField label="Vehículo" value={editing.vehicleCategory} onChange={(e) => setEditing({ ...editing, vehicleCategory: e.target.value })}>
              {Object.entries(CATS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </SelectField>
            <TextField label="Precio lunes a viernes 08:00–20:00 (€)" type="number" min={0} step="0.01" value={editing.fixedFare} onChange={(e) => setEditing({ ...editing, fixedFare: e.target.value })} error={errors.fixedFare} hint="Vacío = precio a consultar." />
            <TextField label="Precio noches 20:00–08:00, fines de semana y festivos (€)" type="number" min={0} step="0.01" value={editing.fareNight} onChange={(e) => setEditing({ ...editing, fareNight: e.target.value })} error={errors.fareNight} hint="Opcional." />
            <Toggle label="Válida en ambos sentidos" checked={editing.bidirectional} onChange={(bidirectional) => setEditing({ ...editing, bidirectional })} />
            <Toggle label="Destacada en la web" checked={editing.featured} onChange={(featured) => setEditing({ ...editing, featured })} />
            <Toggle label="Activa" checked={editing.active} onChange={(active) => setEditing({ ...editing, active })} />
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar ruta"
        message={toDelete ? `¿Eliminar la ruta ${toDelete.origin} → ${toDelete.destination}? Las reservas existentes conservan su precio.` : ''}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          try {
            await adminApi.routes.remove(toDelete.id);
            setToDelete(null);
            load();
            toast.success('Ruta eliminada');
          } catch (e) {
            toast.error(toApiError(e).message);
          }
        }}
      />
    </Card>
  );
}

export function PricingAdminPage() {
  return (
    <>
      <PageTitle title="Tarifas" subtitle="El precio se calcula siempre en el servidor y se guarda con cada reserva: cambiar tarifas no altera reservas ya recibidas." />
      <div className="grid gap-6">
        <RoutesCard />
        <TariffsCard />
      </div>
    </>
  );
}
