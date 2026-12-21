import { useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CalendarCheck, Car, ExternalLink, LayoutDashboard, LogOut, Menu, MessageSquareQuote, Settings, Tags, UserRound, Wrench, X } from 'lucide-react';
import { AuthProvider, useAuth } from '../../context/AuthContext.jsx';
import { Logo } from '../../components/ui/Icon.jsx';
import { Spinner } from '../../components/ui/States.jsx';
import { LoginPage } from './LoginPage.jsx';
import { DashboardPage } from './DashboardPage.jsx';
import { BookingsPage } from './BookingsPage.jsx';
import { BookingDetailPage } from './BookingDetailPage.jsx';
import { ServicesAdminPage, TestimonialsAdminPage, VehiclesAdminPage } from './ContentPages.jsx';
import { PricingAdminPage } from './PricingAdminPage.jsx';
import { SettingsAdminPage } from './SettingsAdminPage.jsx';
import { AccountPage } from './AccountPage.jsx';

const NAV = [
  { to: '/admin', label: 'Panel', icon: LayoutDashboard, end: true, roles: ['owner', 'admin', 'staff'] },
  { to: '/admin/reservas', label: 'Reservas', icon: CalendarCheck, roles: ['owner', 'admin', 'staff'] },
  { to: '/admin/servicios', label: 'Servicios', icon: Wrench, roles: ['owner', 'admin'] },
  { to: '/admin/flota', label: 'Flota', icon: Car, roles: ['owner', 'admin'] },
  { to: '/admin/tarifas', label: 'Tarifas', icon: Tags, roles: ['owner', 'admin'] },
  { to: '/admin/opiniones', label: 'Opiniones', icon: MessageSquareQuote, roles: ['owner', 'admin'] },
  { to: '/admin/ajustes', label: 'Ajustes del sitio', icon: Settings, roles: ['owner', 'admin'] },
  { to: '/admin/cuenta', label: 'Mi cuenta', icon: UserRound, roles: ['owner', 'admin', 'staff'] },
];

function RequireAuth({ roles, children }) {
  const { admin, checking } = useAuth();
  const location = useLocation();
  if (checking) return <Spinner className="min-h-svh" label="Comprobando sesión…" />;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(admin.role)) return <Navigate to="/admin" replace />;
  return children;
}

function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => n.roles.includes(admin.role));

  const sidebar = (
    <nav aria-label="Administración" className="flex h-full flex-col">
      <div className="flex h-[72px] items-center px-5">
        <Logo />
      </div>
      <ul className="grid gap-1 px-3">
        {items.map(({ to, label, icon: I, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition ${isActive ? 'bg-white/10 text-gold' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}
            >
              <I className="size-[18px]" aria-hidden="true" /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="mt-auto grid gap-1 border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-white/70 hover:bg-white/5 hover:text-white">
          <ExternalLink className="size-4" aria-hidden="true" /> Ver sitio web
        </a>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/admin/login', { replace: true });
          }}
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-white/70 hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" /> Cerrar sesión
        </button>
        <p className="px-3 pt-2 text-[12px] text-white/40">
          {admin.name} · {admin.role}
        </p>
      </div>
    </nav>
  );

  return (
    <div className="min-h-svh bg-mist">
      <title>Panel · COSTA DRIVE</title>
      <meta name="robots" content="noindex, nofollow" />
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-navy lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy shadow-float">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} className="grid size-11 place-items-center rounded-full text-navy hover:bg-mist">
            {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
          </button>
          <span className="font-extrabold text-navy">Panel de gestión</span>
          <span className="size-11" />
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

const MANAGE = ['owner', 'admin'];

export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="reservas" element={<BookingsPage />} />
          <Route path="reservas/:id" element={<BookingDetailPage />} />
          <Route path="servicios" element={<RequireAuth roles={MANAGE}><ServicesAdminPage /></RequireAuth>} />
          <Route path="flota" element={<RequireAuth roles={MANAGE}><VehiclesAdminPage /></RequireAuth>} />
          <Route path="tarifas" element={<RequireAuth roles={MANAGE}><PricingAdminPage /></RequireAuth>} />
          <Route path="opiniones" element={<RequireAuth roles={MANAGE}><TestimonialsAdminPage /></RequireAuth>} />
          <Route path="ajustes" element={<RequireAuth roles={MANAGE}><SettingsAdminPage /></RequireAuth>} />
          <Route path="cuenta" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
