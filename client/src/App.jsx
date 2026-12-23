import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider, useRouteError } from 'react-router-dom';
import { I18nProvider } from './i18n/index.jsx';
import { SiteDataProvider } from './context/SiteDataContext.jsx';
import { CookieConsentProvider } from './components/CookieConsent.jsx';
import { ToastProvider } from './components/ui/Overlay.jsx';
import { Spinner } from './components/ui/States.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { AboutPage, ContactPage, FleetPage, HomePage, NotFoundPage, PricingPage, ServiceDetailPage, ServicesPage } from './pages/PublicPages.jsx';
import { BookingPage } from './pages/BookingPage.jsx';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage.jsx';
import { ReviewPage } from './pages/ReviewPage.jsx';
import { CookiesPage, LegalNoticePage, PrivacyPage } from './pages/LegalPages.jsx';

// The admin area is a separate chunk: public visitors never download it.
const AdminApp = lazy(() => import('./pages/admin/AdminApp.jsx'));

function PublicRoot() {
  return (
    <I18nProvider>
      <SiteDataProvider>
        <CookieConsentProvider>
          <PublicLayout />
        </CookieConsentProvider>
      </SiteDataProvider>
    </I18nProvider>
  );
}

function AdminRoot() {
  return (
    <Suspense fallback={<Spinner className="min-h-svh" />}>
      <AdminApp />
    </Suspense>
  );
}

/** Friendly fallback instead of React Router's developer error screen. */
function RouteError() {
  const error = useRouteError();
  const domConflict = /insertBefore|removeChild/.test(String(error?.message || ''));
  if (import.meta.env.DEV) console.error(error);
  return (
    <div className="grid min-h-svh place-items-center bg-navy px-6 text-center text-white">
      <div className="max-w-md">
        <h1 className="text-[28px] font-extrabold">Algo ha fallado</h1>
        <p className="mt-3 text-white/75">
          {domConflict
            ? 'Parece que el traductor automático del navegador ha modificado la página. Desactívalo para este sitio y usa el selector de idioma de la web.'
            : 'Se ha producido un error inesperado. Recarga la página para continuar.'}
        </p>
        <button type="button" onClick={() => window.location.reload()} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-gold px-6 font-bold text-navy">
          Recargar página
        </button>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <PublicRoot />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/servicios', element: <ServicesPage /> },
      { path: '/servicios/:slug', element: <ServiceDetailPage /> },
      { path: '/flota', element: <FleetPage /> },
      { path: '/tarifas', element: <PricingPage /> },
      { path: '/nosotros', element: <AboutPage /> },
      { path: '/contacto', element: <ContactPage /> },
      { path: '/reservar', element: <BookingPage /> },
      { path: '/reserva/confirmacion', element: <BookingConfirmationPage /> },
      { path: '/valorar', element: <ReviewPage /> },
      { path: '/privacidad', element: <PrivacyPage /> },
      { path: '/cookies', element: <CookiesPage /> },
      { path: '/aviso-legal', element: <LegalNoticePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  { path: '/admin/*', element: <AdminRoot />, errorElement: <RouteError /> },
]);

export default function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}

