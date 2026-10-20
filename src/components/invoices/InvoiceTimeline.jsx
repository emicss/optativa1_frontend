import { timestampLabel } from '../../utils/format.js';
export default function InvoiceTimeline({ events }) {
  const ordered = [...events].sort((a,b) => a.timestamp.localeCompare(b.timestamp));
  return ordered.length ? <ol className="event-timeline">{ordered.map((event,index) => <li key={event.timestamp + index}><span className="event-dot"/><div><strong>{event.evento}</strong><time dateTime={event.timestamp}>{timestampLabel(event.timestamp)}</time>{event.detalle && <p>{typeof event.detalle === 'string' ? event.detalle : JSON.stringify(event.detalle)}</p>}</div></li>)}</ol> : <p className="field-note">Todavía no hay eventos registrados.</p>;
}
