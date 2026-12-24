import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let transporter = null;

function getTransporter() {
  if (!env.emailConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.EMAIL_HOST,
      port: env.EMAIL_PORT,
      secure: env.EMAIL_SECURE,
      auth: env.EMAIL_USER ? { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });
  }
  return transporter;
}

/** Test hook: lets the test-suite inject a fake transport. */
export function __setTransporterForTests(t) {
  transporter = t;
}

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const T = {
  es: {
    fixedAgree: 'Precio cerrado: lo acordamos contigo antes del viaje',
    meter: 'Según taxímetro (tarifa oficial)',
    subject: (r) => `Hemos recibido tu solicitud de reserva ${r}`,
    hello: (n) => `Hola ${n},`,
    intro: 'Hemos recibido tu solicitud de reserva. Todavía no está confirmada: te contactaremos lo antes posible para confirmarla.',
    status: 'Estado', pending: 'Pendiente de confirmación',
    ref: 'Referencia', route: 'Trayecto', date: 'Fecha y hora', pax: 'Pasajeros', ret: 'Vuelta', price: 'Precio',
    quote: 'A presupuestar', estimate: 'Estimación (no confirmada)', fixed: 'Precio de ruta (pendiente de confirmación)',
    contact: 'Si necesitas cambiar algo, contáctanos indicando tu referencia.',
  },
  en: {
    fixedAgree: 'Fixed price: agreed with you before the trip',
    meter: 'By taximeter (official fare)',
    subject: (r) => `We have received your booking request ${r}`,
    hello: (n) => `Hello ${n},`,
    intro: 'We have received your booking request. It is not confirmed yet: we will contact you as soon as possible to confirm it.',
    status: 'Status', pending: 'Awaiting confirmation',
    ref: 'Reference', route: 'Journey', date: 'Date and time', pax: 'Passengers', ret: 'Return', price: 'Price',
    quote: 'Quote on request', estimate: 'Estimate (not confirmed)', fixed: 'Route price (pending confirmation)',
    contact: 'If you need to change anything, contact us quoting your reference.',
  },
  ca: {
    fixedAgree: 'Preu tancat: l’acordem amb tu abans del viatge',
    meter: 'Segons taxímetre (tarifa oficial)',
    subject: (r) => `Hem rebut la teva sol·licitud de reserva ${r}`,
    hello: (n) => `Hola ${n},`,
    intro: 'Hem rebut la teva sol·licitud de reserva. Encara no està confirmada: et contactarem tan aviat com sigui possible per confirmar-la.',
    status: 'Estat', pending: 'Pendent de confirmació',
    ref: 'Referència', route: 'Trajecte', date: 'Data i hora', pax: 'Passatgers', ret: 'Tornada', price: 'Preu',
    quote: 'A pressupostar', estimate: 'Estimació (no confirmada)', fixed: 'Preu de ruta (pendent de confirmació)',
    contact: 'Si has de canviar alguna cosa, contacta’ns indicant la referència.',
  },
  fr: {
    fixedAgree: 'Prix fixe : convenu avec vous avant le trajet',
    meter: 'Au taximètre (tarif officiel)',
    subject: (r) => `Nous avons bien reçu votre demande de réservation ${r}`,
    hello: (n) => `Bonjour ${n},`,
    intro: 'Nous avons bien reçu votre demande de réservation. Elle n’est pas encore confirmée : nous vous contacterons dès que possible pour la confirmer.',
    status: 'Statut', pending: 'En attente de confirmation',
    ref: 'Référence', route: 'Trajet', date: 'Date et heure', pax: 'Passagers', ret: 'Retour', price: 'Prix',
    quote: 'Sur devis', estimate: 'Estimation (non confirmée)', fixed: 'Prix de la ligne (en attente de confirmation)',
    contact: 'Pour toute modification, contactez-nous en indiquant votre référence.',
  },
  nl: {
    fixedAgree: 'Vaste prijs: met je afgesproken vóór de rit',
    meter: 'Volgens taximeter (officieel tarief)',
    subject: (r) => `We hebben je boekingsaanvraag ${r} ontvangen`,
    hello: (n) => `Hallo ${n},`,
    intro: 'We hebben je boekingsaanvraag ontvangen. Deze is nog niet bevestigd: we nemen zo snel mogelijk contact met je op om te bevestigen.',
    status: 'Status', pending: 'Wacht op bevestiging',
    ref: 'Referentie', route: 'Rit', date: 'Datum en tijd', pax: 'Passagiers', ret: 'Terugrit', price: 'Prijs',
    quote: 'Op aanvraag', estimate: 'Schatting (niet bevestigd)', fixed: 'Routeprijs (nog te bevestigen)',
    contact: 'Wil je iets wijzigen? Neem contact met ons op en vermeld je referentie.',
  },
  de: {
    fixedAgree: 'Festpreis: wird vor der Fahrt mit Ihnen vereinbart',
    meter: 'Nach Taxameter (offizieller Tarif)',
    subject: (r) => `Wir haben Ihre Buchungsanfrage ${r} erhalten`,
    hello: (n) => `Hallo ${n},`,
    intro: 'Wir haben Ihre Buchungsanfrage erhalten. Sie ist noch nicht bestätigt: Wir melden uns so schnell wie möglich, um sie zu bestätigen.',
    status: 'Status', pending: 'Wartet auf Bestätigung',
    ref: 'Referenz', route: 'Fahrt', date: 'Datum und Uhrzeit', pax: 'Fahrgäste', ret: 'Rückfahrt', price: 'Preis',
    quote: 'Auf Anfrage', estimate: 'Schätzung (nicht bestätigt)', fixed: 'Streckenpreis (noch zu bestätigen)',
    contact: 'Für Änderungen kontaktieren Sie uns bitte unter Angabe Ihrer Referenz.',
  },
  ru: {
    fixedAgree: 'Фиксированная цена: согласуем с вами до поездки',
    meter: 'По таксометру (официальный тариф)',
    subject: (r) => `Мы получили вашу заявку на бронирование ${r}`,
    hello: (n) => `Здравствуйте, ${n}!`,
    intro: 'Мы получили вашу заявку на бронирование. Она ещё не подтверждена: мы свяжемся с вами как можно скорее, чтобы её подтвердить.',
    status: 'Статус', pending: 'Ожидает подтверждения',
    ref: 'Номер брони', route: 'Маршрут', date: 'Дата и время', pax: 'Пассажиры', ret: 'Обратно', price: 'Цена',
    quote: 'По запросу', estimate: 'Оценка (не подтверждена)', fixed: 'Цена маршрута (требует подтверждения)',
    contact: 'Если нужно что-то изменить, свяжитесь с нами и укажите номер брони.',
  },
  zh: {
    fixedAgree: '固定价格：出发前与您商定',
    meter: '按计价器收费（官方车费）',
    subject: (r) => `我们已收到您的预订请求 ${r}`,
    hello: (n) => `${n}，您好：`,
    intro: '我们已收到您的预订请求。预订尚未确认：我们会尽快与您联系并确认。',
    status: '状态', pending: '等待确认',
    ref: '预订编号', route: '路线', date: '日期和时间', pax: '乘客', ret: '返程', price: '价格',
    quote: '需报价', estimate: '估价（未确认）', fixed: '路线价格（待确认）',
    contact: '如需更改，请联系我们并提供预订编号。',
  },
};

