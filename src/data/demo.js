// Catálogo y registros iniciales de la aplicación.
const clientSeed = [
  ['CLI-001', 'FDE260101AB1', 'Folio Servicios SA de CV', 'EMISOR', '601', true],
  ['CLI-002', 'NDE260101AB2', 'Nube Digital SA de CV', 'EMISOR', '601', true],
  ['CLI-003', 'ENO260101AB3', 'Estudio Norte SC', 'RECEPTOR', '601', true],
  ['CLI-004', 'COL260101AB4', 'Casa Oliva SA de CV', 'RECEPTOR', '601', true],
  ['CLI-005', 'LDI260101AB5', 'Lumina Digital SA de CV', 'RECEPTOR', '601', true],
  ['CLI-006', 'TERR260101AB6', 'Teresa Rivera Luna', 'RECEPTOR', '612', true],
  ['CLI-007', 'ASU260101AB7', 'Atelier Sur SA de CV', 'RECEPTOR', '601', false],
];
export const clients = clientSeed.map(([cliente_id, rfc, razon_social, tipo_persona, regimen_fiscal, activo], index) => ({
  cliente_id, rfc, razon_social, tipo_persona, regimen_fiscal, activo,
  codigo_postal: '01000', correo: `cliente${index + 1}@facturacion.example`,
  fecha_registro: '2026-10-01T15:00:00.000Z',
}));

const characteristicSeed = [
  ['Periodicidad', 'TEXTO'], ['Entrega inicial en días', 'NUMERO'],
  ['Soporte 24/7', 'BOOLEANO'], ['Nivel de soporte', 'TEXTO'],
  ['Usuarios incluidos', 'NUMERO'], ['Disponibilidad objetivo (%)', 'NUMERO'],
  ['Reportes incluidos', 'BOOLEANO'], ['Idioma de atención', 'TEXTO'],
  ['Modalidad de entrega', 'TEXTO'], ['Sesiones de acompañamiento', 'NUMERO'],
  ['Procesadores virtuales', 'NUMERO'], ['Memoria RAM (GB)', 'NUMERO'],
  ['Almacenamiento SSD (GB)', 'NUMERO'], ['Transferencia mensual (GB)', 'NUMERO'],
  ['Capacidad de respaldo (GB)', 'NUMERO'], ['Retención de respaldo (días)', 'NUMERO'],
  ['Copias de seguridad por día', 'NUMERO'], ['Respaldo cifrado', 'BOOLEANO'],
  ['Activos de seguridad incluidos', 'NUMERO'], ['Escaneos de seguridad por mes', 'NUMERO'],
  ['Monitoreo continuo', 'BOOLEANO'], ['Remediación asistida', 'BOOLEANO'],
  ['Buzones de correo', 'NUMERO'], ['Capacidad por buzón (GB)', 'NUMERO'],
  ['Filtro antispam', 'BOOLEANO'], ['Dominios de correo incluidos', 'NUMERO'],
  ['Ancho de banda (Mbps)', 'NUMERO'], ['Sedes conectadas', 'NUMERO'],
  ['Túneles VPN', 'NUMERO'], ['Direcciones IP fijas', 'NUMERO'],
  ['Páginas web incluidas', 'NUMERO'], ['Formularios web', 'NUMERO'],
  ['Integraciones web', 'NUMERO'], ['Revisión de accesibilidad', 'BOOLEANO'],
  ['Horas de soporte incluidas', 'NUMERO'], ['Tickets por mes', 'NUMERO'],
  ['Tiempo objetivo de respuesta (horas)', 'NUMERO'], ['Visitas programadas', 'NUMERO'],
  ['Registros analizados (miles)', 'NUMERO'], ['Fuentes de datos', 'NUMERO'],
  ['Tableros de análisis', 'NUMERO'], ['Actualizaciones por día', 'NUMERO'],
  ['Flujos de automatización', 'NUMERO'], ['Tareas automáticas por mes', 'NUMERO'],
  ['Conectores incluidos', 'NUMERO'], ['Reintentos automáticos', 'NUMERO'],
  ['Duración de capacitación (horas)', 'NUMERO'], ['Participantes por curso', 'NUMERO'],
  ['Material de capacitación', 'BOOLEANO'], ['Constancia de participación', 'BOOLEANO'],
];
export const characteristics = characteristicSeed.map(([nombre_caracteristica, tipo_dato], index) => ({
  caracteristica_id: `CAR-${String(index + 1).padStart(3, '0')}`, nombre_caracteristica, tipo_dato,
}));

