# Folio · Facturación (React + BFF seguro + AWS)

Frontend React + Vite para facturación, **conectado a AWS** (API Gateway +
Lambda + DynamoDB) a través de un backend-for-frontend (BFF) de Flask que
concentra la seguridad y la autenticación. La parte NoSQL (idempotencia y
eventos) se lee y escribe en DynamoDB; la parte SQL todavía es local.

## Arquitectura

```
Navegador (React)  ──►  BFF Flask (app.py, mismo origen)  ──►  AWS API Gateway + Lambda + DynamoDB
   /api/... + cookie        auth, valida, sanea, limita        facturacion_idempotencia / log_eventos_facturacion
```

- El navegador solo habla con `/api/...` del mismo origen. Nunca ve la URL de
  AWS (se evita SSRF y fuga de infraestructura).
- El BFF traduce cada operación al contrato de la Lambda:
  `POST { "httpMethod": "...", "body": "<json>" }`.

### Alcance actual: solo DynamoDB (2 tablas NoSQL)

Hoy se conecta únicamente la parte NoSQL del diseño:

- `facturacion_idempotencia` — PK `idempotency_key` → recurso `idempotencia`.
- `log_eventos_facturacion` — PK `factura_id` → recurso `eventos`
  (la bitácora de cada factura se guarda como una lista en un solo ítem).

La Lambda (`aws/lambda_function.py`) elige la tabla con el campo `tabla` del
cuerpo. El resto del modelo (clientes, servicios, facturas, impuestos…) es
SQL/RDS y **todavía no se conecta**: el frontend lo mantiene localmente a partir
de una semilla hasta que exista la API de RDS.

## Autenticación

Login y registro reales contra el BFF, con usuarios en una base SQL embebida
(**SQLite**, equivalente en Python a H2):

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`,
  `GET /api/auth/me`.
- Contraseñas con hash salado (pbkdf2-sha256); nunca se guardan en claro.
- Sesión en cookie firmada **HttpOnly + SameSite=Lax** (`SESSION_COOKIE_SECURE`
  se activa por entorno en producción con HTTPS).
- Consultas parametrizadas (sin inyección SQL), política de contraseña,
  mensajes neutros (anti-enumeración) y bloqueo por intentos fallidos.
- **Los endpoints de datos (`/api/estado`, `/api/<tabla>`) exigen sesión.**

Configura `SECRET_KEY` por entorno en producción (si no, se genera una
temporal y las sesiones no sobreviven a un reinicio).

## Requisito en AWS

Deben existir las 2 tablas DynamoDB y la Lambda apuntar a ellas:

- `facturacion_idempotencia` (PK `idempotency_key`, String) — TTL opcional
  sobre `ttl`.
- `log_eventos_facturacion` (PK `factura_id`, String).

El rol de la Lambda necesita permisos `Scan/GetItem/PutItem/DeleteItem` sobre
ambas. Despliega `aws/lambda_function.py` como código de la función.

## Ejecutar

```sh
npm install
npm run build        # genera dist/
pip install -r requirements.txt
python app.py        # BFF + SPA en http://127.0.0.1:5000
```

Para desarrollo del frontend con recarga en caliente:

```sh
npm run dev          # http://127.0.0.1:5174 (proxatea /api -> 127.0.0.1:5000)
python app.py        # en otra terminal
```

La URL de AWS se puede sobreescribir con la variable de entorno `AWS_API_URL`.

## Seguridad (frente a un escáner de vulnerabilidades)

Implementada en `app.py`:

- Cabeceras: CSP estricta, HSTS, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`,
  COOP/CORP.
- `debug=False` (el depurador de Werkzeug permite RCE) y banner del servidor
  oculto (sin versión de Werkzeug/Python).
- Validación estricta de entrada por esquema: allowlist de campos, tipos,
  longitudes, regex (RFC, correo, CP, claves) y enums.
- Límite de tamaño de petición (anti-DoS) y rate limiting por IP (429).
- Mensajes de error genéricos: nunca se filtran trazas ni detalles de AWS.
- Servido del SPA con protección contra path traversal.
- CORS no permisivo (mismo origen); la URL de AWS vive solo en el servidor.
- Autenticación: hash de contraseñas, SQL parametrizado, cookie HttpOnly,
  anti-fuerza-bruta, anti-enumeración y datos protegidos por sesión.

## Estructura

- `app.py`: BFF seguro + autenticación + proxy a AWS + servidor del SPA.
- `aws/lambda_function.py`: Lambda CRUD para las 2 tablas DynamoDB.
- `src/hooks/useAuth.js`: login/registro/sesión contra `/api/auth/*`.
- `src/data/api.js`: cliente del BFF (idempotencia/eventos) y sincronización.
- `src/hooks/useInvoices.js`: estado local + idempotencia/eventos de DynamoDB.
- `src/data/demo.js`: semilla local del catálogo (SQL aún no conectado).
- `src/utils/invoices.js`: reglas de negocio y cálculos (espejo de los SP).
- `src/pages/`, `src/components/`, `src/styles/`: UI.
- `tests/invoices.test.js`: lógica de negocio y ensamblado NoSQL.
- `tests/test_bff.py`: autenticación, validación, mapeo y cabeceras del BFF.

## Verificar

```sh
npm test                 # pruebas del frontend
python tests/test_bff.py # pruebas del BFF
npm run build
```

Los impuestos y las claves SAT del catálogo son valores de ejemplo para el
prototipo, no una determinación fiscal. El timbrado es simulado.
