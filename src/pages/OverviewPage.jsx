import { useCallback, useEffect, useState } from "react";
import MetricCard from "../components/ui/MetricCard.jsx";
import Icon from "../components/ui/Icon.jsx";
import InvoiceTable from "../components/invoices/InvoiceTable.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import useApi from "../hooks/useApi.js";
import { listInvoices } from "../api/invoices.js";
import { health } from "../api/auth.js";
import { useCart } from "../context/CartContext.jsx";
import { money } from "../utils/format.js";

export default function OverviewPage({ onNavigate, onOpenInvoice }) {
  const fetcher = useCallback(() => listInvoices(), []);
  const { data, loading } = useApi(fetcher, []);
  const invoices = Array.isArray(data) ? data : data?.items || [];
  const { count: cartCount } = useCart();
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    health()
      .then(() => active && setApiStatus("ok"))
      .catch(() => active && setApiStatus("down"));
    return () => {
      active = false;
    };
  }, []);

  const paid = invoices.filter((item) => item.estado === "PAGADA");
  const outstanding = invoices.filter((item) =>
    ["PENDIENTE", "PARCIAL"].includes(item.estado),
  );
  const total = (item) => item.total || 0;
  const issued = invoices;
  if (loading) return <Spinner label="Consultando el estado del sistema…" />;
  return (
    <>
      <div className="overview-stats">
        {[
          [
            "Total facturado",
            money(issued.reduce((sum, item) => sum + total(item), 0)),
            "file",
            "sage",
            issued.length + " facturas emitidas",
          ],
          [
            "Cobrado",
            money(paid.reduce((sum, item) => sum + total(item), 0)),
            "check",
            "sage",
            paid.length + " facturas pagadas",
          ],
          [
            "Por cobrar",
            money(outstanding.reduce((sum, item) => sum + total(item), 0)),
            "file",
            "sand",
            outstanding.length + " facturas por cobrar",
          ],
          [
            "API Gateway",
            apiStatus === "ok" ? "OK" : apiStatus === "down" ? "CAÍDA" : "…",
            "shield",
            apiStatus === "ok" ? "sage" : "sand",
            "RDS · DynamoDB · Lambda",
          ],
          [
            "Carrito",
            String(cartCount).padStart(2, "0"),
            "cart",
            "lilac",
            "Elementos en tu carrito temporal",
          ],
        ].map(([label, value, icon, color, note]) => (
          <MetricCard
            key={label}
            label={label}
            value={value}
            icon={icon}
            color={color}
            note={note}
          />
        ))}
      </div>
      <div className="overview-grid">
        <section className="documents-panel recent-panel">
          <div className="panel-toolbar">
            <div>
              <h2>Facturas recientes</h2>
              <span>Los últimos movimientos de tu negocio</span>
            </div>
            <button
              className="text-button"
              onClick={() => onNavigate("facturas")}
            >
              Ver todas <Icon name="arrow" size={15} />
            </button>
          </div>
          <InvoiceTable
            rows={invoices.slice(0, 5)}
            onOpen={onOpenInvoice}
            onPay={() => onNavigate("facturas")}
            onCancel={() => onNavigate("facturas")}
          />
          <div className="panel-footer">
            <span>
              Mostrando {Math.min(invoices.length, 5)} de {invoices.length}{" "}
              facturas
            </span>
            <span>IMPORTES EN MXN</span>
          </div>
        </section>
        <div className="overview-side">
          <section className="collection-health">
            <span className="eyebrow">EL PULSO DE TU NEGOCIO</span>
            <h2>
              Cada cobro,
              <br />
              un paso adelante.
            </h2>
            <div
              className="collection-ring"
              style={{
                "--progress":
                  (issued.length ? (paid.length / issued.length) * 100 : 0) +
                  "%",
              }}
            >
              <div>
                <strong>
                  {issued.length
                    ? Math.round((paid.length / issued.length) * 100)
                    : 0}
                  <small>%</small>
                </strong>
                <span>facturas pagadas</span>
              </div>
            </div>
            <div className="health-legend">
              <span>
                <i></i>Pagadas <strong>{paid.length}</strong>
              </span>
              <span>
                <i></i>Por cobrar <strong>{outstanding.length}</strong>
              </span>
            </div>
          </section>
          <section className="attention-card">
            <span className="attention-mark">!</span>
            <div>
              <h3>
                {outstanding.length} factura
                {outstanding.length !== 1 ? "s" : ""} por cobrar
              </h3>
              <p>Facturas con saldo pendiente o pago parcial.</p>
              <button
                className="text-button"
                onClick={() =>
                  onNavigate("facturas", {
                    filter: "PENDIENTE",
                  })
                }
              >
                Revisar pendientes <Icon name="arrow" size={14} />
              </button>
            </div>
          </section>
        </div>
      </div>
      <section className="quick-services">
        <div>
          <span className="eyebrow">TU CATÁLOGO, A UN CLIC</span>
          <h2>Consulta el catálogo técnico completo.</h2>
          <p>50 características por servicio, agrupadas en 5 categorías.</p>
        </div>
        <button
          className="button secondary"
          onClick={() => onNavigate("servicios")}
        >
          Ir al catálogo <Icon name="arrow" size={15} />
        </button>
      </section>
    </>
  );
}