const families = [
  { name: 'Hosting administrado', sku: 'HOS', price: 850, periodicidad: 'Mensual', values: n => [n * 2, n * 4, n * 50, n * 500] },
  { name: 'Respaldo de información', sku: 'RES', price: 450, periodicidad: 'Mensual', values: n => [n * 100, n * 7, Math.min(n, 4), true] },
  { name: 'Seguridad digital', sku: 'SEG', price: 1200, periodicidad: 'Mensual', values: n => [n * 5, n * 2, n >= 3, n >= 5] },
  { name: 'Correo empresarial', sku: 'COR', price: 350, periodicidad: 'Mensual', values: n => [n * 10, n * 5, true, n] },
  { name: 'Conectividad empresarial', sku: 'RED', price: 900, periodicidad: 'Mensual', values: n => [n * 100, n, n * 2, n] },
  { name: 'Desarrollo de sitio web', sku: 'WEB', price: 4500, periodicidad: 'Por proyecto', values: n => [n * 3, n, Math.ceil(n / 2), n >= 4] },
  { name: 'Soporte técnico', sku: 'SOP', price: 700, periodicidad: 'Mensual', values: n => [n * 4, n * 10, Math.max(1, 12 - n), Math.floor(n / 2)] },
  { name: 'Análisis de datos', sku: 'DAT', price: 1600, periodicidad: 'Mensual', values: n => [n * 100, n, n * 2, n * 2] },
  { name: 'Automatización de procesos', sku: 'AUT', price: 1800, periodicidad: 'Mensual', values: n => [n * 2, n * 1000, n, Math.min(n, 5)] },
  { name: 'Capacitación tecnológica', sku: 'CAP', price: 2100, periodicidad: 'Por curso', values: n => [n * 4, n * 5, true, true] },
];
const levels = ['Inicial', 'Esencial', 'Base', 'Estándar', 'Plus', 'Avanzado', 'Profesional', 'Empresarial', 'Corporativo', 'Integral'];
export const services = families.flatMap((family, familyIndex) => levels.map((level, levelIndex) => ({
  servicio_id: `SRV-${String(familyIndex * 10 + levelIndex + 1).padStart(3, '0')}`,
  sku: `${family.sku}-${String(levelIndex + 1).padStart(3, '0')}`,
  descripcion: `${family.name} · ${level}`,
  precio_base: family.price * (levelIndex + 1),
  // Valor ilustrativo del catálogo, sin validación contra servicios fiscales externos.
  clave_sat: '81110000',
})));
export const serviceCharacteristics = services.flatMap((service, index) => {
  const familyIndex = Math.floor(index / 10);
  const family = families[familyIndex];
  const n = index % 10 + 1;
  const commonValues = [family.periodicidad, Math.max(1, 12 - n), n >= 6, n >= 7 ? 'Especializado' : 'Estándar', n * 5, n >= 6 ? 99.9 : 99.5, true, 'Español', 'Remota', n];
  const idsAndValues = [
    ...commonValues.map((value, i) => [i, value]),
    ...family.values(n).map((value, i) => [10 + familyIndex * 4 + i, value]),
  ];
  return idsAndValues.map(([characteristicIndex, valor_caracteristica]) => ({
    servicio_id: service.servicio_id,
    caracteristica_id: characteristics[characteristicIndex].caracteristica_id,
    valor_caracteristica,
  }));
});

export const taxes = [
  { impuesto_id: 'IMP-IVA', nombre: 'IVA', tasa: 0.16, tipo: 'TRASLADO' },
  { impuesto_id: 'IMP-ISR', nombre: 'ISR (ejemplo)', tasa: 0.10, tipo: 'RETENCION' },
  { impuesto_id: 'IMP-IEPS', nombre: 'IEPS (ejemplo)', tasa: 0.08, tipo: 'TRASLADO' },
];

const invoiceSeed = [
  { number: 1, receiver: 'CLI-003', state: 'TIMBRADA', date: '2026-10-02', services: [0, 30], quantities: [2, 1], taxes: ['IMP-IVA'] },
  { number: 2, receiver: 'CLI-004', state: 'VALIDADA', date: '2026-10-04', services: [51], quantities: [1], taxes: ['IMP-IVA'] },
  { number: 3, receiver: 'CLI-005', state: 'BORRADOR', date: '2026-10-06', services: [72, 80], quantities: [1, 2], taxes: ['IMP-IVA', 'IMP-ISR'] },
  { number: 4, receiver: 'CLI-006', state: 'CANCELADA', date: '2026-10-08', services: [90], quantities: [1], taxes: ['IMP-IVA'] },
  { number: 5, receiver: 'CLI-003', state: 'TIMBRADA', date: '2026-10-10', services: [20, 64], quantities: [1, 1], taxes: ['IMP-IVA'] },
];
export const seedInvoices = invoiceSeed.map(seed => {
  const factura_id = `FAC-${String(seed.number).padStart(4, '0')}`;
  const detalles = seed.services.map((serviceIndex, index) => {
    const service = services[serviceIndex];
    return {
      detalle_id: `${factura_id}-D${index + 1}`, factura_id,
      servicio_id: service.servicio_id, cantidad: seed.quantities[index],
      precio_unitario: service.precio_base,
      importe: service.precio_base * seed.quantities[index],
    };
  });
  const subtotal = detalles.reduce((sum, detail) => sum + detail.importe, 0);
  const impuestos = seed.taxes.map(id => {
    const tax = taxes.find(item => item.impuesto_id === id);
    return { factura_id, impuesto_id: id, monto_retenido_o_trasladado: Math.round(subtotal * tax.tasa * 100) / 100, tipo: tax.tipo };
  });
  const total = Math.round((subtotal + impuestos.reduce((sum, tax) => sum + (tax.tipo === 'RETENCION' ? -1 : 1) * tax.monto_retenido_o_trasladado, 0)) * 100) / 100;
  return {
    factura_id, emisor_id: 'CLI-001', receptor_id: seed.receiver,
    folio: `F-2026-${String(seed.number).padStart(4, '0')}`,
    fecha_emision: seed.date, subtotal, total,
    uuid_sat: ['TIMBRADA', 'CANCELADA'].includes(seed.state) ? `${String(seed.number).padStart(8, '0')}-0000-4000-8000-000000000000` : null,
    estado: seed.state, detalles, impuestos,
  };
});
