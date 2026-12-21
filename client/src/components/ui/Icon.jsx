import {
  Armchair,
  BadgeCheck,
  Briefcase,
  Car,
  Clock,
  HeartHandshake,
  MapPin,
  Moon,
  Mountain,
  Plane,
  ShieldCheck,
  Timer,
  TrainFront,
  Users,
} from 'lucide-react';

// Icons selectable from the admin (kept explicit so the bundle only ships what is used).
export const ICONS = {
  plane: Plane,
  'train-front': TrainFront,
  car: Car,
  moon: Moon,
  mountain: Mountain,
  users: Users,
  'map-pin': MapPin,
  briefcase: Briefcase,
  clock: Clock,
  'badge-check': BadgeCheck,
  armchair: Armchair,
  timer: Timer,
  'heart-handshake': HeartHandshake,
  'shield-check': ShieldCheck,
};

export function Icon({ name, ...props }) {
  const C = ICONS[name] || BadgeCheck;
  return <C aria-hidden="true" {...props} />;
}

export function Logo({ light = true, name = 'COSTA DRIVE', className = '' }) {
  const [a, ...rest] = name.split(' ');
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative grid size-9 place-items-center rounded-[10px] bg-gold text-navy">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M5 16c1.6-4.4 4-6.5 7.2-6.5 2 0 3.3.8 4.2 1.7" />
          <circle cx="17.5" cy="16" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span translate="no" className={`text-[17px] font-extrabold tracking-[0.14em] ${light ? 'text-white' : 'text-navy'}`}>
        {a}
        {rest.length > 0 && <span className="text-gold">{rest.join(' ')}</span>}
      </span>
    </span>
  );
}

export function WhatsAppIcon({ className = 'size-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7Z" />
      <path d="M9 9.5c.2 2.4 2.6 4.8 5 5l1.2-1.3-1.9-.9-.8.8c-.9-.4-1.6-1.1-2-2l.8-.8-.9-1.9Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function InstagramIcon({ className = 'size-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FacebookIcon({ className = 'size-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" />
    </svg>
  );
}
