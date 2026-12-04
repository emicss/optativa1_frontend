export const titles = {
  inicio: "Resumen general",
  servicios: "Catálogo de servicios",
  carrito: "Carrito",
  clientes: "Clientes",
  facturas: "Facturas",
  reportes: "Reportes fiscales",
  auditoria: "Auditoría",
  usuarios: "Administración",
};

export const captions = {
  inicio: "Estado general del sistema de facturación en la nube.",
  servicios: "Explora las 50 características técnicas de cada servicio.",
  carrito: "Tu carrito temporal, sincronizado en DynamoDB.",
  clientes: "Clientes registrados y su nivel de descuento.",
  facturas: "Emisión, pagos, cancelación y timbrado CFDI.",
  reportes: "Cierre fiscal y antigüedad de saldos (cartera vencida).",
  auditoria: "Bitácora inmutable de eventos del sistema.",
  usuarios: "Alta de usuarios y asignación masiva de características.",
};

export const icons = {
  inicio: "grid",
  servicios: "book",
  carrito: "cart",
  clientes: "users",
  facturas: "file",
  reportes: "chart",
  auditoria: "shield",
  usuarios: "user-plus",
};

/** Cada tab se filtra por el permiso requerido para verla. null = cualquier usuario autenticado. */
export const tabPermissions = {
  inicio: null,
  servicios: "VIEW_CATALOG",
  carrito: "MANAGE_CART",
  clientes: "VIEW_CLIENTS",
  facturas: "VIEW_INVOICES",
  reportes: "FISCAL_REPORTS",
  auditoria: "AUDIT",
  usuarios: "REGISTER_USERS",
};

export const tabs = Object.keys(titles);
