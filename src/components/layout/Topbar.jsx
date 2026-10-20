import { titles } from "../../data/navigation.js";
export default function Topbar({ section }) {
  return (
    <header className="topbar">
      <span>
        Facturación <span className="breadcrumb">/</span>
        <strong>{titles[section]}</strong>
      </span>
      <div className="topbar-right">
        <span className="demo-pill">
          <span className="status-dot"></span> En línea
        </span>
        <span className="currency-label">MXN</span>
      </div>
    </header>
  );
}
