import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { Card, DemoNotice, ImageUpload, LocalizedField, PageTitle, SelectField, TextField, Toggle } from '../../components/admin/AdminUi.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { useToast } from '../../components/ui/Overlay.jsx';
import { ErrorState, Spinner } from '../../components/ui/States.jsx';
import { ICONS } from '../../components/ui/Icon.jsx';

const TABS = [
  ['company', 'Empresa'],
  ['contact', 'Contacto'],
  ['home', 'Portada'],
  ['places', 'Lugares'],
  ['booking', 'Reservas'],
  ['seo', 'SEO y legal'],
];

function BenefitsEditor({ label, value = [], onChange, withText = true }) {
  return (
    <div className="grid gap-4">
      <p className="text-[13px] font-semibold text-navy/75">{label}</p>
      {value.map((b, i) => (
        <div key={i} className="grid gap-3 rounded-xl border border-line p-4">
          <div className="flex items-end gap-2">
            <SelectField label="Icono" className="w-48" value={b.icon} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))}>
              {Object.keys(ICONS).map((k) => <option key={k} value={k}>{k}</option>)}
            </SelectField>
            <button type="button" aria-label="Quitar" onClick={() => onChange(value.filter((_, j) => j !== i))} className="ml-auto grid size-11 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
          </div>
          <LocalizedField label="Título" value={b.title} onChange={(title) => onChange(value.map((x, j) => (j === i ? { ...x, title } : x)))} />
          {withText && <LocalizedField label="Texto" multiline rows={2} value={b.text} onChange={(text) => onChange(value.map((x, j) => (j === i ? { ...x, text } : x)))} />}
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { icon: 'badge-check', title: { es: '' }, text: { es: '' } }])} className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full bg-mist px-4 text-[14px] font-bold text-navy"><Plus className="size-4" aria-hidden="true" /> Añadir</button>
    </div>
  );
}

const L5 = (o = {}) => Object.fromEntries(['es', 'ca', 'en', 'fr', 'de', 'ru', 'nl', 'zh'].map((l) => [l, o?.[l] || '']));

