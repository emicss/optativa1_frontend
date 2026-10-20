import { clients, services, characteristics, serviceCharacteristics, taxes, seedInvoices } from '../data/demo.js';

export const BILLING_STORAGE_VERSION = 2;
export const IDEMPOTENCY_TTL_SECONDS = 48 * 60 * 60;
const STATES = ['BORRADOR', 'VALIDADA', 'TIMBRADA', 'CANCELADA'];
export const roundMoney = value => Math.round((Number(value) + Number.EPSILON * Math.abs(Number(value))) * 100) / 100;
const invalid = error => ({ ok: false, error });
const textValue = value => String(value ?? '').trim();
function numberValue(value, label) {
  if ((typeof value !== 'number' && typeof value !== 'string') || textValue(value) === '' || !Number.isFinite(Number(value))) {
    throw new Error(`${label} debe ser un número válido.`);
  }
  return Number(value);
}
function moneyCents(value, label) {
  const amount = numberValue(value, label);
  const cents = Math.round((amount + Number.EPSILON * Math.abs(amount)) * 100);
  if (amount < 0 || !Number.isSafeInteger(cents)) throw new Error(`${label} debe ser un importe positivo o cero dentro del rango permitido.`);
  return cents;
}
function quantityValue(value) {
  const quantity = numberValue(value, 'La cantidad');
  if (quantity <= 0 || quantity > 1000000 || Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 0.000001) {
    throw new Error('La cantidad debe ser mayor que cero, de hasta 1,000,000 y con máximo 3 decimales.');
  }
  return quantity;
}
function detailAmount(detail) {
  const quantity = quantityValue(detail.cantidad);
  const price = moneyCents(detail.precio_unitario, 'El precio unitario');
  const amount = Math.round(price * quantity);
  if (!Number.isSafeInteger(amount)) throw new Error('El importe de la partida supera el rango permitido.');
  return amount;
}

// Las tasas son ejemplos de laboratorio; los precios de las partidas son una instantánea.
export function calculateInvoice(detalles, impuestoIds, taxCatalog = taxes) {
  if (!Array.isArray(detalles) || !detalles.length) throw new Error('Agrega al menos una partida.');
  if (!Array.isArray(impuestoIds)) throw new Error('Selecciona impuestos válidos.');
  if (new Set(impuestoIds).size !== impuestoIds.length) throw new Error('Un impuesto no puede aplicarse dos veces.');
  const subtotalCents = detalles.reduce((sum, detail) => sum + detailAmount(detail), 0);
  if (!Number.isSafeInteger(subtotalCents)) throw new Error('El subtotal supera el rango permitido.');
  const impuestos = impuestoIds.map(id => {
    const item = taxCatalog.find(tax => tax.impuesto_id === id);
    if (!item || !['TRASLADO', 'RETENCION'].includes(item.tipo) || !Number.isFinite(item.tasa) || item.tasa < 0 || item.tasa > 1) {
      throw new Error('Uno de los impuestos seleccionados no existe o tiene una tasa inválida.');
    }
    return { impuesto_id: item.impuesto_id, monto_retenido_o_trasladado: Math.round(subtotalCents * item.tasa) / 100, tipo: item.tipo };
  });
  const totalCents = impuestos.reduce((sum, tax) => sum + (tax.tipo === 'RETENCION' ? -1 : 1) * Math.round(tax.monto_retenido_o_trasladado * 100), subtotalCents);
  if (totalCents < 0 || !Number.isSafeInteger(totalCents)) throw new Error('Los impuestos producen un total fuera del rango permitido.');
  return { subtotal: subtotalCents / 100, total: totalCents / 100, impuestos };
}

