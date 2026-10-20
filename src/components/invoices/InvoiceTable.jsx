import Icon from '../ui/Icon.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import { money, dateLabel } from '../../utils/format.js';
export default function InvoiceTable({ rows, clients, onOpen, onClear }) {
  return <div className="table-scroll"><table className="invoice-table"><thead><tr><th>Folio / Emisión</th><th>Receptor</th><th>Total</th><th>Estado</th><th><span className="sr-only">Detalle</span></th></tr></thead><tbody>{rows.map(invoice => {
    const receiver = clients.find(client => client.cliente_id === invoice.receptor_id);
    return <tr key={invoice.factura_id}><td><button className="invoice-link" onClick={() => onOpen(invoice)}>{invoice.folio}</button><small className="table-subtext">{dateLabel(invoice.fecha_emision)}</small></td><td><strong>{receiver?.razon_social || invoice.receptor_id}</strong><small className="table-subtext">{receiver?.rfc}</small></td><td className="amount-cell">{money(invoice.total)}<small>MXN</small></td><td><StatusBadge status={invoice.estado}/></td><td><button className="icon-button" aria-label={'Ver ' + invoice.folio} onClick={() => onOpen(invoice)}><Icon name="arrow" size={17}/></button></td></tr>;
  })}</tbody></table>{!rows.length && <EmptyState title="No hay facturas que coincidan" description="Cambia el folio, RFC o estado de la búsqueda.">{onClear && <button className="button secondary" onClick={onClear}>Limpiar filtros</button>}</EmptyState>}</div>;
}
