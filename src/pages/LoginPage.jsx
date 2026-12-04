import { useState } from "react";
import Icon from "../components/ui/Icon.jsx";
import Brand from "../components/ui/Brand.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { login, loading, authError, clearAuthError } = useAuth();
  const [visible, setVisible] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await login(form.get("email"), form.get("password"));
    } catch {
      /* El error ya se refleja mediante authError. */
    }
  }
  return (
    <main className="login-page">
      <section className="login-story">
        <Brand />
        <div className="story-content">
          <span className="eyebrow">SISTEMA CLOUD HÍBRIDO DE FACTURACIÓN</span>
          <h1>
            Catálogo, carrito
            <br />
            <em>y auditoría fiscal.</em>
          </h1>
          <p>
            Autentícate para consultar el catálogo técnico, emitir facturas
            timbradas CFDI 4.0, registrar pagos y auditar cada evento sobre AWS
            Lambda, RDS y DynamoDB.
          </p>
          <div className="paper-scene" aria-hidden="true">
            <div className="paper paper-back"></div>
            <div className="paper paper-front">
              <span className="paper-label">FACTURA / FAC-2026-0087</span>
              <div className="paper-heading">Todo en orden.</div>
              <div className="paper-line"></div>
              <div className="paper-line short"></div>
              <div className="paper-grid">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <div className="paper-bottom">
                <span>CFDI 4.0 · MXN</span>
                <Icon name="arrow" />
              </div>
            </div>
            <div className="floating-note">
              <span className="check-circle">
                <Icon name="check" size={15} />
              </span>
              Pago recibido
            </div>
          </div>
        </div>
        <div className="story-footer">
          <span>Idempotencia garantizada en cada transacción.</span>
          <span>© {new Date().getFullYear()} CloudTech</span>
        </div>
      </section>
      <section className="login-form-section">
        <span className="top-tag">
          <span className="status-dot"></span> ACCESO AL SISTEMA
        </span>
        <div className="login-form-wrap">
          <div className="welcome-icon">
            <Icon name="book" size={28} />
          </div>
          <h2>Inicia sesión.</h2>
          <p className="muted">
            Usa tus credenciales de RDS MySQL. Los roles se resuelven en el
            backend; el cliente nunca simula permisos.
          </p>
          <form
            onSubmit={(event) => {
              clearAuthError();
              submit(event);
            }}
          >
            {authError && (
              <div className="form-alert" role="alert">
                <Icon name="warning" size={16} />
                {authError}
              </div>
            )}
            <label htmlFor="email">Correo electrónico</label>
            <input
              autoFocus
              id="email"
              name="email"
              type="email"
              placeholder="admin@cloudtech.mx"
              autoComplete="username"
              required
            />
            <label htmlFor="password">Contraseña</label>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                placeholder="Escribe tu contraseña"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="icon-button"
                aria-label={
                  visible ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                <Icon name="eye" />
              </button>
            </div>
            <button
              className="button primary login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Entrando…" : "Entrar al sistema"}{" "}
              <Icon name="arrow" />
            </button>
          </form>
        </div>
        <span className="login-bottom">
          Idempotencia, RBAC y auditoría inmutable.
        </span>
      </section>
    </main>
  );
}
