import { useState } from "react";
import AppLayout from "./AppLayout.jsx";
import BillingDialog from "../invoices/BillingDialog.jsx";
import Icon from "../ui/Icon.jsx";
import OverviewPage from "../../pages/OverviewPage.jsx";
import InvoicesPage from "../../pages/InvoicesPage.jsx";
import ClientsPage from "../../pages/ClientsPage.jsx";
import ServicesPage from "../../pages/ServicesPage.jsx";
import CartPage from "../../pages/CartPage.jsx";
import ReportsPage from "../../pages/ReportsPage.jsx";
import AuditPage from "../../pages/AuditPage.jsx";
import AdminPage from "../../pages/AdminPage.jsx";
import useNavigation from "../../hooks/useNavigation.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { tabPermissions } from "../../data/navigation.js";

export default function BillingWorkspace() {
  const { logout, can } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const { view, navigate } = useNavigation();
  const [dialog, setDialog] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const bump = () => setRefreshToken((value) => value + 1);
  const closeDialog = () => setDialog(null);

  const openInvoice = (item) => setDialog({ type: "invoice", item });
  const openPay = (item) => setDialog({ type: "pay", item });
  const openCancel = (item) => setDialog({ type: "cancel", item });
  const openService = (item) => setDialog({ type: "service", item });
  const openTarifa = (item) => setDialog({ type: "tarifa", item });
  const checkout = (items) => setDialog({ type: "emit", cartItems: items });

  async function addToCart(service) {
    try {
      await addItem(service.id_servicio, 1);
      toast.success(`${service.nombre_servicio} agregado al carrito.`);
      closeDialog();
    } catch (err) {
      toast.error(err.message || "No se pudo agregar al carrito.");
    }
  }

  const permission = tabPermissions[view.section];
  const allowed = !permission || can(permission);

  return (
    <AppLayout section={view.section} onNavigate={navigate} onLogout={logout}>
      {!allowed && (
        <div className="empty-state">
          <Icon name="shield" size={30} />
          <h3>No tienes permisos para esta sección</h3>
          <p>Tu rol actual no incluye acceso a esta funcionalidad.</p>
        </div>
      )}
      {allowed && view.section === "inicio" && (
        <OverviewPage onNavigate={navigate} onOpenInvoice={openInvoice} />
      )}
      {allowed && view.section === "servicios" && (
        <ServicesPage
          key={view.revision}
          onOpenService={openService}
          onAdjustTarifa={openTarifa}
        />
      )}
      {allowed && view.section === "carrito" && (
        <CartPage onCheckout={checkout} />
      )}
      {allowed && view.section === "clientes" && (
        <ClientsPage key={view.revision} />
      )}
      {allowed && view.section === "facturas" && (
        <InvoicesPage
          key={view.revision}
          initialQuery={view.query}
          initialFilter={view.filter}
          onOpenInvoice={openInvoice}
          onPay={openPay}
          onCancel={openCancel}
          refreshToken={refreshToken}
        />
      )}
      {allowed && view.section === "reportes" && <ReportsPage />}
      {allowed && view.section === "auditoria" && <AuditPage />}
      {allowed && view.section === "usuarios" && <AdminPage />}
      <BillingDialog
        dialog={dialog}
        onClose={closeDialog}
        onAddToCart={addToCart}
        onInvoiceSaved={() => {
          closeDialog();
          navigate("facturas");
          bump();
        }}
        onPaid={bump}
        onCancelled={bump}
        onTarifaUpdated={bump}
      />
    </AppLayout>
  );
}
