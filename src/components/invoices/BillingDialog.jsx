import Modal from "../ui/Modal.jsx";
import InvoiceForm from "./InvoiceForm.jsx";
import InvoiceDetails from "./InvoiceDetails.jsx";
import PaymentForm from "./PaymentForm.jsx";
import CancelForm from "./CancelForm.jsx";
import ServiceDetails from "../services/ServiceDetails.jsx";
import TarifaForm from "../services/TarifaForm.jsx";

const titles = {
  emit: "Emitir factura",
  invoice: "Timbrado de factura (CFDI)",
  pay: "Registrar pago",
  cancel: "Cancelar factura",
  service: "Detalle del servicio",
  tarifa: "Ajustar tarifa (SP 10)",
};

export default function BillingDialog({
  dialog,
  onClose,
  onInvoiceSaved,
  onPaid,
  onCancelled,
  onAddToCart,
  onTarifaUpdated,
}) {
  if (!dialog) return null;
  return (
    <Modal title={titles[dialog.type]} onClose={onClose}>
      {dialog.type === "emit" && (
        <InvoiceForm
          cartItems={dialog.cartItems}
          onCancel={onClose}
          onSaved={(result) => {
            onInvoiceSaved(result);
          }}
        />
      )}
      {dialog.type === "invoice" && (
        <InvoiceDetails item={dialog.item} onClose={onClose} />
      )}
      {dialog.type === "pay" && (
        <PaymentForm item={dialog.item} onClose={onClose} onPaid={onPaid} />
      )}
      {dialog.type === "cancel" && (
        <CancelForm
          item={dialog.item}
          onClose={onClose}
          onCancelled={onCancelled}
        />
      )}
      {dialog.type === "service" && (
        <ServiceDetails item={dialog.item} onAddToCart={onAddToCart} />
      )}
      {dialog.type === "tarifa" && (
        <TarifaForm
          item={dialog.item}
          onClose={onClose}
          onUpdated={onTarifaUpdated}
        />
      )}
    </Modal>
  );
}
