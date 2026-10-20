import { useState } from "react";
import Icon from "../components/ui/Icon.jsx";
import Brand from "../components/ui/Brand.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

export default function LoginPage({ onLogin, onRegister }) {
  const [mode, setMode] = useState("login"); // login | register
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  function switchMode(next) {
    setMode(next);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    const correo = email.trim().toLowerCase();
    if (!EMAIL_RE.test(correo)) {
      setError("Indica un correo electrónico válido.");
      return;
    }
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      setError(
        `La contraseña debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`,
      );
      return;
    }
    setBusy(true);
    try {
      await (isRegister ? onRegister : onLogin)(correo, password);
    } catch (err) {
      setError(err.message || "No se pudo completar la operación.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-story">
        <Brand />
        <div className="story-content">
          <span className="eyebrow">TU NEGOCIO, BIEN ORGANIZADO.</span>
          <h1>
            Tu trabajo vale.
            <br />
            <em>Factúralo con claridad.</em>
          </h1>
          <p>
            Clientes, servicios y facturas en un mismo lugar. Menos pendientes,
            más tiempo para hacer crecer tu negocio.
          </p>
        </div>
        <div className="story-footer">
          <span>Facturación más simple.</span>
          <span>© {new Date().getFullYear()} Folio</span>
        </div>
      </section>

      <section className="login-form-section">
        <span className="top-tag">
          <span className="status-dot"></span> TU ESPACIO DE FACTURACIÓN
        </span>
        <div className="login-form-wrap">
          <div className="welcome-icon">
            <Icon name="book" size={28} />
          </div>
          <h2>{isRegister ? "Crea tu cuenta." : "Qué bueno verte."}</h2>
          <p className="muted">
            {isRegister
              ? "Regístrate para empezar a administrar tu facturación."
              : "Inicia sesión para retomar el control de tu facturación."}
          </p>

          <form onSubmit={submit} noValidate>
            <label htmlFor="email">Correo electrónico</label>
            <input
              autoFocus
              id="email"
              name="email"
              type="email"
              inputMode="email"
              placeholder="tu@ejemplo.com"
              autoComplete="username"
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Contraseña</label>
            <div className="password-field">
              <input
                id="password"
                type={visible ? "text" : "password"}
                placeholder={
                  isRegister ? "Mínimo 8 caracteres" : "Escribe tu contraseña"
                }
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={PASSWORD_MIN}
                maxLength={PASSWORD_MAX}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="button primary login-submit"
              type="submit"
              disabled={busy}
            >
              {busy
                ? "Un momento…"
                : isRegister
                  ? "Crear cuenta"
                  : "Entrar a mi espacio"}
              <Icon name="arrow" />
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? "¿Ya tienes cuenta? " : "¿Aún no tienes cuenta? "}
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode(isRegister ? "login" : "register")}
            >
              {isRegister ? "Inicia sesión" : "Crea una cuenta"}
            </button>
          </p>
        </div>
        <span className="login-bottom">Más claridad en cada factura.</span>
      </section>
    </main>
  );
}
