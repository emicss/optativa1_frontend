import LoginPage from "./pages/LoginPage.jsx";
import BillingWorkspace from "./components/layout/BillingWorkspace.jsx";
import useAuth from "./hooks/useAuth.js";
import { LOGIN_ACTIVO } from "./config.js";

export default function App() {
  return LOGIN_ACTIVO ? <AppConSesion /> : <AppDirecta />;
}

// Acceso directo al espacio de trabajo (sin inicio de sesión).
function AppDirecta() {
  return <BillingWorkspace email="hola@folio.mx" onLogout={() => {}} />;
}

// Inicio de sesión y registro de usuarios.
function AppConSesion() {
  const { email, ready, login, register, logout } = useAuth();
  if (!ready) {
    return (
      <div className="data-status">
        <div className="data-status-card">
          <h2>Cargando…</h2>
        </div>
      </div>
    );
  }
  return email ? (
    <BillingWorkspace email={email} onLogout={logout} />
  ) : (
    <LoginPage onLogin={login} onRegister={register} />
  );
}
