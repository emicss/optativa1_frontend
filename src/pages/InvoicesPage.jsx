import { useState } from 'react';
import SearchField from '../components/ui/SearchField.jsx';
import FilterTabs from '../components/ui/FilterTabs.jsx';
import InvoiceTable from '../components/invoices/InvoiceTable.jsx';
const statuses = [{value:'Todas',label:'Todas'},{value:'BORRADOR',label:'Borradores'},{value:'VALIDADA',label:'Validadas'},{value:'TIMBRADA',label:'Timbradas'},{value:'CANCELADA',label:'Canceladas'}];
export default function InvoicesPage({ invoices, clients, initialClient = '', initialFilter = 'Todas', onOpenInvoice }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(initialFilter);
  const [clientId, setClientId] = useState(initialClient);
  const client = clients.find(item => item.cliente_id === clientId);
  const filtered = invoices.filter(invoice => {
    const parties = clients.filter(item => [invoice.emisor_id,invoice.receptor_id].includes(item.cliente_id));
    const text = [invoice.folio,invoice.uuid_sat,...parties.flatMap(item => [item.rfc,item.razon_social])].join(' ').toLocaleLowerCase();
    return (filter === 'Todas' || invoice.estado === filter) && (!clientId || parties.some(item => item.cliente_id === clientId)) && text.includes(query.trim().toLocaleLowerCase());
  });
  function clear() { setQuery(''); setFilter('Todas'); setClientId(''); }
  return <section className="documents-panel">
    <div className="panel-toolbar"><div><h2>Registro de facturas <span className="count-pill">{invoices.length}</span></h2><span>Encabezado, partidas, impuestos y estado de emisión.</span></div><SearchField value={query} onChange={setQuery} placeholder="Buscar folio, RFC o razón social…"/></div>
    {client && <div className="context-filter">Cliente: {client.razon_social}<button className="text-button" onClick={() => setClientId('')}>Quitar filtro</button></div>}
    <FilterTabs label="Estado de factura" options={statuses.map(status => ({...status,count:status.value === 'Todas' ? invoices.length : invoices.filter(invoice => invoice.estado === status.value).length}))} value={filter} onChange={setFilter}/>
    <InvoiceTable rows={filtered} clients={clients} onOpen={onOpenInvoice} onClear={clear}/>
    <div className="panel-footer"><span>{filtered.length} resultados</span><span>MXN · TOTAL CON IMPUESTOS</span></div>
  </section>;
}
