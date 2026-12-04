/**
 * Agrupación temática de las 50 características técnicas de un Servicio
 * (RDS, tabla `Servicios`), según la sección 3.B de las especificaciones.
 * Cualquier campo devuelto por la API que no esté listado aquí se muestra
 * automáticamente en el grupo "Otras características".
 */
export const SERVICE_FIELD_GROUPS = [
  {
    key: "infraestructura",
    label: "Infraestructura Cloud",
    icon: "grid",
    fields: [
      "region_aws_default",
      "arquitectura_cpu",
      "memoria_ram_gb",
      "vcpus",
      "almacenamiento_gb",
      "tipo_almacenamiento",
      "ancho_banda_gbps",
      "ip_publica_dedicada",
      "version_software",
      "tiempo_aprovisionamiento_min",
    ],
  },
  {
    key: "sla",
    label: "SLA y Resiliencia",
    icon: "chart",
    fields: [
      "sla_disponibilidad_porc",
      "tiempo_respuesta_soporte_hrs",
      "soporte_24_7",
      "nivel_soporte",
      "multiaz_habilitado",
      "backup_automatico_horas",
      "rpo_minutos",
      "rto_minutos",
    ],
  },
  {
    key: "seguridad",
    label: "Seguridad y Normativa",
    icon: "shield",
    fields: [
      "cifrado_en_reposo",
      "algoritmo_cifrado",
      "cifrado_en_transito",
      "cumplimiento_pci_dss",
      "cumplimiento_iso27001",
      "cumplimiento_soc2",
      "retencion_logs_dias",
      "waf_incluido",
    ],
  },
  {
    key: "comercial",
    label: "Comercial y Fiscal",
    icon: "file",
    fields: [
      "moneda",
      "tipo_facturacion",
      "ciclo_cobro",
      "descuento_maximo_porc",
      "plazo_minimo_meses",
      "penalizacion_cancelacion_porc",
      "objeto_impuesto_sat",
      "unidad_medida_sat",
      "costo_operativo_estimado",
      "clave_prod_serv_sat",
      "clave_unidad_sat",
    ],
  },
  {
    key: "operacion",
    label: "Operación y Métricas",
    icon: "users",
    fields: [
      "margen_ganancia_porc",
      "consumo_kwh_estimado",
      "limite_peticiones_mes",
      "responsable_tecnico",
      "activo",
    ],
  },
];

export const BASE_FIELDS = [
  "id_servicio",
  "codigo_interno",
  "nombre_servicio",
  "categoria",
  "precio_unitario",
];

export function fieldLabel(key) {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/Porc\b/i, "%")
    .replace(/Sat\b/i, "SAT");
}
