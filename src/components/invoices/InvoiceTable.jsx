import Icon from "../ui/Icon.jsx";
import StatusBadge from "../ui/StatusBadge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { money, dateLabel } from "../../utils/format.js";
export default function InvoiceTable({
  rows,
  onOpen,
  onPay,
  onCancel,
  onClear,
}) {
  const { can } = useAuth();
  return (
    <div className="table-scroll">
      <table className="invoice-table">
        <thead>
          <tr>
            <th>FOLIO / CLIENTE</th>
            <th>FECHA</th>
            <th>TOTAL</th>
            <th>SALDO</th>
            <th>ESTADO</th>
            <th>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const folio = item.folio || item.id_factura || item.id;
            return (
              <tr key={folio}>
                <td>
                  <div className="identity-cell">
                    <strong>{folio}</strong>
                    <small>{item.cliente || item.nombre_cliente}</small>
                  </div>
                </td>
                <td>{dateLabel(item.fecha_emision || item.fecha)}</td>
                <td className="amount-cell">
                  {money(item.total || 0)}
                  <small>MXN</small>
                </td>
                <td className="mono">{money(item.saldo ?? 0)}</td>
                <td>
                  <StatusBadge status={item.estado} />
                </td>
                <td className="row-actions">
                  <button
                    className="icon-button"
                    aria-label={"Ver timbrado " + folio}
                    title="Ver timbrado CFDI"
                    onClick={() => onOpen(item)}
                  >
                    <Icon name="file" size={16} />
                  </button>
                  {can("REGISTER_PAYMENT") && item.estado !== "PAGADA" && (
                    <button
                      className="icon-button"
                      aria-label={"Registrar pago " + folio}
                      title="Registrar pago"
                      onClick={() => onPay(item)}
                    >
                      <Icon name="check" size={16} />
                    </button>
                  )}
                  {can("CANCEL_INVOICE") && item.estado !== "CANCELADA" && (
                    <button
                      className="icon-button danger"
                      aria-label={"Cancelar " + folio}
                      title="Cancelar factura"
                      onClick={() => onCancel(item)}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty-state">
          <Icon name="search" size={30} />
          <h3>No encontramos facturas</h3>
          <p>Intenta con otro cliente, folio o estado.</p>
          {onClear && (
            <button className="button secondary" onClick={onClear}>
              Limpiar filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
}
