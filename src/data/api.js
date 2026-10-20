// Cliente de datos del frontend. Habla SOLO con el BFF del mismo origen
// (`/api/...`); nunca con AWS directamente. El BFF valida, sanea y reenvía.
//
// Recursos disponibles:
//   * idempotencia (facturacion_idempotencia)
//   * eventos      (log_eventos_facturacion)

const BASE = "/api";
const DEFAULT_TIMEOUT = 20000;

async function request(method, path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);
  try {
    const response = await fetch(BASE + path, {
      method,
      headers:
        body != null ? { "Content-Type": "application/json" } : undefined,
      body: body != null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: "same-origin",
    });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!response.ok) {
      throw new Error(
        (data && data.error) || `Error del servicio (${response.status}).`,
      );
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError")
      throw new Error("El servicio tardó demasiado en responder.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  estado: () => request("GET", "/estado"),
  post: (tabla, row) => request("POST", `/${tabla}`, row),
  put: (tabla, row) => request("PUT", `/${tabla}`, row),
};

const compact = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));

// --- Lectura: DynamoDB -> estado del frontend -------------------------------
export function assembleNoSql(grouped = {}) {
  const eventos = grouped.eventos || [];
  const events = eventos.flatMap((item) =>
    (Array.isArray(item.eventos) ? item.eventos : []).map((e) => ({
      factura_id: item.factura_id,
      ...e,
    })),
  );
  return { events, idempotency: grouped.idempotencia || [] };
}

// Mezcla lo que haya en DynamoDB sobre el estado local (sin duplicar).
export function mergeNoSql(base, grouped) {
  const { events, idempotency } = assembleNoSql(grouped);
  const evKey = (e) => `${e.factura_id}|${e.timestamp}`;
  const haveEvents = new Set(base.events.map(evKey));
  const mergedEvents = [...base.events];
  for (const e of events) if (!haveEvents.has(evKey(e))) mergedEvents.push(e);

  const haveKeys = new Set(base.idempotency.map((r) => r.idempotency_key));
  const mergedIdem = [...base.idempotency];
  for (const r of idempotency)
    if (!haveKeys.has(r.idempotency_key)) mergedIdem.push(r);

  return { ...base, events: mergedEvents, idempotency: mergedIdem };
}

// --- Escritura: persiste SOLO lo nuevo en DynamoDB --------------------------
const eventosRow = (factura_id, events) => ({
  factura_id,
  eventos: events.map((e) =>
    compact({
      timestamp: e.timestamp,
      evento: e.evento,
      detalle: e.detalle,
      simulado: e.simulado,
    }),
  ),
});
const idemRow = (r) =>
  compact({
    idempotency_key: r.idempotency_key,
    status: r.status,
    factura_id: r.factura_id,
    response_payload: r.response_payload,
    created_at: r.created_at,
    ttl: r.ttl,
  });

const groupEvents = (state) => {
  const map = {};
  for (const e of state.events) (map[e.factura_id] ??= []).push(e);
  return map;
};

export async function syncNoSql(prev, next) {
  const errors = [];
  // Eventos: por cada factura cuya bitácora cambió, se reescribe el ítem.
  const prevGroups = groupEvents(prev);
  const nextGroups = groupEvents(next);
  for (const facturaId of Object.keys(nextGroups)) {
    if (
      JSON.stringify(prevGroups[facturaId] || []) !==
      JSON.stringify(nextGroups[facturaId])
    ) {
      try {
        await api.put("eventos", eventosRow(facturaId, nextGroups[facturaId]));
      } catch (error) {
        errors.push(`eventos: ${error.message}`);
      }
    }
  }
  // Idempotencia: solo las claves nuevas.
  const prevKeys = new Set(prev.idempotency.map((r) => r.idempotency_key));
  for (const r of next.idempotency) {
    if (!prevKeys.has(r.idempotency_key)) {
      try {
        await api.post("idempotencia", idemRow(r));
      } catch (error) {
        errors.push(`idempotencia: ${error.message}`);
      }
    }
  }
  return { errors };
}
