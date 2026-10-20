const statuses = {
  BORRADOR: { label: "Borrador", className: "draft" },
  VALIDADA: { label: "Validada", className: "pending" },
  TIMBRADA: { label: "Timbrada", className: "paid" },
  CANCELADA: { label: "Cancelada", className: "overdue" },
};
export default function StatusBadge({ status }) {
  const { label, className } = statuses[status] ?? {
    label: status,
    className: "draft",
  };
  return (
    <span className={"status-badge " + className}>
      <span />
      {label}
    </span>
  );
}
