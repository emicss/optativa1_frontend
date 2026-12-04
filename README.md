# CloudTech Facturación · React + Vite

Frontend del Sistema Cloud Híbrido de Facturación, Catálogo de Servicios y
Auditoría Fiscal. Consume la API real (FastAPI + Mangum sobre AWS Lambda /
API Gateway, RDS MySQL y DynamoDB) descrita en las especificaciones técnicas
del proyecto: autenticación JWT con RBAC, catálogo con 50 características por
servicio, carrito temporal en DynamoDB, emisión/pago/cancelación de facturas
con idempotencia, reportes fiscales y auditoría inmutable.

## Configuración

```sh
cp .env.example .env
```

`VITE_API_BASE_URL` apunta al API Gateway. Por defecto usa el endpoint de las
especificaciones (`https://bvw7s0kuu6.execute-api.us-east-1.amazonaws.com`).

## Desarrollo

Requiere Node.js 20.19+ o 22.12+ (se verificó con Node 22.14).

```sh
npm install
npm run dev
```

Abre http://127.0.0.1:5173. Inicia sesión con una de las cuentas de prueba
(contraseña maestra `CloudTech2026!`):

| Rol       | Correo                       |
| --------- | ----------------------------- |
| ADMIN     | admin@cloudtech.mx             |
| CONTADOR  | contabilidad@cloudtech.mx      |
| OPERADOR  | operaciones@cloudtech.mx       |
| CLIENTE   | cliente@constructora.mx        |

## Flujo de la aplicación (RBAC)

| Sección                         | Permiso requerido      |
| -------------------------------- | ----------------------- |
| Resumen general                  | Cualquier usuario        |
| Catálogo de servicios (50 campos)| Cualquier usuario        |
| Carrito (DynamoDB)                | Cualquier usuario        |
| Clientes                          | ADMIN, CONTADOR, OPERADOR |
| Facturas (emitir, pagar, cancelar)| según acción (ver `src/utils/permissions.js`) |
| Reportes fiscales                 | ADMIN, CONTADOR          |
| Auditoría inmutable               | ADMIN, CONTADOR          |
| Administración (altas, SP9)       | ADMIN                     |

Cada emisión de factura y registro de pago envía un header
`Idempotency-Key` (UUID v4) para evitar cobros duplicados, siguiendo la
sección 3.A de las especificaciones.

## Compilar y desplegar

```sh
npm run build
```

Genera `dist/` como archivos estáticos (HTML/CSS/JS), listos para alojarse en
un bucket **Amazon S3** con *Static Website Hosting* o detrás de
**CloudFront**, sin requerir un servidor Node.js en producción. Usa
`npm run preview` para revisar el build localmente (puerto 4173).

## Organización

```text
src/
  App.jsx                 # Selección entre login y espacio de trabajo
  main.jsx                # Entrada de React + providers (Auth, Toast, Cart)
  config.js                # URL base de la API
  api/                      # Cliente HTTP + módulos por recurso (auth, servicios,
                             #   clientes, carrito, facturas, reportes, auditoría)
  context/                  # AuthContext (RBAC), CartContext, ToastContext
  pages/                    # Resumen, servicios, carrito, clientes, facturas,
                             #   reportes, auditoría, administración, login
  components/
    ui/                      # Iconos, modal, búsqueda, filtros, estados, spinner
    layout/                  # Sidebar/Topbar RBAC-aware, composición de pantallas
    invoices/                # Tabla, emisión, timbrado CFDI, pagos, cancelación
    services/                 # Detalle de 50 características, ajuste de tarifa
  hooks/                     # useApi (fetch genérico), navegación por hash
  data/                      # Navegación y agrupación de campos del catálogo
  utils/                     # Formato, permisos RBAC, Idempotency-Key
  styles/                    # Base, login, layout, facturación, workspace
```

## Verificación

```sh
npm run build
npm run format:check
```

`npm run format` aplica el formato del proyecto. `dist/`, `node_modules/`,
`.env` y los archivos locales del IDE se excluyen de Git.
