import { useState } from "react";
import Icon from "../components/ui/Icon.jsx";
import FilterTabs from "../components/ui/FilterTabs.jsx";
import { registerUser } from "../api/auth.js";
import { assignMassCharacteristics } from "../api/services.js";
import { useToast } from "../context/ToastContext.jsx";
import { ROLES, ROLE_LABELS } from "../utils/permissions.js";

function RegisterUserPanel() {
  const toast = useToast();
  const [form, setForm] = useState({
    nombre_completo: "",
    email: "",
    password: "",
    rol: ROLES.OPERADOR,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await registerUser(form);
      toast.success(`Usuario ${form.email} registrado como ${form.rol}.`);
      setForm({
        nombre_completo: "",
        email: "",
        password: "",
        rol: ROLES.OPERADOR,
      });
    } catch (err) {
      setError(err.message || "No se pudo registrar al usuario.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="entity-detail" onSubmit={submit}>
      <p className="muted">
        Alta de usuarios en RDS MySQL (solo ADMIN). La contraseña nunca se
        simula en el cliente.
      </p>
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      <label htmlFor="nombre_completo">Nombre completo</label>
      <input
        id="nombre_completo"
        required
        value={form.nombre_completo}
        onChange={(event) => update("nombre_completo", event.target.value)}
      />
      <label htmlFor="email">Correo electrónico</label>
      <input
        id="email"
        type="email"
        required
        value={form.email}
        onChange={(event) => update("email", event.target.value)}
      />
      <label htmlFor="password">Contraseña temporal</label>
      <input
        id="password"
        type="password"
        required
        value={form.password}
        onChange={(event) => update("password", event.target.value)}
      />
      <label htmlFor="rol">Rol</label>
      <select
        id="rol"
        value={form.rol}
        onChange={(event) => update("rol", event.target.value)}
      >
        {Object.values(ROLES).map((role) => (
          <option key={role} value={role}>
            {ROLE_LABELS[role]}
          </option>
        ))}
      </select>
      <div className="form-actions">
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? "Registrando…" : "Registrar usuario"}
        </button>
      </div>
    </form>
  );
}

function MassAssignPanel() {
  const toast = useToast();
  const [categoria, setCategoria] = useState("");
  const [campo, setCampo] = useState("");
  const [valor, setValor] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await assignMassCharacteristics({ categoria, campo, valor });
      toast.success(
        `Característica "${campo}" aplicada a la categoría ${categoria} (SP 9).`,
      );
      setCampo("");
      setValor("");
    } catch (err) {
      setError(err.message || "No se pudo aplicar la asignación masiva.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="entity-detail" onSubmit={submit}>
      <p className="muted">
        Aplica un parámetro a todos los servicios de una categoría a la vez (SP
        9). Solo disponible para ADMIN.
      </p>
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      <label htmlFor="categoria">Categoría</label>
      <input
        id="categoria"
        required
        placeholder="Ej. Cloud Computing"
        value={categoria}
        onChange={(event) => setCategoria(event.target.value)}
      />
      <label htmlFor="campo">Campo a actualizar</label>
      <input
        id="campo"
        required
        placeholder="Ej. sla_disponibilidad_porc"
        value={campo}
        onChange={(event) => setCampo(event.target.value)}
      />
      <label htmlFor="valor">Nuevo valor</label>
      <input
        id="valor"
        required
        value={valor}
        onChange={(event) => setValor(event.target.value)}
      />
      <div className="form-actions">
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? "Aplicando…" : "Aplicar a categoría"}
        </button>
      </div>
    </form>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState("usuarios");
  return (
    <section className="documents-panel">
      <div className="panel-toolbar">
        <div>
          <h2>Administración</h2>
          <span>
            Registro de usuarios y asignación masiva de características
          </span>
        </div>
      </div>
      <FilterTabs
        label="Sección de administración"
        options={[
          { value: "usuarios", label: "Nuevos usuarios" },
          { value: "masiva", label: "Asignación masiva (SP 9)" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "usuarios" ? <RegisterUserPanel /> : <MassAssignPanel />}
    </section>
  );
}
