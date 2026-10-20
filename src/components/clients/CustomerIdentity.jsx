export default function CustomerIdentity({ client, subtitle }) {
  const name = client?.razon_social || "Cliente no disponible";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div className="customer-cell">
      <span className="customer-avatar sage" aria-hidden="true">
        {initials}
      </span>
      <div>
        <strong>{name}</strong>
        <small>{subtitle ?? client?.rfc ?? ""}</small>
      </div>
    </div>
  );
}