export function validateClient(payload, clientCatalog = []) {
  const client = {
    rfc: textValue(payload?.rfc).toUpperCase(),
    razon_social: textValue(payload?.razon_social),
    regimen_fiscal: textValue(payload?.regimen_fiscal),
    codigo_postal: textValue(payload?.codigo_postal),
    correo: textValue(payload?.correo).toLowerCase(),
    tipo_persona: payload?.tipo_persona,
    activo: payload?.activo ?? true,
  };
  if (!/^[A-ZÑ&0-9]{12,13}$/.test(client.rfc)) return invalid('El RFC debe contener 12 o 13 caracteres alfanuméricos.');
  if (clientCatalog.some(item => item.rfc.toUpperCase() === client.rfc)) return invalid('Ya existe un cliente con ese RFC.');
  if (!client.razon_social) return invalid('La razón social es obligatoria.');
  if (!/^\d{3}$/.test(client.regimen_fiscal)) return invalid('Indica un régimen fiscal de 3 dígitos.');
  if (!/^\d{5}$/.test(client.codigo_postal)) return invalid('El código postal debe contener 5 dígitos.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.correo)) return invalid('Indica un correo válido.');
  if (!['EMISOR', 'RECEPTOR'].includes(client.tipo_persona)) return invalid('Selecciona emisor o receptor.');
  if (typeof client.activo !== 'boolean') return invalid('El estado activo debe ser verdadero o falso.');
  return { ok: true, client };
}
export function validateFiscalParties(emisorId, receptorId, clientCatalog = clients) {
  const emisor = clientCatalog.find(client => client.cliente_id === emisorId);
  const receptor = clientCatalog.find(client => client.cliente_id === receptorId);
  if (!emisor || emisor.tipo_persona !== 'EMISOR') return invalid('Selecciona un emisor registrado.');
  if (!receptor || receptor.tipo_persona !== 'RECEPTOR') return invalid('Selecciona un receptor registrado.');
  if (!emisor.activo || !receptor.activo) return invalid('El emisor y el receptor deben estar activos.');
  if (emisorId === receptorId) return invalid('El emisor y el receptor deben ser distintos.');
  for (const client of [emisor, receptor]) {
    const check = validateClient(client, []);
    if (!check.ok) return invalid(`${client.razon_social}: ${check.error}`);
  }
  return { ok: true, emisor, receptor };
}
function nextId(items, field, prefix) {
  const number = Math.max(0, ...items.map(item => Number(item[field]?.split('-').pop()) || 0)) + 1;
  return `${prefix}-${String(number).padStart(prefix === 'FAC' ? 4 : 3, '0')}`;
}
function addEvents(events, facturaId, entries, now) {
  const latestTime = Math.max(0, ...events.filter(event => event.factura_id === facturaId).map(event => Date.parse(event.timestamp)));
  const startTime = Math.max(now, latestTime + 1);
  return [...events, ...entries.map(([evento, detalle], index) => ({ factura_id: facturaId, timestamp: new Date(startTime + index).toISOString(), evento, detalle, simulado: true }))];
}
const stampEvents = [
  ['Timbrado simulado', 'Se generó un identificador de timbrado. No se contactó al SAT.'],
  ['PDF simulado', 'Paso de generación representado en la bitácora; no se generó un archivo.'],
  ['Almacenamiento simulado', 'Paso de envío a S3 representado en la bitácora; no se subió ningún archivo.'],
  ['Correo simulado', 'Paso de entrega representado en la bitácora; no se envió ningún correo.'],
];

export function createInitialBillingState(now = Date.now()) {
  const state = structuredClone({
    version: BILLING_STORAGE_VERSION, clients, services, characteristics,
    serviceCharacteristics, taxes, invoices: seedInvoices, events: [], idempotency: [],
  });
  state.invoices.forEach(invoice => {
    const baseTime = Date.parse(`${invoice.fecha_emision}T15:00:00Z`);
    state.events = addEvents(state.events, invoice.factura_id, [['Borrador creado', 'Comprobante registrado en borrador.']], baseTime);
    if (invoice.estado !== 'BORRADOR') {
      state.events = addEvents(state.events, invoice.factura_id, [['Validación exitosa', 'Se revisaron RFC, roles y estado activo de los clientes.']], baseTime + 1000);
    }
    if (invoice.uuid_sat) {
      state.events = addEvents(state.events, invoice.factura_id, stampEvents, baseTime + 2000);
      const responseInvoice = { ...structuredClone(invoice), estado: 'TIMBRADA' };
      state.idempotency.push({
        idempotency_key: `idem-${invoice.factura_id}`, status: 'COMPLETED', factura_id: invoice.factura_id,
        response_payload: { ok: true, invoice: responseInvoice, simulado: true },
        created_at: new Date(now).toISOString(), ttl: Math.floor(now / 1000) + IDEMPOTENCY_TTL_SECONDS,
      });
    }
    if (invoice.estado === 'CANCELADA') {
      state.events = addEvents(state.events, invoice.factura_id, [['Factura cancelada', 'Cancelación por duplicidad de captura. No se registran movimientos de saldo.']], baseTime + 3000);
    }
  });
  return state;
}

function requireInvoice(state, id) {
  const invoice = state.invoices.find(item => item.factura_id === id);
  if (!invoice) throw new Error('La factura no existe.');
  return invoice;
}
function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}
function replaceInvoice(state, invoice, events) {
  return { ...state, invoices: state.invoices.map(item => item.factura_id === invoice.factura_id ? invoice : item), events };
}
function characteristicValue(characteristic, input) {
  if (characteristic.tipo_dato === 'NUMERO') return numberValue(input, 'El valor de la característica');
  if (characteristic.tipo_dato === 'BOOLEANO') {
    if (input === true || input === 'true') return true;
    if (input === false || input === 'false') return false;
    throw new Error('Selecciona sí o no para esta característica.');
  }
  const value = textValue(input);
  if (!value) throw new Error('El valor de la característica es obligatorio.');
  return value;
}