const money = (n, c = 'EUR') => new Intl.NumberFormat('es-ES', { style: 'currency', currency: c }).format(n);

function priceText(b, t) {
  if (b.fareAgreement === 'fixed') return t.fixedAgree;
  const p = b.pricing;
  if (p?.type === 'meter') return t.meter;
  if (!p || p.type === 'quote' || p.amount == null) return t.quote;
  return `${money(p.amount, p.currency)} — ${p.type === 'estimate' ? t.estimate : t.fixed}`;
}

function rows(b, t) {
  const r = [
    [t.ref, b.reference],
    [t.status, t.pending],
    [t.route, `${b.pickup} → ${b.destination}`],
    [t.date, `${b.date} ${b.time}`],
    [t.pax, String(b.passengers)],
  ];
  if (b.tripType === 'return' && b.returnTrip?.date) r.push([t.ret, `${b.returnTrip.date} ${b.returnTrip.time}`]);
  r.push([t.price, priceText(b, t)]);
  return r;
}

const table = (r) =>
  `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${r
    .map(([k, v]) => `<tr><td style="color:#5b6878">${esc(k)}</td><td style="color:#101d2b;font-weight:bold">${esc(v)}</td></tr>`)
    .join('')}</table>`;

function customerMessage(b, settings) {
  const t = T[b.locale] || T.es;
  const brand = settings?.company?.brandName || 'Taxi Selva';
  const contactLine = [settings?.contact?.phoneDisplay || settings?.contact?.phone, settings?.contact?.showEmail ? settings?.contact?.email : '']
    .filter(Boolean)
    .join(' · ');
  const r = rows(b, t);
  return {
    subject: `${brand} · ${t.subject(b.reference)}`,
    text: [t.hello(b.customer.name), '', t.intro, '', ...r.map(([k, v]) => `${k}: ${v}`), '', t.contact, contactLine].join('\n'),
    html: `<div style="font-family:Arial,sans-serif;color:#101d2b"><p>${esc(t.hello(b.customer.name))}</p><p>${esc(t.intro)}</p>${table(r)}<p>${esc(t.contact)}<br>${esc(contactLine)}</p><p style="color:#5b6878">${esc(brand)}</p></div>`,
  };
}

