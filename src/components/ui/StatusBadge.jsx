const statusClass = (value) =>
  ({
    PAGADA: "paid",
    PARCIAL: "pending",
    PENDIENTE: "overdue",
    CANCELADA: "draft",
    EXITOSO: "paid",
    FALLIDO: "overdue",
    CANCELADO: "draft",
  })[value] || "pending";
export default function StatusBadge({ status }) {
  return (
    <span className={"status-badge " + statusClass(status)}>
      <span />
      {status}
    </span>
  );
}