// Transacciones atómicas: los errores devuelven exactamente el estado original.
export function applyBillingAction(state, action, now = Date.now()) {
  const payload = action.payload ?? {};
  try {
    if (action.type === 'CREATE_INVOICE') {
      const parties = validateFiscalParties(payload.emisor_id, payload.receptor_id, state.clients);
      if (!parties.ok) throw new Error(parties.error);
      if (!validDate(payload.fecha_emision)) throw new Error('Indica una fecha de emisión válida.');
      if (!Array.isArray(payload.detalles) || !payload.detalles.length) throw new Error('Agrega al menos una partida.');
      const factura_id = nextId(state.invoices, 'factura_id', 'FAC');
      const detalles = payload.detalles.map((line, index) => {
        const service = state.services.find(item => item.servicio_id === line.servicio_id);
        if (!service) throw new Error('Una de las partidas usa un servicio que no existe.');
        const detail = {
          detalle_id: `${factura_id}-D${index + 1}`, factura_id, servicio_id: service.servicio_id,
          cantidad: quantityValue(line.cantidad), precio_unitario: moneyCents(service.precio_base, 'El precio del servicio') / 100,
        };
        return { ...detail, importe: detailAmount(detail) / 100 };
      });
      const totals = calculateInvoice(detalles, payload.impuesto_ids ?? [], state.taxes);
      const invoice = {
        factura_id, emisor_id: payload.emisor_id, receptor_id: payload.receptor_id,
        folio: `F-${payload.fecha_emision.slice(0, 4)}-${factura_id.split('-').pop()}`,
        fecha_emision: payload.fecha_emision, subtotal: totals.subtotal, total: totals.total,
        uuid_sat: null, estado: 'BORRADOR', detalles,
        impuestos: totals.impuestos.map(tax => ({ ...tax, factura_id })),
      };
      const events = addEvents(state.events, factura_id, [['Borrador creado', `${detalles.length} partidas guardadas con sus precios unitarios.`]], now);
      return { state: { ...state, invoices: [invoice, ...state.invoices], events }, result: { ok: true, invoice } };
    }
    if (action.type === 'VALIDATE_INVOICE') {
      const invoice = requireInvoice(state, payload.factura_id);
      if (invoice.estado !== 'BORRADOR') throw new Error('Solo se puede validar una factura en borrador.');
      const parties = validateFiscalParties(invoice.emisor_id, invoice.receptor_id, state.clients);
      if (!parties.ok) throw new Error(parties.error);
      const totals = calculateInvoice(invoice.detalles, invoice.impuestos.map(tax => tax.impuesto_id), state.taxes);
      if (invoice.detalles.some(detail => !state.services.some(service => service.servicio_id === detail.servicio_id))) throw new Error('Una partida usa un servicio que ya no existe.');
      const nextInvoice = { ...invoice, ...totals, impuestos: totals.impuestos.map(tax => ({ ...tax, factura_id: invoice.factura_id })), estado: 'VALIDADA' };
      const events = addEvents(state.events, invoice.factura_id, [['Validación exitosa', 'RFC con 12 o 13 caracteres, emisor y receptor activos, partidas y totales revisados. No se consultó al SAT.']], now);
      return { state: replaceInvoice(state, nextInvoice, events), result: { ok: true, invoice: nextInvoice } };
    }
    if (action.type === 'STAMP_INVOICE') {
      const key = textValue(payload.idempotency_key);
      if (!key || key.length > 128) throw new Error('Indica una clave de solicitud de 1 a 128 caracteres.');
      const current = state.idempotency.filter(record => record.ttl > Math.floor(now / 1000));
      const saved = current.find(record => record.idempotency_key === key);
      if (saved) {
        if (saved.factura_id !== payload.factura_id) throw new Error('Esta clave de solicitud ya está vinculada con otra factura.');
        if (saved.status !== 'COMPLETED') throw new Error('Esta solicitud sigue en proceso.');
        return { state: { ...state, idempotency: current }, result: { ...structuredClone(saved.response_payload), replayed: true } };
      }
      const invoice = requireInvoice(state, payload.factura_id);
      if (invoice.estado !== 'VALIDADA') throw new Error('La factura debe estar validada antes de simular el timbrado.');
      const parties = validateFiscalParties(invoice.emisor_id, invoice.receptor_id, state.clients);
      if (!parties.ok) throw new Error(parties.error);
      const suffix = `${invoice.factura_id.slice(4)}${Math.floor(now).toString(16)}`.slice(-12).padStart(12, '0');
      const nextInvoice = { ...invoice, estado: 'TIMBRADA', uuid_sat: `${invoice.factura_id.slice(4).padStart(8, '0')}-0000-4000-8000-${suffix}` };
      const result = { ok: true, invoice: nextInvoice, simulado: true };
      const record = {
        idempotency_key: key, status: 'COMPLETED', factura_id: invoice.factura_id,
        response_payload: structuredClone(result), created_at: new Date(now).toISOString(),
        ttl: Math.floor(now / 1000) + IDEMPOTENCY_TTL_SECONDS,
      };
      const events = addEvents(state.events, invoice.factura_id, stampEvents, now);
      return { state: { ...replaceInvoice(state, nextInvoice, events), idempotency: [...current, record] }, result };
    }
    if (action.type === 'CANCEL_INVOICE') {
      const invoice = requireInvoice(state, payload.factura_id);
      if (invoice.estado === 'CANCELADA') throw new Error('Esta factura ya está cancelada.');
      const reason = textValue(payload.reason);
      if (!reason) throw new Error('Indica el motivo de cancelación.');
      const nextInvoice = { ...invoice, estado: 'CANCELADA' };
      const events = addEvents(state.events, invoice.factura_id, [['Factura cancelada', `${reason} · No hay movimientos de saldo en este modelo.`]], now);
      return { state: replaceInvoice(state, nextInvoice, events), result: { ok: true, invoice: nextInvoice } };
    }
    if (action.type === 'ADD_CLIENT') {
      const checked = validateClient(payload, state.clients);
      if (!checked.ok) throw new Error(checked.error);
      const client = { ...checked.client, cliente_id: nextId(state.clients, 'cliente_id', 'CLI'), fecha_registro: new Date(now).toISOString() };
      return { state: { ...state, clients: [...state.clients, client] }, result: { ok: true, client } };
    }
    if (action.type === 'ADD_SERVICE') {
      const sku = textValue(payload.sku).toUpperCase();
      const descripcion = textValue(payload.descripcion);
      const clave_sat = textValue(payload.clave_sat);
      if (!sku || !descripcion) throw new Error('El SKU y la descripción son obligatorios.');
      if (state.services.some(service => service.sku.toUpperCase() === sku)) throw new Error('Ya existe un servicio con ese SKU.');
      if (!/^\d{8}$/.test(clave_sat)) throw new Error('La clave SAT debe tener 8 dígitos.');
      const service = { servicio_id: nextId(state.services, 'servicio_id', 'SRV'), sku, descripcion, precio_base: moneyCents(payload.precio_base, 'El precio base') / 100, clave_sat };
      return { state: { ...state, services: [...state.services, service] }, result: { ok: true, service } };
    }
    if (action.type === 'ASSIGN_CHARACTERISTIC') {
      if (!state.services.some(service => service.servicio_id === payload.servicio_id)) throw new Error('El servicio no existe.');
      const characteristic = state.characteristics.find(item => item.caracteristica_id === payload.caracteristica_id);
      if (!characteristic) throw new Error('La característica no existe.');
      const assignment = { servicio_id: payload.servicio_id, caracteristica_id: payload.caracteristica_id, valor_caracteristica: characteristicValue(characteristic, payload.valor_caracteristica) };
      const existing = state.serviceCharacteristics.filter(item => !(item.servicio_id === assignment.servicio_id && item.caracteristica_id === assignment.caracteristica_id));
      return { state: { ...state, serviceCharacteristics: [...existing, assignment] }, result: { ok: true, assignment } };
    }
    throw new Error('La operación no está disponible.');
  } catch (error) {
    return { state, result: invalid(error.message) };
  }
}

