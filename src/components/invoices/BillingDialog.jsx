import Modal from '../ui/Modal.jsx';
import InvoiceForm from './InvoiceForm.jsx';
import InvoiceDetails from './InvoiceDetails.jsx';
export default function BillingDialog({ dialog, model, onClose, onSave }) {
  if (!dialog) return null;
  const invoice = model.invoices.find(item => item.factura_id === dialog.invoiceId);
  return <Modal key={dialog.type + (dialog.invoiceId || "")} title={dialog.type === 'create' ? 'Nueva factura' : 'Detalle de factura'} onClose={onClose}>
    {dialog.type === 'create' ? <InvoiceForm clients={model.clients} services={model.services} taxes={model.taxes} initialClient={dialog.client} initialService={dialog.service} onCancel={onClose} onSave={onSave}/> : invoice ? <InvoiceDetails key={invoice.factura_id} item={invoice} clients={model.clients} services={model.services} taxes={model.taxes} events={model.events} onValidate={model.validateInvoice} onStamp={model.stampInvoice} onCancelInvoice={model.cancelInvoice} onClose={onClose}/> : <p>Esta factura ya no está disponible.</p>}
  </Modal>;
}
