import { money } from '../../utils/format.js';
export default function InvoiceTotals({ summary, taxes }) {
  return <div className="total-summary">
    <p><span>Subtotal</span><strong>{money(summary.subtotal)}</strong></p>
    {summary.impuestos.map(row => {
      const tax = taxes.find(item => item.impuesto_id === row.impuesto_id);
      return <p key={row.impuesto_id}><span>{tax?.nombre || row.impuesto_id} · {row.tipo === 'RETENCION' ? 'Retención' : 'Traslado'}{tax ? ` (${(tax.tasa * 100).toLocaleString('es-MX')}%)` : ''}</span><strong>{row.tipo === 'RETENCION' ? '−' : '+'}{money(row.monto_retenido_o_trasladado)}</strong></p>;
    })}
    <p className="grand-total"><span>Total</span><strong>{money(summary.total)} <small>MXN</small></strong></p>
  </div>;
}
