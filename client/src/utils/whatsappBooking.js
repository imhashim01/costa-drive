// Builds the WhatsApp message a customer sends to the business. Written in Spanish, the
// business's language, so the driver can read every booking the same way.
// It only contains what the customer typed in the form; it opens in the customer's own
// WhatsApp and is not stored in any URL on our servers.

const fmtDate = (d) => {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
};

export function buildWhatsappBookingText(b, { reference, vehicleName, serviceName, lang } = {}) {
  const lines = ['*Nueva reserva de taxi (web)*'];
  if (reference) lines.push(`Ref.: ${reference}`);
  lines.push('');
  lines.push(`📍 Recogida: ${b.pickup}`);
  lines.push(`🏁 Destino: ${b.destination}`);
  lines.push(`📅 Fecha: ${fmtDate(b.date)} a las ${b.time}`);
  lines.push(`👥 Pasajeros: ${b.passengers}`);
  if (b.tripType === 'return' && b.returnDate) lines.push(`🔁 Vuelta: ${fmtDate(b.returnDate)} a las ${b.returnTime}`);
  lines.push(b.fareAgreement === 'fixed' ? '💶 Pago: PRECIO CERRADO (acordar el precio antes del viaje)' : '💶 Pago: según taxímetro');
  if (b.flightNumber) lines.push(`✈️ Vuelo: ${b.flightNumber}`);
  if (Number(b.childSeats) > 0) lines.push(`👶 Sillas infantiles: ${b.childSeats}`);
  if (b.luggage) lines.push(`🧳 Equipaje: ${b.luggage}`);
  if (vehicleName) lines.push(`🚕 Vehículo: ${vehicleName}`);
  if (serviceName) lines.push(`Servicio: ${serviceName}`);
  if (b.specialRequests) lines.push(`📝 Notas: ${b.specialRequests}`);
  lines.push('');
  lines.push(`Nombre: ${b.name}`);
  const LANG_NAMES = { ca: 'catalán', en: 'inglés', fr: 'francés', de: 'alemán', ru: 'ruso', nl: 'neerlandés', zh: 'chino' };
  if (lang && lang !== 'es') lines.push(`Idioma del cliente: ${LANG_NAMES[lang] || lang.toUpperCase()}`);
  return lines.join('\n');
}

export const isMobileDevice = () => typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
