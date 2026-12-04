import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission, ROLES } from "../src/utils/permissions.js";
import { createIdempotencyKey } from "../src/utils/idempotency.js";
import { money } from "../src/utils/format.js";

test("RBAC: solo ADMIN y CONTADOR pueden ajustar tarifas (SP10)", () => {
  assert.equal(hasPermission(ROLES.ADMIN, "CHANGE_TARIFA"), true);
  assert.equal(hasPermission(ROLES.CONTADOR, "CHANGE_TARIFA"), true);
  assert.equal(hasPermission(ROLES.OPERADOR, "CHANGE_TARIFA"), false);
  assert.equal(hasPermission(ROLES.CLIENTE, "CHANGE_TARIFA"), false);
});

test("RBAC: solo ADMIN puede registrar usuarios y asignar masivamente (SP9)", () => {
  assert.equal(hasPermission(ROLES.ADMIN, "REGISTER_USERS"), true);
  assert.equal(hasPermission(ROLES.CONTADOR, "REGISTER_USERS"), false);
  assert.equal(hasPermission(ROLES.ADMIN, "MASS_ASSIGN"), true);
  assert.equal(hasPermission(ROLES.OPERADOR, "MASS_ASSIGN"), false);
});

test("RBAC: ADMIN y OPERADOR pueden emitir facturas; CONTADOR y CLIENTE no", () => {
  assert.equal(hasPermission(ROLES.ADMIN, "EMIT_INVOICE"), true);
  assert.equal(hasPermission(ROLES.OPERADOR, "EMIT_INVOICE"), true);
  assert.equal(hasPermission(ROLES.CONTADOR, "EMIT_INVOICE"), false);
  assert.equal(hasPermission(ROLES.CLIENTE, "EMIT_INVOICE"), false);
});

test("RBAC: sin rol no hay permisos", () => {
  assert.equal(hasPermission(undefined, "VIEW_CATALOG"), false);
});

test("Idempotency-Key: genera un UUID v4 válido y único", () => {
  const a = createIdempotencyKey();
  const b = createIdempotencyKey();
  const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  assert.match(a, uuidV4);
  assert.notEqual(a, b);
});

test("format.money: formatea en pesos mexicanos", () => {
  assert.equal(money(1234.5), "$1,234.50");
});