export function SettingsAdminPage() {
  const toast = useToast();
  const [s, setS] = useState(null);
  const [tab, setTab] = useState('company');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.settings.get().then(setS).catch((e) => setError(toApiError(e).message));
  }, []);
  if (error) return <ErrorState message={error} />;
  if (!s) return <Spinner />;

  const setIn = (section, key) => (e) => setS((x) => ({ ...x, [section]: { ...x[section], [key]: e?.target ? e.target.value : e } }));

  const save = async () => {
    setBusy(true);
    setErrors({});
    const body = {
      company: { brandName: s.company.brandName, tagline: s.company.tagline || '', yearsExperience: s.company.yearsExperience === '' || s.company.yearsExperience == null ? null : Number(s.company.yearsExperience), legalName: s.company.legalName, taxId: s.company.taxId, registryInfo: s.company.registryInfo, licenseInfo: s.company.licenseInfo, address: s.company.address, logo: s.company.logo || '' },
      contact: { ...s.contact, openingHours: L5(s.contact.openingHours) },
      social: s.social,
      googleReviews: {
        rating: s.googleReviews?.rating === '' || s.googleReviews?.rating == null ? null : Number(String(s.googleReviews.rating).replace(',', '.')),
        count: s.googleReviews?.count === '' || s.googleReviews?.count == null ? null : Number(s.googleReviews.count),
      },
      hero: { eyebrow: L5(s.hero.eyebrow), titleStart: L5(s.hero.titleStart), titleHighlight: L5(s.hero.titleHighlight), titleEnd: L5(s.hero.titleEnd), subtitle: L5(s.hero.subtitle), image: s.hero.image || '' },
      about: { text: L5(s.about.text), image: s.about.image || '' },
      heroHighlights: (s.heroHighlights || []).map((b) => ({ icon: b.icon, title: L5(b.title), text: L5(b.text) })),
      benefits: (s.benefits || []).map((b) => ({ icon: b.icon, title: L5(b.title), text: L5(b.text) })),
      places: (s.places || []).map((p) => ({ name: p.name, note: L5(p.note), description: L5(p.description), image: p.image || '', featured: Boolean(p.featured), pickupAllowed: Boolean(p.pickupAllowed), showOnMap: Boolean(p.showOnMap), isBase: Boolean(p.isBase), lat: p.lat === '' || p.lat == null ? null : Number(p.lat), lng: p.lng === '' || p.lng == null ? null : Number(p.lng) })),
      booking: { ...s.booking, minLeadMinutes: Number(s.booking.minLeadMinutes), maxAdvanceDays: Number(s.booking.maxAdvanceDays), maxPassengers: Number(s.booking.maxPassengers), maxChildSeats: Number(s.booking.maxChildSeats), paymentNote: L5(s.booking.paymentNote) },
      legal: { privacyPolicyVersion: s.legal.privacyPolicyVersion || '1', dpoContact: s.legal.dpoContact || '', legalReviewed: Boolean(s.legal.legalReviewed) },
      seo: { siteUrl: s.seo.siteUrl || '', defaultDescription: L5(s.seo.defaultDescription), areaServed: (s.seo.areaServed || []).filter(Boolean) },
    };
    try {
      setS(await adminApi.settings.update(body));
      toast.success('Ajustes guardados. Los cambios ya son visibles en la web.');
    } catch (e) {
      const err = toApiError(e);
      setErrors(err.fieldErrors);
      toast.error(err.message);
      const first = Object.keys(err.fieldErrors)[0]?.split('.')[0];
      const map = { company: 'company', contact: 'contact', social: 'contact', googleReviews: 'contact', hero: 'home', about: 'home', benefits: 'home', heroHighlights: 'home', places: 'places', booking: 'booking', seo: 'seo', legal: 'seo' };
      if (map[first]) setTab(map[first]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageTitle title="Ajustes del sitio" subtitle="Datos de la empresa y contenidos editables de la web." actions={<Button variant="navy" loading={busy} onClick={save} className="!min-h-11">Guardar cambios</Button>} />
      <DemoNotice show={s.isDemo}>Estos ajustes contienen datos de demostración. Introduce los datos reales del cliente (teléfono, WhatsApp, datos legales…) antes de publicar.</DemoNotice>

      <div role="tablist" aria-label="Secciones de ajustes" className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 rounded-full px-4 text-[14px] font-bold ${tab === k ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-line hover:ring-navy'}`}>{l}</button>
        ))}
      </div>

      {tab === 'company' && (
        <Card title="Datos de la empresa (aviso legal)">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Nombre comercial" value={s.company.brandName} onChange={setIn('company', 'brandName')} error={errors['company.brandName']} />
            <TextField label="Texto bajo el logo (ej. Empuriabrava)" value={s.company.tagline || ''} onChange={setIn('company', 'tagline')} error={errors['company.tagline']} maxLength={60} />
            <TextField label="Años de experiencia (se muestra en «Nosotros»)" inputMode="numeric" value={s.company.yearsExperience ?? ''} onChange={setIn('company', 'yearsExperience')} error={errors['company.yearsExperience']} />
            <TextField label="Razón social" value={s.company.legalName} onChange={setIn('company', 'legalName')} />
            <TextField label="NIF / CIF" value={s.company.taxId} onChange={setIn('company', 'taxId')} />
            <TextField label="Licencia / autorización de transporte" value={s.company.licenseInfo} onChange={setIn('company', 'licenseInfo')} />
            <TextField label="Domicilio" className="sm:col-span-2" value={s.company.address} onChange={setIn('company', 'address')} />
            <TextField label="Datos registrales" as="textarea" rows={2} className="sm:col-span-2" value={s.company.registryInfo} onChange={setIn('company', 'registryInfo')} />
          </div>
        </Card>
      )}

      {tab === 'contact' && (
        <div className="grid gap-6">
          <Card title="Contacto">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Teléfono (formato internacional)" placeholder="+34600000000" value={s.contact.phone} onChange={setIn('contact', 'phone')} error={errors['contact.phone']} hint="Se usa para los botones «Llamar»." />
              <TextField label="Teléfono tal como se muestra" placeholder="+34 600 00 00 00" value={s.contact.phoneDisplay} onChange={setIn('contact', 'phoneDisplay')} />
              <TextField label="WhatsApp (solo dígitos con prefijo)" placeholder="34600000000" value={s.contact.whatsapp} onChange={setIn('contact', 'whatsapp')} error={errors['contact.whatsapp']} />
              <TextField label="Email de la empresa" type="email" value={s.contact.email} onChange={setIn('contact', 'email')} error={errors['contact.email']} hint="También recibe los avisos de nuevas reservas si no se define ADMIN_NOTIFICATION_EMAIL." />
              <Toggle label="Mostrar el email en la web" hint="El cliente pidió contacto solo por teléfono y WhatsApp." checked={s.contact.showEmail} onChange={setIn('contact', 'showEmail')} />
              <Toggle label="Servicio 24 horas" checked={s.contact.available24h} onChange={setIn('contact', 'available24h')} />
              <div className="sm:col-span-2"><LocalizedField label="Horario (si no es 24 h)" value={s.contact.openingHours} onChange={setIn('contact', 'openingHours')} /></div>
            </div>
          </Card>
          <Card title="Redes sociales">
            <div className="grid gap-4 sm:grid-cols-2">
              {['instagram', 'facebook', 'google', 'tripadvisor'].map((k) => (
                <TextField key={k} label={k === 'google' ? 'Google (enlace a la ficha / reseñas)' : k[0].toUpperCase() + k.slice(1)} placeholder="https://…" value={s.social?.[k] || ''} onChange={(e) => setS((x) => ({ ...x, social: { ...x.social, [k]: e.target.value } }))} error={errors[`social.${k}`]} />
              ))}
            </div>
          </Card>
          <Card title="Valoración en Google (estrellas de la portada)">
            <p className="mb-4 text-[13.5px] text-muted">
              Copia aquí la nota y el número de reseñas <b>reales</b> de la ficha de Google del negocio y actualízalos de vez en cuando. Se muestran arriba en la portada
              (★ 4,8 · 120 opiniones) con enlace a Google. Si lo dejas vacío, se usan las opiniones aprobadas en esta web. No pongas cifras inventadas: es publicidad engañosa.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Nota media (1 a 5, ej. 4,8)" inputMode="decimal" value={s.googleReviews?.rating ?? ''} onChange={(e) => setS((x) => ({ ...x, googleReviews: { ...x.googleReviews, rating: e.target.value } }))} error={errors['googleReviews.rating']} />
              <TextField label="Número de reseñas" inputMode="numeric" value={s.googleReviews?.count ?? ''} onChange={(e) => setS((x) => ({ ...x, googleReviews: { ...x.googleReviews, count: e.target.value } }))} error={errors['googleReviews.count']} />
            </div>
          </Card>
        </div>
      )}

      {tab === 'home' && (
        <div className="grid gap-6">
          <Card title="Portada (hero)">
            <div className="grid gap-4">
              <LocalizedField label="Etiqueta superior" value={s.hero.eyebrow} onChange={setIn('hero', 'eyebrow')} />
              <LocalizedField label="Título — inicio" value={s.hero.titleStart} onChange={setIn('hero', 'titleStart')} />
              <LocalizedField label="Título — parte destacada (dorado)" value={s.hero.titleHighlight} onChange={setIn('hero', 'titleHighlight')} />
              <LocalizedField label="Título — final" value={s.hero.titleEnd} onChange={setIn('hero', 'titleEnd')} />
              <LocalizedField label="Subtítulo" multiline rows={2} value={s.hero.subtitle} onChange={setIn('hero', 'subtitle')} />
              <ImageUpload label="Imagen de portada" value={s.hero.image} onChange={setIn('hero', 'image')} />
            </div>
          </Card>
          <Card title="Puntos destacados bajo la portada"><BenefitsEditor label="Máximo 6" withText={false} value={s.heroHighlights} onChange={(heroHighlights) => setS((x) => ({ ...x, heroHighlights }))} /></Card>
          <Card title="Nosotros">
            <div className="grid gap-4">
              <LocalizedField label="Texto" multiline rows={4} value={s.about.text} onChange={setIn('about', 'text')} />
              <ImageUpload value={s.about.image} onChange={setIn('about', 'image')} />
            </div>
          </Card>
          <Card title="Por qué elegirnos"><BenefitsEditor label="Ventajas" value={s.benefits} onChange={(benefits) => setS((x) => ({ ...x, benefits }))} /></Card>
        </div>
      )}

      {tab === 'places' && (
        <Card title="Lugares y zonas de servicio">
          <p className="mb-4 text-[14px] text-muted">Aparecen como sugerencias en el formulario y en el mapa. Marca «Recogida» en los puntos donde se recogen pasajeros (solo esos se pueden elegir como origen). Marca «Destino popular» para mostrarlo con foto en la portada. Las coordenadas sirven para el mapa.</p>
          <div className="grid gap-3">
            {(s.places || []).map((p, i) => {
              const upd = (patch) => setS((x) => ({ ...x, places: x.places.map((y, j) => (j === i ? { ...y, ...patch } : y)) }));
              return (
                <div key={p.id || i} className="grid gap-3 rounded-xl border border-line p-4">
                  <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
                    <TextField label="Nombre" value={p.name} onChange={(e) => upd({ name: e.target.value })} error={errors[`places.${i}.name`]} />
                    <TextField label="Latitud" type="number" step="0.0001" value={p.lat ?? ''} onChange={(e) => upd({ lat: e.target.value })} />
                    <TextField label="Longitud" type="number" step="0.0001" value={p.lng ?? ''} onChange={(e) => upd({ lng: e.target.value })} />
                    <button type="button" aria-label={`Quitar ${p.name}`} onClick={() => setS((x) => ({ ...x, places: x.places.filter((_, j) => j !== i) }))} className="mt-6 grid size-11 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
                  </div>
                  <LocalizedField label="Etiqueta corta" value={p.note} onChange={(note) => upd({ note })} />
                  <div className="flex flex-wrap gap-6">
                    <Toggle label="Destino popular (con foto)" hint="Aparece en «Destinos populares» con su foto y un botón para reservar hasta allí." checked={p.featured} onChange={(featured) => upd({ featured })} />
                  </div>
                  {p.featured && (
                    <>
                      <LocalizedField label="Descripción (destino popular)" multiline rows={2} maxLength={300} value={p.description} onChange={(description) => upd({ description })} />
                      <ImageUpload label="Foto del destino" value={p.image} onChange={(image) => upd({ image })} />
                    </>
                  )}
                  <div className="flex flex-wrap gap-6">
                    <Toggle label="Recogida" checked={p.pickupAllowed} onChange={(pickupAllowed) => upd({ pickupAllowed })} />
                    <Toggle label="Mostrar en el mapa" checked={p.showOnMap} onChange={(showOnMap) => upd({ showOnMap })} />
                    <Toggle label="Base de operaciones" checked={p.isBase} onChange={(isBase) => setS((x) => ({ ...x, places: x.places.map((y, j) => ({ ...y, isBase: j === i ? isBase : isBase ? false : y.isBase })) }))} />
                  </div>
                </div>
              );
            })}
            <button type="button" onClick={() => setS((x) => ({ ...x, places: [...(x.places || []), { name: '', note: {}, pickupAllowed: false, showOnMap: false, isBase: false, lat: '', lng: '' }] }))} className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full bg-mist px-4 text-[14px] font-bold text-navy"><Plus className="size-4" aria-hidden="true" /> Añadir lugar</button>
          </div>
        </Card>
      )}

      {tab === 'booking' && (
        <Card title="Reglas de reserva">
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle label="Limitar la recogida a los lugares marcados como «Recogida»" checked={s.booking.restrictPickupToPlaces} onChange={setIn('booking', 'restrictPickupToPlaces')} />
            <div />
            <TextField label="Antelación mínima (minutos)" type="number" min={0} value={s.booking.minLeadMinutes} onChange={setIn('booking', 'minLeadMinutes')} />
            <TextField label="Reservas hasta (días vista)" type="number" min={1} value={s.booking.maxAdvanceDays} onChange={setIn('booking', 'maxAdvanceDays')} />
            <TextField label="Máximo de pasajeros por reserva" type="number" min={1} max={16} value={s.booking.maxPassengers} onChange={setIn('booking', 'maxPassengers')} />
            <TextField label="Máximo de sillas infantiles" type="number" min={0} max={4} value={s.booking.maxChildSeats} onChange={setIn('booking', 'maxChildSeats')} />
            <div className="sm:col-span-2"><LocalizedField label="Nota de pago (junto al formulario)" value={s.booking.paymentNote} onChange={setIn('booking', 'paymentNote')} /></div>
          </div>
        </Card>
      )}

      {tab === 'seo' && (
        <div className="grid gap-6">
          <Card title="SEO">
            <div className="grid gap-4">
              <TextField label="URL pública del sitio" placeholder="https://www.ejemplo.es" value={s.seo.siteUrl} onChange={setIn('seo', 'siteUrl')} error={errors['seo.siteUrl']} hint="Para URLs canónicas y datos estructurados." />
              <LocalizedField label="Descripción por defecto (meta description)" multiline rows={2} maxLength={300} value={s.seo.defaultDescription} onChange={setIn('seo', 'defaultDescription')} />
              <TextField label="Zonas de servicio confirmadas (separadas por comas)" value={(s.seo.areaServed || []).join(', ')} onChange={(e) => setS((x) => ({ ...x, seo: { ...x.seo, areaServed: e.target.value.split(',').map((v) => v.trim()) } }))} hint="Solo localidades confirmadas por el cliente." />
            </div>
          </Card>
          <Card title="Textos legales">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Versión de la política de privacidad" value={s.legal.privacyPolicyVersion} onChange={setIn('legal', 'privacyPolicyVersion')} hint="Se guarda con cada reserva. Cámbiala al modificar la política." />
              <TextField label="Contacto del DPD (si existe)" value={s.legal.dpoContact} onChange={setIn('legal', 'dpoContact')} />
              <Toggle label="Textos legales revisados por un profesional" hint="Oculta el aviso de «texto provisional» en las páginas legales." checked={s.legal.legalReviewed} onChange={setIn('legal', 'legalReviewed')} />
            </div>
          </Card>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <Button variant="navy" loading={busy} onClick={save} className="!min-h-11">Guardar cambios</Button>
      </div>
    </>
  );
}
