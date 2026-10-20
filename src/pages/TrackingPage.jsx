import { useState } from 'react';
import InvoiceTimeline from '../components/invoices/InvoiceTimeline.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { timestampLabel } from '../utils/format.js';
export default function TrackingPage({ invoices, events, idempotency, onOpenInvoice }) {
  const [invoiceId, setInvoiceId] = useState(invoices[0]?.factura_id || '');
  const invoice = invoices.find(item => item.factura_id === invoiceId);
  const records = idempotency.filter(record => record.factura_id === invoiceId);
  return <section className="tracking-page">
    <div className="tracking-selector"><div><h2>Historial por factura</h2><p>Revisa cada paso y las solicitudes de timbrado de la simulación.</p></div><div><label htmlFor="tracking-invoice">Factura</label><select id="tracking-invoice" value={invoiceId} onChange={event => setInvoiceId(event.target.value)}>{invoices.map(item => <option key={item.factura_id} value={item.factura_id}>{item.folio} · {item.estado}</option>)}</select></div></div>
    {invoice ? <div className="tracking-grid"><section className="tracking-card"><div className="tracking-card-heading"><h3>Eventos</h3><button className="text-button" onClick={() => onOpenInvoice(invoice)}>Ver factura</button></div><InvoiceTimeline events={events.filter(event => event.factura_id === invoiceId)}/></section>
      <section className="tracking-card"><h3>Solicitudes e idempotencia</h3><p className="field-note">Una clave identifica una solicitud. Repetirla devuelve su respuesta guardada; no vuelve a timbrar. Vigencia: 48 horas.</p>{records.length ? records.map(record => <article className="request-record" key={record.idempotency_key}><div className="request-header"><code>{record.idempotency_key}</code><span className="request-status">{record.status}</span></div><dl><dt>Creación</dt><dd>{timestampLabel(record.created_at)}</dd><dt>Expira</dt><dd>{timestampLabel(record.ttl * 1000)} · {record.ttl * 1000 > Date.now() ? 'Vigente' : 'Expirada'}</dd><dt>Factura</dt><dd>{record.factura_id}</dd></dl><details><summary>Respuesta guardada</summary><pre>{JSON.stringify(record.response_payload,null,2)}</pre></details></article>) : <EmptyState title="Sin solicitudes de timbrado" description="Valida esta factura y simula su timbrado para registrar la primera solicitud."/>}</section></div> : <EmptyState title="Sin facturas" description="Crea una factura para comenzar su seguimiento."/>}
  </section>;
}
