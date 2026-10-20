import CustomerIdentity from "./CustomerIdentity.jsx";

export default function ClientDetails({
  item,
  invoices,
  onViewInvoices,
  onCreate,
}) {
  const related = invoices.filter((invoice) =>
    [invoice.emisor_id, invoice.receptor_id].some(
      (id) => String(id) === String(item.cliente_id),
    ),
  );
  return (
    <div className="catalog-detail">
      <CustomerIdentity client={item} subtitle={item.rfc} />
      <dl className="catalog-definition">
        <dt>Tipo de cliente</dt>
        <dd>{item.tipo_persona === "EMISOR" ? "Emisor" : "Receptor"}</dd>
        <dt>Estado</dt>
        <dd>{item.activo ? "Activo" : "Inactivo"}</dd>
        <dt>Régimen fiscal</dt>
        <dd>{item.regimen_fiscal}</dd>
        <dt>Código postal</dt>
        <dd>{item.codigo_postal}</dd>
        <dt>Correo</dt>
        <dd>{item.correo}</dd>
        <dt>Fecha de registro</dt>
        <dd>{String(item.fecha_registro).slice(0, 10)}</dd>
        <dt>Facturas relacionadas</dt>
        <dd>{related.length}</dd>
      </dl>
      <div className="modal-actions">
        <button
          className="button secondary"
          onClick={() => onViewInvoices(item.cliente_id)}
        >
          Ver facturas
        </button>
        {item.tipo_persona === "RECEPTOR" && (
          <button
            className="button primary"
            disabled={!item.activo}
            onClick={() => onCreate({ client: item.cliente_id })}
          >
            Nueva factura
          </button>
        )}
      </div>
    </div>
  );
}
