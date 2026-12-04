export const ROLES = {
  ADMIN: "ADMIN",
  CONTADOR: "CONTADOR",
  OPERADOR: "OPERADOR",
  CLIENTE: "CLIENTE",
};

/**
 * Matriz de permisos por rol, replicando la Matriz de Permisos por Rol
 * de las especificaciones (sección 2) y la columna "Auth Requerida" de
 * la Hoja de Referencia de Endpoints (sección 4).
 */
export const PERMISSIONS = {
  VIEW_CATALOG: [ROLES.ADMIN, ROLES.CONTADOR, ROLES.OPERADOR, ROLES.CLIENTE],
  MANAGE_CART: [ROLES.ADMIN, ROLES.CONTADOR, ROLES.OPERADOR, ROLES.CLIENTE],
  VIEW_INVOICES: [ROLES.ADMIN, ROLES.CONTADOR, ROLES.OPERADOR, ROLES.CLIENTE],
  VIEW_CLIENTS: [ROLES.ADMIN, ROLES.CONTADOR, ROLES.OPERADOR],
  CHANGE_TARIFA: [ROLES.ADMIN, ROLES.CONTADOR], // SP10
  MASS_ASSIGN: [ROLES.ADMIN], // SP9
  EMIT_INVOICE: [ROLES.ADMIN, ROLES.OPERADOR], // SP1,2,3,8
  REGISTER_PAYMENT: [ROLES.ADMIN, ROLES.CONTADOR], // SP6
  CANCEL_INVOICE: [ROLES.ADMIN, ROLES.CONTADOR], // SP4
  FISCAL_REPORTS: [ROLES.ADMIN, ROLES.CONTADOR], // SP5, SP7
  AUDIT: [ROLES.ADMIN, ROLES.CONTADOR],
  REGISTER_USERS: [ROLES.ADMIN],
};

export function hasPermission(role, action) {
  if (!role) return false;
  const allowed = PERMISSIONS[action];
  return Array.isArray(allowed) && allowed.includes(role);
}

export const ROLE_LABELS = {
  ADMIN: "Administrador",
  CONTADOR: "Contador",
  OPERADOR: "Operador",
  CLIENTE: "Cliente",
};
