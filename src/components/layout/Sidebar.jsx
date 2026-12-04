import Icon from "../ui/Icon.jsx";
import Brand from "../ui/Brand.jsx";
import { titles, icons, tabs, tabPermissions } from "../../data/navigation.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { ROLE_LABELS } from "../../utils/permissions.js";

export default function Sidebar({ section, onNavigate, onLogout }) {
  const { user, can } = useAuth();
  const { count } = useCart();
  const visibleTabs = tabs.filter(
    (tab) => !tabPermissions[tab] || can(tabPermissions[tab]),
  );
  const email = user?.email || "";
  return (
    <aside className="sidebar">
      <Brand />
      <div className="company-switch">
        <span className="company-symbol">C</span>
        <div>
          <strong>CloudTech</strong>
          <small>Facturación en la nube</small>
        </div>
      </div>
      <div className="workspace-label">PRINCIPAL</div>
      <nav aria-label="Navegación principal">
        {visibleTabs.map((tab) => (
          <button
            key={tab}
            className={"nav-item " + (section === tab ? "active" : "")}
            aria-label={titles[tab]}
            title={titles[tab]}
            aria-current={section === tab ? "page" : undefined}
            onClick={() => onNavigate(tab)}
          >
            <Icon name={icons[tab]} />
            <span className="nav-label">{titles[tab]}</span>
            {tab === "carrito" && count > 0 && (
              <span className="nav-count">{count}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebar-tip">
        <span className="tip-icon">✦</span>
        <h3>Sistema Cloud Híbrido</h3>
        <p>Facturación, catálogo técnico y auditoría fiscal sobre AWS.</p>
      </div>
      <div className="profile">
        <div className="avatar">{email[0]?.toUpperCase() || "?"}</div>
        <div>
          <strong>{user?.nombre_completo || "Mi cuenta"}</strong>
          <span title={email}>
            {email} · {ROLE_LABELS[user?.rol] || user?.rol}
          </span>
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
