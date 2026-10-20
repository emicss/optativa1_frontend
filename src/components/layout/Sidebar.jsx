import Icon from "../ui/Icon.jsx";
import Brand from "../ui/Brand.jsx";
import { titles, tabs } from "../../data/navigation.js";
export default function Sidebar({
  email,
  section,
  invoices,
  onNavigate,
  onLogout,
}) {
  return (
    <aside className="sidebar">
      <Brand />
      <div className="workspace-label">FACTURACIÓN</div>
      <nav aria-label="Navegación principal">
        {tabs.map((tab, index) => (
          <button
            key={tab}
            className={"nav-item " + (section === tab ? "active" : "")}
            aria-label={titles[tab]}
            title={titles[tab]}
            aria-current={section === tab ? "page" : undefined}
            onClick={() => onNavigate(tab)}
          >
            <Icon name={["file", "users", "book", "check"][index]} />
            <span className="nav-label">
              {tab === "servicios" ? "Servicios" : titles[tab]}
            </span>
            {tab === "facturas" && (
              <span className="nav-count">{invoices.length}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="profile">
        <div className="avatar">{email.charAt(0).toUpperCase()}</div>
        <div>
          <strong>Mi cuenta</strong>
          <span title={email}>{email}</span>
        </div>
        <button
          className="icon-button"
          aria-label="Cerrar sesión"
          onClick={onLogout}
        >
          <Icon name="logout" />
        </button>
      </div>
    </aside>
  );
}
