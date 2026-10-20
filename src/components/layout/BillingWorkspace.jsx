import { useCallback, useState } from "react";
import AppLayout from "./AppLayout.jsx";
import BillingDialog from "../invoices/BillingDialog.jsx";
import Toast from "../ui/Toast.jsx";
import InvoicesPage from "../../pages/InvoicesPage.jsx";
import ClientsPage from "../../pages/ClientsPage.jsx";
import ServicesPage from "../../pages/ServicesPage.jsx";
import TrackingPage from "../../pages/TrackingPage.jsx";
import useInvoices from "../../hooks/useInvoices.js";
import useNavigation from "../../hooks/useNavigation.js";

export default function BillingWorkspace({ email, onLogout }) {
  const model = useInvoices();
  const { view, navigate } = useNavigation();
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");
  const dismissNotice = useCallback(() => setNotice(""), []);
  const create = (options = {}) => setDialog({ type: "create", ...options });
  const openInvoice = (item) =>
    setDialog({ type: "invoice", invoiceId: item.factura_id });

  function save(payload) {
    const result = model.createInvoice(payload);
    if (result.ok) {
      navigate("facturas");
      openInvoice(result.invoice);
      setNotice("Borrador creado. Continúa con la validación fiscal.");
    }
    return result;
  }
  function announce(action, message) {
    return (...args) => {
      const result = action(...args);
      if (result.ok) setNotice(message);
      return result;
    };
  }

  return (
    <>
      <AppLayout
        email={email}
        section={view.section}
        invoices={model.invoices}
        onNavigate={navigate}
        onCreate={() => create()}
        onLogout={onLogout}
      >
        {view.section === "facturas" && (
          <InvoicesPage
            key={view.revision}
            invoices={model.invoices}
            clients={model.clients}
            initialClient={view.clientId}
            initialFilter={view.filter}
            onOpenInvoice={openInvoice}
          />
        )}
        {view.section === "clientes" && (
          <ClientsPage
            clients={model.clients}
            invoices={model.invoices}
            onAddClient={announce(model.addClient, "Cliente registrado.")}
            onCreateInvoice={create}
            onViewInvoices={(clientId) => navigate("facturas", { clientId })}
          />
        )}
        {view.section === "servicios" && (
          <ServicesPage
            services={model.services}
            characteristics={model.characteristics}
            serviceCharacteristics={model.serviceCharacteristics}
            onAddService={announce(
              model.addService,
              "Servicio agregado al catálogo.",
            )}
            onAssignCharacteristic={announce(
              model.assignCharacteristic,
              "Característica asignada.",
            )}
            onCreateInvoice={create}
          />
        )}
        {view.section === "seguimiento" && (
          <TrackingPage
            invoices={model.invoices}
            events={model.events}
            idempotency={model.idempotency}
            onOpenInvoice={openInvoice}
          />
        )}
        <BillingDialog
          dialog={dialog}
          model={model}
          onClose={() => setDialog(null)}
          onSave={save}
        />
      </AppLayout>
      <Toast message={notice} onDismiss={dismissNotice} />
      <Toast message={model.syncError} onDismiss={model.clearSyncError} />
      <Toast message={model.backendError} onDismiss={model.clearBackendError} />
    </>
  );
}
