import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { toApiError } from '../../services/api.js';
import { Field, Input } from '../../components/ui/Field.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Logo } from '../../components/ui/Icon.jsx';

export function LoginPage() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [v, setV] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (admin) return <Navigate to={location.state?.from || '/admin'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!v.email || !v.password) return setError('Introduce tu correo y contraseña.');
    setBusy(true);
    setError('');
    try {
      await login(v.email.trim(), v.password);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-svh place-items-center bg-navy px-4">
      <title>Acceso · Panel COSTA DRIVE</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <form onSubmit={submit} noValidate className="rounded-[24px] bg-white p-7 shadow-float sm:p-9">
          <h1 className="text-[24px] font-extrabold text-navy">Acceso al panel</h1>
          <p className="mt-1 text-[14.5px] text-muted">Solo personal autorizado.</p>
          <div className="mt-7 grid gap-5">
            <Field label="Correo electrónico">{(a) => <Input {...a} type="email" icon={Mail} autoComplete="username" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />}</Field>
            <Field label="Contraseña">{(a) => <Input {...a} type="password" icon={Lock} autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />}</Field>
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-[14px] font-semibold text-red-700">{error}</p>}
          <Button type="submit" variant="navy" loading={busy} className="mt-6 w-full">Entrar</Button>
        </form>
      </div>
    </div>
  );
}
