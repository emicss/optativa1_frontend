import { useState } from 'react';
import Icon from '../ui/Icon.jsx';
import InvoiceTotals from './InvoiceTotals.jsx';
import { money, todayLocal } from '../../utils/format.js';
import { calculateInvoice } from '../../utils/invoices.js';

export default function InvoiceForm({ clients, services, taxes, initialClient, initialService, onSave, onCancel }) {
  const issuers = clients.filter(client => client.tipo_persona === 'EMISOR' && client.activo);
  const receivers = clients.filter(client => client.tipo_persona === 'RECEPTOR' && client.activo);
  const [issuer, setIssuer] = useState(issuers.some(item => item.cliente_id === initialClient) ? initialClient : issuers[0]?.cliente_id || '');
  const [receiver, setReceiver] = useState(receivers.some(item => item.cliente_id === initialClient) ? initialClient : '');
  const [date, setDate] = useState(todayLocal);
  const [lines, setLines] = useState([{ key: 1, servicio_id: initialService || services[0]?.servicio_id || '', cantidad: '1' }]);
  const [taxIds, setTaxIds] = useState(taxes.filter(tax => tax.nombre === 'IVA' && tax.tipo === 'TRASLADO').map(tax => tax.impuesto_id));
  const [error, setError] = useState('');
  const details = lines.map(line => ({ servicio_id: line.servicio_id, cantidad: Number(line.cantidad), precio_unitario: services.find(service => service.servicio_id === line.servicio_id)?.precio_base ?? 0 }));
  let summary = null;
  try { summary = calculateInvoice(details, taxIds, taxes); } catch { /* El formulario permite completar una partida antes de calcular. */ }
  function update(key, field, value) { setLines(previous => previous.map(line => line.key === key ? { ...line, [field]: value } : line)); }
  function submit(event) {
    event.preventDefault();
    setError('');
    const result = onSave({ emisor_id: issuer, receptor_id: receiver, fecha_emision: date, detalles: details.map(({ servicio_id, cantidad }) => ({ servicio_id, cantidad })), impuesto_ids: taxIds });
    if (!result.ok) setError(result.error);
  }
  function partyDetails(id) {
    const client = clients.find(item => item.cliente_id === id);
    return client ? <p className="field-note">RFC {client.rfc} · Régimen {client.regimen_fiscal} · CP {client.codigo_postal}</p> : null;
  }
  return <form className="invoice-form" onSubmit={submit}>
    <p className="modal-description">Crea el encabezado y sus partidas. Después podrás validar los datos fiscales y simular el timbrado.</p>
    <div className="form-columns"><div><label htmlFor="invoice-issuer">Emisor</label><select id="invoice-issuer" value={issuer} onChange={event => setIssuer(event.target.value)} required><option value="">Selecciona un emisor</option>{issuers.map(client => <option key={client.cliente_id} value={client.cliente_id}>{client.razon_social}</option>)}</select>{partyDetails(issuer)}</div>
    <div><label htmlFor="invoice-receiver">Receptor</label><select id="invoice-receiver" value={receiver} onChange={event => setReceiver(event.target.value)} required><option value="">Selecciona un receptor</option>{receivers.map(client => <option key={client.cliente_id} value={client.cliente_id}>{client.razon_social}</option>)}</select>{partyDetails(receiver)}</div></div>
    <label htmlFor="invoice-date">Fecha de emisión</label><input id="invoice-date" type="date" value={date} onChange={event => setDate(event.target.value)} required/>
    <div className="line-label">Partidas <small>Precios del catálogo en MXN</small></div>
    <div className="invoice-edit-lines">{lines.map((line, index) => <div className="invoice-edit-line" key={line.key}>
      <div><label htmlFor={'line-service-' + line.key}>Servicio {index + 1}</label><select id={'line-service-' + line.key} required value={line.servicio_id} onChange={event => update(line.key, 'servicio_id', event.target.value)}>{services.map(service => <option key={service.servicio_id} value={service.servicio_id}>{service.sku} · {service.descripcion}</option>)}</select><span className="field-note">Unitario: {money(details[index].precio_unitario)}</span></div>
      <div><label htmlFor={'line-qty-' + line.key}>Cantidad {index + 1}</label><input id={'line-qty-' + line.key} type="number" min="0.001" step="0.001" required value={line.cantidad} onChange={event => update(line.key, 'cantidad', event.target.value)}/></div>
      <div className="line-amount"><span>Importe</span><strong>{money(details[index].cantidad * details[index].precio_unitario)}</strong></div>
      <button type="button" className="icon-button danger" disabled={lines.length === 1} aria-label={'Quitar partida ' + (index + 1)} onClick={() => setLines(previous => previous.filter(item => item.key !== line.key))}><Icon name="trash" size={17}/></button>
    </div>)}</div>
    <button type="button" className="text-button add-service" onClick={() => setLines(previous => [...previous, { key: Math.max(...previous.map(line => line.key)) + 1, servicio_id: services[0]?.servicio_id || '', cantidad: '1' }])}><Icon name="plus" size={16}/>Agregar partida</button>
    <fieldset className="tax-picker"><legend>Impuestos de la factura</legend><p className="field-note">Tasas de ejemplo. Selecciona los traslados y las retenciones de esta simulación.</p>{taxes.map(tax => <label className="tax-option" key={tax.impuesto_id}><input type="checkbox" checked={taxIds.includes(tax.impuesto_id)} onChange={event => setTaxIds(previous => event.target.checked ? [...previous, tax.impuesto_id] : previous.filter(id => id !== tax.impuesto_id))}/><span>{tax.nombre} · {(tax.tasa * 100).toLocaleString('es-MX')}%<small>{tax.tipo === 'RETENCION' ? 'Retención (resta)' : 'Traslado (suma)'}</small></span></label>)}</fieldset>
    {summary ? <InvoiceTotals summary={summary} taxes={taxes}/> : <p className="field-note">Completa las cantidades para calcular los importes.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onCancel}>Volver</button><button type="submit" className="button primary" disabled={!summary || !issuer || !receiver}>Crear borrador<Icon name="arrow" size={16}/></button></div>
  </form>;
}
