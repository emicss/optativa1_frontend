import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInvoice,
  applyBillingAction,
  createInitialBillingState,
} from '../src/utils/invoices.js';
import { assembleNoSql, mergeNoSql } from '../src/data/api.js';

test('calculateInvoice suma partidas y aplica IVA una sola vez', () => {
  const detalles = [
    { cantidad: 2, precio_unitario: 850 },
    { cantidad: 1, precio_unitario: 1600 },
  ];
  const taxes = [{ impuesto_id: 'IMP-IVA', tipo: 'TRASLADO', tasa: 0.16 }];
  const totals = calculateInvoice(detalles, ['IMP-IVA'], taxes);
  assert.equal(totals.subtotal, 3300);
  assert.equal(totals.total, 3828);
});

test('ADD_CLIENT agrega un cliente válido y rechaza RFC inválido', () => {
  const state = createInitialBillingState();
  const base = state.clients.length;
  const ok = applyBillingAction(state, {
    type: 'ADD_CLIENT',
    payload: {
      rfc: 'XAXX010101000', razon_social: 'Nuevo', regimen_fiscal: '601',
      codigo_postal: '01000', correo: 'n@ejemplo.com', tipo_persona: 'RECEPTOR',
    },
  });
  assert.ok(ok.result.ok);
  assert.equal(ok.state.clients.length, base + 1);

  const bad = applyBillingAction(state, {
    type: 'ADD_CLIENT',
    payload: { rfc: 'X', razon_social: 'Mal', regimen_fiscal: '601', codigo_postal: '01000', correo: 'n@ejemplo.com', tipo_persona: 'RECEPTOR' },
  });
  assert.equal(bad.result.ok, false);
});

test('assembleNoSql aplana la bitácora de eventos de DynamoDB', () => {
  const grouped = {
    idempotencia: [{ idempotency_key: 'demo-FAC-0001', status: 'COMPLETED', factura_id: 'FAC-0001' }],
    eventos: [
      {
        factura_id: 'FAC-0001',
        eventos: [
          { timestamp: '2026-10-01T15:00:00Z', evento: 'Borrador creado', simulado: true },
          { timestamp: '2026-10-01T15:00:01Z', evento: 'Timbrado simulado', simulado: true },
        ],
      },
    ],
  };
  const { events, idempotency } = assembleNoSql(grouped);
  assert.equal(events.length, 2);
  assert.equal(events[0].factura_id, 'FAC-0001');
  assert.equal(idempotency.length, 1);
});

test('mergeNoSql combina lo de DynamoDB con el estado local sin duplicar', () => {
  const base = {
    events: [{ factura_id: 'FAC-0001', timestamp: 't1', evento: 'local', simulado: true }],
    idempotency: [{ idempotency_key: 'k-local' }],
    clients: [{ cliente_id: 'CLI-001' }],
  };
  const grouped = {
    idempotencia: [{ idempotency_key: 'k-local' }, { idempotency_key: 'k-remoto' }],
    eventos: [{ factura_id: 'FAC-0001', eventos: [{ timestamp: 't1', evento: 'local', simulado: true }, { timestamp: 't2', evento: 'remoto', simulado: true }] }],
  };
  const merged = mergeNoSql(base, grouped);
  assert.equal(merged.events.length, 2); // t1 no se duplica, t2 se agrega
  assert.equal(merged.idempotency.length, 2); // k-local no se duplica, k-remoto se agrega
  assert.equal(merged.clients.length, 1); // lo local (SQL) se conserva
});
