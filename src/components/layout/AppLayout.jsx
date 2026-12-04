import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import PageHeading from "./PageHeading.jsx";
export default function AppLayout({
  children,
  section,
  actions,
  onNavigate,
  onLogout,
}) {
  return (
    <div className="app-shell billing-shell">
      <Sidebar section={section} onNavigate={onNavigate} onLogout={onLogout} />
      <main className="dashboard">
        <Topbar section={section} />
        <div className="dashboard-content">
          <PageHeading section={section} actions={actions} />
          {children}
          <footer className="dashboard-footer">
            <span>
              <span className="status-dot" /> Conectado vía AWS API Gateway
            </span>
            <span>CloudTech · Facturación, catálogo y auditoría fiscal</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
