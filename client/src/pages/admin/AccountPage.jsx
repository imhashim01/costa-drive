import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../services/adminApi.js';
import { toApiError } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, PageTitle, TextField } from '../../components/admin/AdminUi.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { useToast } from '../../components/ui/Overlay.jsx';

export function AccountPage() {
  const { admin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [v, setV] = useState({ current: '', next: '', repeat: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const change = async (e) => {
    e.preventDefault();
    const err = {};
    if (v.next.length < 12 || !/[a-z]/.test(v.next) || !/[A-Z]/.test(v.next) || !/\d/.test(v.next)) err.next = 'Mínimo 12 caracteres con mayúsculas, minúsculas y números.';
    if (v.next !== v.repeat) err.repeat = 'Las contraseñas no coinciden.';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      await adminApi.changePassword(v.current, v.next);
      toast.success('Contraseña cambiada. Las demás sesiones se han cerrado.');
      setV({ current: '', next: '', repeat: '' });
    } catch (e2) {
      const x = toApiError(e2);
      setErrors({ current: x.status === 401 ? x.message : undefined, next: x.fieldErrors.newPassword });
      toast.error(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageTitle title="Mi cuenta" subtitle={`${admin.name} · ${admin.email} · rol: ${admin.role}`} />
      <div className="grid max-w-2xl gap-6">
        <Card title="Cambiar contraseña">
          <form onSubmit={change} className="grid gap-4">
            <TextField label="Contraseña actual" type="password" autoComplete="current-password" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} error={errors.current} />
            <TextField label="Nueva contraseña" type="password" autoComplete="new-password" value={v.next} onChange={(e) => setV({ ...v, next: e.target.value })} error={errors.next} />
            <TextField label="Repite la nueva contraseña" type="password" autoComplete="new-password" value={v.repeat} onChange={(e) => setV({ ...v, repeat: e.target.value })} error={errors.repeat} />
            <Button type="submit" variant="navy" loading={busy} className="w-fit !min-h-11">Cambiar contraseña</Button>
          </form>
        </Card>
        <Card title="Sesiones">
          <p className="mb-4 text-[14px] text-muted">Cierra la sesión en todos los dispositivos (por ejemplo, si has perdido un móvil).</p>
          <Button
            variant="outline"
            className="!min-h-11"
            onClick={async () => {
              try {
                await adminApi.logoutAll();
              } finally {
                await logout();
                navigate('/admin/login', { replace: true });
              }
            }}
          >
            Cerrar todas las sesiones
          </Button>
        </Card>
      </div>
    </>
  );
}