// Se descarta cualquier sesión del frontend antiguo o de estructura incompleta.
export function isBillingState(value) {
  try {
    if (value?.version !== BILLING_STORAGE_VERSION) return false;
    if (!['clients', 'services', 'characteristics', 'serviceCharacteristics', 'taxes', 'invoices', 'events', 'idempotency'].every(field => Array.isArray(value[field]))) return false;
    if (!value.clients.length || !value.services.length || !value.characteristics.length) return false;
    const unique = (items, field) => items.every(item => typeof item[field] === 'string' && item[field]) && new Set(items.map(item => item[field])).size === items.length;
    if (!unique(value.clients, 'cliente_id') || !unique(value.services, 'servicio_id') || !unique(value.characteristics, 'caracteristica_id') || !unique(value.invoices, 'factura_id') || !unique(value.taxes, 'impuesto_id')) return false;
    if (!value.clients.every(client => validateClient(client, value.clients.filter(other => other.cliente_id !== client.cliente_id)).ok)) return false;
    if (!value.services.every(service => service.sku && service.descripcion && /^\d{8}$/.test(service.clave_sat) && Number.isFinite(service.precio_base) && service.precio_base >= 0)) return false;
    if (!value.characteristics.every(item => item.nombre_caracteristica && ['TEXTO', 'NUMERO', 'BOOLEANO'].includes(item.tipo_dato))) return false;
    if (!value.taxes.every(tax => ['TRASLADO', 'RETENCION'].includes(tax.tipo) && Number.isFinite(tax.tasa) && tax.tasa >= 0 && tax.tasa <= 1)) return false;
    if (!value.serviceCharacteristics.every(item => value.services.some(service => service.servicio_id === item.servicio_id) && value.characteristics.some(characteristic => characteristic.caracteristica_id === item.caracteristica_id && typeof characteristicValue(characteristic, item.valor_caracteristica) === typeof item.valor_caracteristica))) return false;
    if (!value.invoices.every(invoice => {
      if (!STATES.includes(invoice.estado) || !validDate(invoice.fecha_emision) || !invoice.folio || !Array.isArray(invoice.impuestos)) return false;
      if (!value.clients.some(client => client.cliente_id === invoice.emisor_id && client.tipo_persona === 'EMISOR') || !value.clients.some(client => client.cliente_id === invoice.receptor_id && client.tipo_persona === 'RECEPTOR')) return false;
      if (invoice.estado === 'TIMBRADA' && !invoice.uuid_sat) return false;
      if (!Array.isArray(invoice.detalles) || !unique(invoice.detalles, 'detalle_id') || !invoice.detalles.every(detail => detail.factura_id === invoice.factura_id && value.services.some(service => service.servicio_id === detail.servicio_id) && detail.importe === detailAmount(detail) / 100)) return false;
      const totals = calculateInvoice(invoice.detalles, invoice.impuestos.map(tax => tax.impuesto_id), value.taxes);
      return totals.subtotal === invoice.subtotal && totals.total === invoice.total && invoice.impuestos.every((tax, index) => tax.factura_id === invoice.factura_id && tax.monto_retenido_o_trasladado === totals.impuestos[index].monto_retenido_o_trasladado && tax.tipo === totals.impuestos[index].tipo);
    })) return false;
    if (!value.events.every(event => value.invoices.some(invoice => invoice.factura_id === event.factura_id) && Number.isFinite(Date.parse(event.timestamp)) && typeof event.evento === 'string' && event.simulado === true)) return false;
    return unique(value.idempotency, 'idempotency_key') && value.idempotency.every(record => record.status === 'COMPLETED' && value.invoices.some(invoice => invoice.factura_id === record.factura_id) && Number.isFinite(Date.parse(record.created_at)) && Number.isInteger(record.ttl) && record.response_payload?.ok && record.response_payload.invoice?.factura_id === record.factura_id);
  } catch {
    return false;
  }
}
