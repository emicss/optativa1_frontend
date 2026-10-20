import { useState } from 'react';
import StatusBadge from '../ui/StatusBadge.jsx';
import InvoiceTotals from './InvoiceTotals.jsx';
import InvoiceTimeline from './InvoiceTimeline.jsx';
import { money, dateLabel } from '../../utils/format.js';
export default function InvoiceDetails({ item, clients, services, taxes, events, onValidate, onStamp, onCancelInvoice, onClose }) {
  const [key, setKey] = useState('timbrado-' + item.factura_id);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  function run(action, success) { setError(''); setMessage(''); const result = action(); if (!result.ok) { setError(result.error); return; } setMessage(result.replayed ? 'Solicitud ya procesada: se recuperó la respuesta original, sin generar otro timbrado.' : success); }
  function party(id,label) {
    const client = clients.find(row => row.cliente_id === id);
    return <section className="fiscal-party"><span className="eyebrow">{label}</span><strong>{client?.razon_social || id}</strong><span>RFC {client?.rfc}</span><small>Régimen {client?.regimen_fiscal} · CP {client?.codigo_postal}</small><small>{client?.correo}</small></section>;
  }
  return <div className="invoice-detail">
    <div className="invoice-detail-title"><strong>{item.folio}</strong><StatusBadge status={item.estado}/></div>
    <ol className="workflow-steps" aria-label="Flujo de la factura">{['BORRADOR','VALIDADA','TIMBRADA'].map((state,index) => <li key={state} className={item.estado === state ? 'current' : ''}><span>{index+1}</span>{({BORRADOR:'Borrador',VALIDADA:'Validada',TIMBRADA:'Timbrada'})[state]}</li>)}</ol>
    <div className="fiscal-parties">{party(item.emisor_id,'Emisor')}{party(item.receptor_id,'Receptor')}</div>
    <dl className="invoice-metadata"><dt>Factura ID</dt><dd>{item.factura_id}</dd><dt>Emisión</dt><dd>{dateLabel(item.fecha_emision)}</dd><dt>UUID de simulación</dt><dd className="break-anywhere">{item.uuid_sat || 'Aún no se ha timbrado'}</dd></dl>
    <h3 className="detail-section-title">Partidas</h3><div className="table-scroll"><table className="detail-table"><thead><tr><th>Servicio</th><th>Cant.</th><th>Unitario</th><th>Importe</th></tr></thead><tbody>{item.detalles.map(line => {
      const service = services.find(service => service.servicio_id === line.servicio_id);
      return <tr key={line.detalle_id}><td>{service?.descripcion || line.servicio_id}<small className="table-subtext">{service?.sku} · Clave SAT {service?.clave_sat}</small></td><td>{line.cantidad}</td><td>{money(line.precio_unitario)}</td><td>{money(line.importe)}</td></tr>;
    })}</tbody></table></div><InvoiceTotals summary={item} taxes={taxes}/>
    {item.estado === 'BORRADOR' && <div className="workflow-action"><p>Comprueba que emisor y receptor estén activos y que sus datos fiscales estén completos.</p><button className="button primary" onClick={() => run(() => onValidate(item.factura_id),'Datos fiscales validados en la simulación.')}>Validar datos fiscales</button></div>}
    {['VALIDADA','TIMBRADA'].includes(item.estado) && <form className="workflow-action" onSubmit={event => { event.preventDefault(); run(() => onStamp(item.factura_id,key),'Timbrado simulado. UUID y eventos registrados.'); }}><label htmlFor="idempotency-key">Clave de solicitud</label><input id="idempotency-key" value={key} onChange={event => setKey(event.target.value)} required maxLength={160}/><p>Reutiliza la misma clave al reintentar. La respuesta se conserva durante 48 horas.</p><button type="submit" className="button primary">{item.estado === 'TIMBRADA' ? 'Repetir solicitud' : 'Simular timbrado'}</button></form>}
    {message && <p className="form-success" role="status">{message}</p>}{error && <p className="form-error" role="alert">{error}</p>}
    {item.estado !== 'CANCELADA' && <div className="cancel-invoice">{!cancelOpen ? <button className="text-button danger-text" onClick={() => setCancelOpen(true)}>Cancelar factura…</button> : <form onSubmit={event => { event.preventDefault(); const result = onCancelInvoice(item.factura_id,reason); if (!result.ok) setError(result.error); else { setCancelOpen(false); setMessage('Factura cancelada en la simulación. El historial se conserva.'); setError(''); } }}><label htmlFor="cancel-reason">Motivo de cancelación</label><textarea id="cancel-reason" value={reason} onChange={event => setReason(event.target.value)} required rows={2}/><p className="field-note">La factura quedará cancelada y sus partidas permanecerán en el historial.</p><div className="modal-actions"><button type="button" className="button secondary" onClick={() => setCancelOpen(false)}>Volver</button><button className="button destructive" type="submit">Confirmar cancelación</button></div></form>}</div>}
    <h3 className="detail-section-title">Historial de eventos</h3><InvoiceTimeline events={events.filter(event => event.factura_id === item.factura_id)}/>
    <button className="button secondary full-width" onClick={onClose}>Cerrar detalle</button>
  </div>;
}
