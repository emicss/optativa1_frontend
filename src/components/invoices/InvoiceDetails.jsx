import { useCallback, useState } from "react";
import StatusBadge from "../ui/StatusBadge.jsx";
import Icon from "../ui/Icon.jsx";
import Spinner from "../ui/Spinner.jsx";
import useApi from "../../hooks/useApi.js";
import { getInvoiceTimbrado } from "../../api/invoices.js";
import { money, dateLabel } from "../../utils/format.js";
import { useToast } from "../../context/ToastContext.jsx";

export default function InvoiceDetails({ item, onClose }) {
  const toast = useToast();
  const folio = item.folio || item.id_factura || item.id;
  const fetcher = useCallback(() => getInvoiceTimbrado(folio), [folio]);
  const { data, loading, error } = useApi(fetcher, [folio]);
  const [copied, setCopied] = useState(false);

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopied(true);
      toast.success("Comprobante CFDI copiado al portapapeles.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar el comprobante.");
    }
  }

  return (
    <div className="invoice-detail">
      <div className="invoice-detail-title">
        <span>{folio}</span>
        <StatusBadge status={item.estado} />
      </div>
      <div className="detail-dates">
        <div>
          <small>Cliente</small>
          <strong>{item.cliente || item.nombre_cliente}</strong>
        </div>
        <div>
          <small>Fecha de emisión</small>
          <strong>{dateLabel(item.fecha_emision || item.fecha)}</strong>
        </div>
      </div>
      <div className="total-summary">
        <p>
          <span>Subtotal</span>
          <strong>{money(item.subtotal || 0)}</strong>
        </p>
        <p>
          <span>IVA (16%)</span>
          <strong>{money(item.iva || 0)}</strong>
        </p>
        {item.descuento != null && (
          <p>
            <span>Descuento por nivel de cliente</span>
            <strong>-{money(item.descuento || 0)}</strong>
          </p>
        )}
        <p className="grand-total">
          <span>Total</span>
          <strong>
            {money(item.total || 0)} <small>MXN</small>
          </strong>
        </p>
        <p>
          <span>Saldo pendiente</span>
          <strong>{money(item.saldo ?? 0)}</strong>
        </p>
      </div>

      <div className="line-label">
        Comprobante timbrado (CFDI 4.0 JSON) <small>SP 8</small>
      </div>
      {loading && <Spinner label="Consultando GET /facturas/{id}/timbrado…" />}
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      {!loading && !error && (
        <div className="json-viewer">
          <button
            className="icon-button copy-json"
            aria-label="Copiar JSON"
            onClick={copyJson}
          >
            <Icon name={copied ? "check" : "copy"} size={16} />
          </button>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
      )}

      <button className="button secondary full-width" onClick={onClose}>
        Volver a mis facturas
      </button>
    </div>
  );
}