function adminMessage(b) {
  const t = T.es;
  const r = [
    ...rows(b, t).filter(([k]) => k !== t.status),
    ['Cliente', b.customer.name],
    ['Teléfono', b.customer.phone ? `${b.customer.phoneCountryCode} ${b.customer.phone}` : 'Por WhatsApp'],
    ['Email', b.customer.email || '—'],
    ['Canal', b.source === 'whatsapp' ? 'WhatsApp' : 'Web'],
    ['Forma de pago', b.fareAgreement === 'fixed' ? 'PRECIO CERRADO: acordar el precio con el cliente antes del viaje' : 'Según taxímetro'],
    ['Vehículo', b.vehicleName || 'Sin preferencia'],
    ['Servicio', b.serviceName || '—'],
    ['Vuelo', b.flightNumber || '—'],
    ['Sillas infantiles', String(b.childSeats || 0)],
    ['Equipaje', b.luggage || '—'],
    ['Peticiones', b.specialRequests || '—'],
  ];
  return {
    subject: `Nueva solicitud de reserva ${b.reference} · ${b.date} ${b.time}`,
    text: r.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: `<div style="font-family:Arial,sans-serif"><h2 style="color:#101d2b">Nueva solicitud de reserva (pendiente)</h2>${table(r)}</div>`,
  };
}

async function send(to, msg) {
  const t = getTransporter();
  if (!t) return 'not_configured';
  await t.sendMail({ from: env.EMAIL_FROM, to, ...msg });
  return 'sent';
}

/**
 * Sends the admin + customer notifications and returns the real outcome for each.
 * Failures never break the booking (it is already saved) and are never reported as "sent".
 */
export async function sendBookingNotifications(booking, settings) {
  const result = { admin: 'not_configured', customer: 'not_configured', lastError: '' };
  if (!env.emailConfigured) return result;

  const adminTo = env.ADMIN_NOTIFICATION_EMAIL || settings?.contact?.email;
  const tasks = [
    adminTo ? send(adminTo, adminMessage(booking)).then((s) => (result.admin = s)) : Promise.resolve((result.admin = 'no_recipient')),
    !booking.customer.email
      ? Promise.resolve((result.customer = 'no_email'))
      : env.SEND_CUSTOMER_EMAILS
      ? send(booking.customer.email, customerMessage(booking, settings)).then((s) => (result.customer = s))
      : Promise.resolve((result.customer = 'disabled')),
  ];
  const outcomes = await Promise.allSettled(tasks);
  outcomes.forEach((o, i) => {
    if (o.status === 'rejected') {
      if (i === 0) result.admin = 'failed';
      else result.customer = 'failed';
      result.lastError = String(o.reason?.message || o.reason).slice(0, 300);
      logger.warn('Email notification failed', { reference: booking.reference, target: i === 0 ? 'admin' : 'customer', err: result.lastError });
    }
  });
  return result;
}

export const __templates = { customerMessage, adminMessage };
