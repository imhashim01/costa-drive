// Builds contact links from the admin-configured settings. Returns null when not configured,
// so components can hide buttons instead of showing fake numbers.

export function telHref(settings) {
  const phone = settings?.contact?.phone;
  return phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;
}

export function phoneLabel(settings) {
  return settings?.contact?.phoneDisplay || settings?.contact?.phone || '';
}

/**
 * WhatsApp deep link. Only non-sensitive text goes into the URL (no email or phone number);
 * the message is opened in the customer's own WhatsApp, it is not stored anywhere.
 */
export function whatsappHref(settings, text = '') {
  const n = settings?.contact?.whatsapp?.replace(/\D/g, '');
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function mailHref(settings) {
  const e = settings?.contact?.email;
  return e && settings?.contact?.showEmail ? `mailto:${e}` : null;
}
