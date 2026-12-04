import { titles } from "../../data/navigation.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { ROLE_LABELS } from "../../utils/permissions.js";
export default function Topbar({ section }) {
  const { user } = useAuth();
  const email = user?.email || "";
  return (
    <header className="topbar">
      <span>
        CloudTech <span className="breadcrumb">/</span>
        <strong>{titles[section]}</strong>
      </span>
      <div className="topbar-right">
        <span className="role-pill">
          <span className="status-dot"></span> {ROLE_LABELS[user?.rol] || "—"}
        </span>
        <span className="currency-label">MXN</span>
        <div className="avatar">{email[0]?.toUpperCase() || "?"}</div>
      </div>
    </header>
  );
}
