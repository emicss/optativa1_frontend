"""Backend-for-frontend (BFF) seguro para el frontend de facturación.

Responsabilidades
-----------------
* Servir el SPA compilado desde ``dist/`` con cabeceras de seguridad.
* Exponer la API de datos (``/api/...``) y reenviar cada operación al backend
  de AWS (API Gateway + Lambda + DynamoDB).
* Centralizar validación de entrada, saneamiento de salida y defensas contra
  un escáner de vulnerabilidades.

Tablas NoSQL expuestas:
  * facturacion_idempotencia  (PK: idempotency_key)  -> recurso "idempotencia"
  * log_eventos_facturacion   (PK: factura_id)        -> recurso "eventos"

El navegador solo habla con ``/api/...`` del mismo origen; nunca con AWS. La URL
de AWS vive en el servidor (evita SSRF y fuga de infraestructura).
"""

import functools
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from collections import defaultdict, deque
from pathlib import Path

import requests
from flask import Flask, Response, g, jsonify, request, send_from_directory, session
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

# --------------------------------------------------------------------------- #
# Configuración
# --------------------------------------------------------------------------- #
BASE_DIR = Path(__file__).resolve().parent
DIST_DIR = BASE_DIR / "dist"
ASSETS_DIR = DIST_DIR / "assets"

AWS_API_URL = os.environ.get(
    "AWS_API_URL",
    "https://v5sibwaeud.execute-api.us-east-1.amazonaws.com/v1",
)
UPSTREAM_TIMEOUT = float(os.environ.get("AWS_API_TIMEOUT", "15"))

MAX_BODY_BYTES = 256 * 1024
RATE_LIMIT_WINDOW_SECONDS = 60
RATE_LIMIT_MAX_REQUESTS = 120

# --- Autenticación (usuarios en base SQL embebida tipo H2 => SQLite) -------- #
USERS_DB = os.environ.get("USERS_DB", str(BASE_DIR / "usuarios.db"))
# Clave de firma de la sesión. En producción se DEBE fijar SECRET_KEY por entorno.
SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
# Cookie segura: configurable para permitir desarrollo local sobre http.
COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "0") == "1"
PASSWORD_MIN = 8
PASSWORD_MAX = 128
# Antifuerza bruta por cuenta: N intentos fallidos por ventana.
LOGIN_MAX_FAILS = 5
LOGIN_WINDOW_SECONDS = 300

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
IDEMP_RE = re.compile(r"^[A-Za-z0-9_-]{1,128}$")
MAX_TEXT = 300


def _text(spec_max=MAX_TEXT, pattern=None, required=True):
    return {"t": "text", "max": spec_max, "re": pattern, "req": required}


def _enum(values, required=True):
    return {"t": "enum", "vals": values, "req": required}


def _json(spec_max=8192, required=True):
    return {"t": "json", "max": spec_max, "req": required}


# Registro de esquemas de las 2 tablas DynamoDB.
#   clave del dict  = recurso del BFF (y selector 'tabla' que entiende la Lambda)
#   "key"           = atributo de la clave de partición
TABLES = {
    "idempotencia": {
        "key": "idempotency_key",
        "fields": {
            "idempotency_key": _text(128, IDEMP_RE),
            "status": _enum(["PENDING", "COMPLETED", "FAILED"]),
            "factura_id": _text(64, ID_RE),
            "response_payload": _json(120_000, required=False),
            "created_at": _text(40, required=False),
            "ttl": {"t": "num", "lo": 0, "hi": 9_999_999_999, "req": False},
        },
    },
    "eventos": {
        "key": "factura_id",
        "fields": {
            "factura_id": _text(64, ID_RE),
            # Bitácora embebida: una lista de eventos por factura.
            "eventos": _json(120_000),
        },
    },
}

app = Flask(__name__, static_folder=None)
app.config.update(
    MAX_CONTENT_LENGTH=MAX_BODY_BYTES,
    JSON_SORT_KEYS=False,
    PROPAGATE_EXCEPTIONS=False,
    SECRET_KEY=SECRET_KEY,
    SESSION_COOKIE_HTTPONLY=True,  # la cookie no es accesible desde JS (anti-XSS)
    SESSION_COOKIE_SAMESITE="Lax",  # mitiga CSRF
    SESSION_COOKIE_SECURE=COOKIE_SECURE,  # solo HTTPS cuando esté habilitado
    SESSION_COOKIE_NAME="folio_session",
    PERMANENT_SESSION_LIFETIME=60 * 60 * 8,
)

_login_lock = threading.Lock()
_login_fails: "defaultdict[str, deque]" = defaultdict(deque)

_rate_lock = threading.Lock()
_rate_hits: "defaultdict[str, deque]" = defaultdict(deque)


# --------------------------------------------------------------------------- #
# Seguridad transversal
# --------------------------------------------------------------------------- #
@app.after_request
def apply_security_headers(response: Response) -> Response:
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "img-src 'self' data:; font-src 'self' https://fonts.gstatic.com; "
        "connect-src 'self'; object-src 'none'; base-uri 'self'; "
        "form-action 'self'; frame-ancestors 'none'"
    )
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = (
        "geolocation=(), microphone=(), camera=(), payment=(), usb=(), "
        "accelerometer=(), gyroscope=(), magnetometer=()"
    )
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    response.headers["Strict-Transport-Security"] = (
        "max-age=63072000; includeSubDomains; preload"
    )
    response.headers.pop("X-Powered-By", None)
    return response


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "desconocido"


@app.before_request
def rate_limit():
    now = time.monotonic()
    ip = _client_ip()
    with _rate_lock:
        hits = _rate_hits[ip]
        while hits and hits[0] <= now - RATE_LIMIT_WINDOW_SECONDS:
            hits.popleft()
        if len(hits) >= RATE_LIMIT_MAX_REQUESTS:
            retry = int(RATE_LIMIT_WINDOW_SECONDS - (now - hits[0])) + 1
            resp = jsonify(error="Demasiadas solicitudes. Intenta más tarde.")
            resp.status_code = 429
            resp.headers["Retry-After"] = str(max(retry, 1))
            return resp
        hits.append(now)
        if len(_rate_hits) > 10000:
            for stale in [k for k, v in _rate_hits.items() if not v]:
                _rate_hits.pop(stale, None)
    return None


# --------------------------------------------------------------------------- #
# Validación genérica dirigida por el registro de esquemas
# --------------------------------------------------------------------------- #
def _reject(message: str, status: int = 400):
    return jsonify(error=message), status


def login_required(view):
    """Exige sesión iniciada para acceder a los datos."""

    @functools.wraps(view)
    def wrapper(*args, **kwargs):
        if not session.get("email"):
            return _reject("Debes iniciar sesión.", 401)
        return view(*args, **kwargs)

    return wrapper


def _check_field(spec: dict, value):
    kind = spec["t"]
    if kind in ("text", "enum"):
        if not isinstance(value, str):
            return None, "tipo de dato inválido"
        value = value.strip()
        if not value:
            return None, "valor vacío"
        if kind == "text":
            if len(value) > spec.get("max", MAX_TEXT):
                return None, "excede el tamaño permitido"
            pattern = spec.get("re")
            if pattern and not pattern.match(value):
                return None, "formato inválido"
        elif value not in spec["vals"]:
            return None, "valor no permitido"
        return value, None
    if kind == "num":
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return None, "debe ser numérico"
        if not (spec["lo"] <= value <= spec["hi"]):
            return None, "fuera de rango"
        return value, None
    if kind == "bool":
        if not isinstance(value, bool):
            return None, "debe ser booleano"
        return value, None
    if kind == "json":
        if value is None or isinstance(value, (dict, list)):
            if len(json.dumps(value, ensure_ascii=False)) > spec.get("max", 8192):
                return None, "excede el tamaño permitido"
            return value, None
        return None, "debe ser JSON (objeto o lista)"
    return None, "campo no soportado"


def _coerce(tabla: str, raw, method: str):
    schema = TABLES[tabla]
    if not isinstance(raw, dict):
        return None, "El cuerpo debe ser un objeto JSON."
    if method == "DELETE":
        allowed = {schema["key"]: schema["fields"][schema["key"]]}
        required = {schema["key"]}
    else:
        allowed = schema["fields"]
        required = {k for k, s in allowed.items() if s.get("req", True)}
    if set(raw) - set(allowed):
        return None, "Se enviaron campos no permitidos."
    clean = {}
    for name, spec in allowed.items():
        if name not in raw:
            if name in required:
                return None, f"El campo '{name}' es obligatorio."
            continue
        normalized, err = _check_field(spec, raw[name])
        if err:
            return None, f"El campo '{name}' {err}."
        clean[name] = normalized
    return clean, None


def _validate_record(tabla: str, method: str):
    if not request.is_json:
        return None, _reject("El contenido debe ser JSON válido.", 415)
    try:
        raw = request.get_json(silent=False)
    except Exception:  # noqa: BLE001
        return None, _reject("El JSON enviado está mal formado.")
    clean, err = _coerce(tabla, raw, method)
    if err:
        return None, _reject(err)
    return clean, None


# --------------------------------------------------------------------------- #
# Puente con AWS (envía el selector 'tabla' y desenvuelve el sobre)
# --------------------------------------------------------------------------- #
def _call_aws(method: str, tabla: str, extra: "dict | None" = None):
    payload = {"tabla": tabla}
    if extra:
        payload.update(extra)
    envelope = {"httpMethod": method, "body": json.dumps(payload, ensure_ascii=False)}
    try:
        upstream = requests.post(
            AWS_API_URL,
            json=envelope,
            timeout=UPSTREAM_TIMEOUT,
            headers={"Content-Type": "application/json"},
        )
        upstream.raise_for_status()
        wrapper = upstream.json()
    except (requests.RequestException, ValueError):
        app.logger.warning("Fallo al contactar el backend AWS")
        return None, _reject("No pudimos conectar con el servicio. Intenta de nuevo.", 502)

    status = wrapper.get("statusCode", 502) if isinstance(wrapper, dict) else 502
    body = wrapper.get("body") if isinstance(wrapper, dict) else None
    try:
        data = json.loads(body) if isinstance(body, str) else body
    except ValueError:
        data = None
    if not isinstance(status, int) or not (200 <= status < 300):
        app.logger.info("El backend respondió con estado %s", status)
        return None, _reject("No se pudo completar la operación solicitada.", 502)
    return data, None


def _sanitize_rows(tabla: str, rows):
    fields = TABLES[tabla]["fields"]
    out = []
    for row in rows or []:
        if isinstance(row, dict):
            out.append({k: row[k] for k in fields if k in row})
    return out


def _valid_table(tabla: str):
    return tabla in TABLES


# --------------------------------------------------------------------------- #
# API de datos
# --------------------------------------------------------------------------- #
@app.get("/api/estado")
@login_required
def obtener_estado():
    out = {}
    for tabla in TABLES:
        data, err = _call_aws("GET", tabla)
        if err:
            return err
        if not isinstance(data, list):
            return _reject("El servicio devolvió una respuesta inesperada.", 502)
        out[tabla] = _sanitize_rows(tabla, data)
    resp = jsonify(out)
    resp.headers["Cache-Control"] = "no-store"
    return resp


@app.get("/api/<tabla>")
@login_required
def listar_tabla(tabla: str):
    if not _valid_table(tabla):
        return _reject("Recurso no encontrado.", 404)
    data, err = _call_aws("GET", tabla)
    if err:
        return err
    if not isinstance(data, list):
        return _reject("El servicio devolvió una respuesta inesperada.", 502)
    resp = jsonify(_sanitize_rows(tabla, data))
    resp.headers["Cache-Control"] = "no-store"
    return resp


@app.post("/api/<tabla>")
@login_required
def crear_fila(tabla: str):
    if not _valid_table(tabla):
        return _reject("Recurso no encontrado.", 404)
    record, err = _validate_record(tabla, "POST")
    if err:
        return err
    _, err = _call_aws("POST", tabla, record)
    if err:
        return err
    return jsonify(ok=True), 201


@app.put("/api/<tabla>")
@login_required
def actualizar_fila(tabla: str):
    if not _valid_table(tabla):
        return _reject("Recurso no encontrado.", 404)
    record, err = _validate_record(tabla, "PUT")
    if err:
        return err
    _, err = _call_aws("PUT", tabla, record)
    if err:
        return err
    return jsonify(ok=True)


@app.delete("/api/<tabla>")
@login_required
def eliminar_fila(tabla: str):
    if not _valid_table(tabla):
        return _reject("Recurso no encontrado.", 404)
    record, err = _validate_record(tabla, "DELETE")
    if err:
        return err
    key = TABLES[tabla]["key"]
    _, err = _call_aws("DELETE", tabla, {key: record[key]})
    if err:
        return err
    return jsonify(ok=True)


# --------------------------------------------------------------------------- #
# Autenticación: usuarios en SQLite (equivalente embebido a H2)
# --------------------------------------------------------------------------- #
def _db() -> sqlite3.Connection:
    conn = getattr(g, "_db", None)
    if conn is None:
        conn = g._db = sqlite3.connect(USERS_DB)
        conn.row_factory = sqlite3.Row
    return conn


@app.teardown_appcontext
def _close_db(_exc):
    conn = getattr(g, "_db", None)
    if conn is not None:
        conn.close()


def init_db():
    conn = sqlite3.connect(USERS_DB)
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


def _valid_email(value):
    return isinstance(value, str) and len(value) <= 120 and EMAIL_RE.match(value)


def _valid_password(value):
    return isinstance(value, str) and PASSWORD_MIN <= len(value) <= PASSWORD_MAX


def _login_blocked(email: str) -> bool:
    now = time.monotonic()
    with _login_lock:
        fails = _login_fails[email]
        while fails and fails[0] <= now - LOGIN_WINDOW_SECONDS:
            fails.popleft()
        return len(fails) >= LOGIN_MAX_FAILS


def _record_login_fail(email: str):
    with _login_lock:
        _login_fails[email].append(time.monotonic())


def _clear_login_fails(email: str):
    with _login_lock:
        _login_fails.pop(email, None)


def _auth_payload():
    if not request.is_json:
        return None, _reject("El contenido debe ser JSON válido.", 415)
    try:
        raw = request.get_json(silent=False)
    except Exception:  # noqa: BLE001
        return None, _reject("El JSON enviado está mal formado.")
    if not isinstance(raw, dict) or set(raw) - {"email", "password"}:
        return None, _reject("Datos de acceso no válidos.")
    return raw, None


@app.post("/api/auth/register")
def registro():
    raw, err = _auth_payload()
    if err:
        return err
    email = (raw.get("email") or "").strip().lower()
    password = raw.get("password") or ""
    if not _valid_email(email):
        return _reject("Indica un correo válido.")
    if not _valid_password(password):
        return _reject(f"La contraseña debe tener entre {PASSWORD_MIN} y {PASSWORD_MAX} caracteres.")
    # Hash fuerte con sal (pbkdf2-sha256). Nunca se guarda la contraseña en claro.
    password_hash = generate_password_hash(password, method="pbkdf2:sha256")
    try:
        conn = _db()
        conn.execute(
            "INSERT INTO usuarios (email, password_hash) VALUES (?, ?)",  # parametrizado => sin inyección
            (email, password_hash),
        )
        conn.commit()
    except sqlite3.IntegrityError:
        # No revelamos si el correo ya existía (anti-enumeración): mensaje neutro.
        return _reject("No se pudo completar el registro.", 409)
    session.clear()
    session["email"] = email
    session.permanent = True
    return jsonify(email=email), 201


@app.post("/api/auth/login")
def login():
    raw, err = _auth_payload()
    if err:
        return err
    email = (raw.get("email") or "").strip().lower()
    password = raw.get("password") or ""
    if not _valid_email(email) or not isinstance(password, str):
        return _reject("Credenciales inválidas.", 401)
    if _login_blocked(email):
        resp = jsonify(error="Demasiados intentos. Espera unos minutos.")
        resp.status_code = 429
        return resp
    row = _db().execute("SELECT password_hash FROM usuarios WHERE email = ?", (email,)).fetchone()
    # check_password_hash es de tiempo constante; validamos aunque el usuario
    # no exista para no filtrar su existencia por tiempos de respuesta.
    reference = row["password_hash"] if row else "pbkdf2:sha256:600000$x$0"
    if not check_password_hash(reference, password) or not row:
        _record_login_fail(email)
        return _reject("Credenciales inválidas.", 401)
    _clear_login_fails(email)
    session.clear()
    session["email"] = email
    session.permanent = True
    return jsonify(email=email)


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@app.get("/api/auth/me")
def me():
    email = session.get("email")
    if not email:
        return _reject("No autenticado.", 401)
    return jsonify(email=email)


# --------------------------------------------------------------------------- #
# Servir el SPA
# --------------------------------------------------------------------------- #
def _serve_index():
    index = DIST_DIR / "index.html"
    if not index.is_file():
        return (
            "Primero ejecuta npm install y npm run build, "
            "o usa npm run dev para desarrollar.",
            503,
        )
    return send_from_directory(DIST_DIR, "index.html")


@app.get("/")
@app.get("/login")
def frontend():
    return _serve_index()


@app.get("/assets/<path:filename>")
def frontend_assets(filename: str):
    if ".." in filename or filename.startswith(("/", "\\")):
        return _reject("Recurso no encontrado.", 404)
    if not ASSETS_DIR.is_dir():
        return _reject("Recurso no encontrado.", 404)
    return send_from_directory(ASSETS_DIR, filename)


# --------------------------------------------------------------------------- #
# Manejo de errores: respuestas genéricas, sin filtrar información
# --------------------------------------------------------------------------- #
@app.errorhandler(HTTPException)
def handle_http_exception(exc: HTTPException):
    messages = {
        404: "Recurso no encontrado.",
        405: "Método no permitido.",
        413: "La solicitud es demasiado grande.",
        415: "Tipo de contenido no soportado.",
        429: "Demasiadas solicitudes. Intenta más tarde.",
    }
    code = exc.code or 500
    return jsonify(error=messages.get(code, "Solicitud no válida.")), code


@app.errorhandler(Exception)
def handle_unexpected(exc: Exception):  # noqa: ARG001
    app.logger.exception("Error no controlado")
    return jsonify(error="Ocurrió un error inesperado."), 500


# Crea la tabla de usuarios al importar (también cuando lo sirve gunicorn).
init_db()


if __name__ == "__main__":
    # Oculta el banner del servidor de desarrollo (Werkzeug/Python), que un
    # escáner usa para identificar la versión y buscar CVEs conocidos.
    from werkzeug.serving import WSGIRequestHandler

    class QuietHandler(WSGIRequestHandler):
        def version_string(self):  # noqa: D401
            return "folio"

    # debug=False es crítico: el depurador de Werkzeug permite ejecución
    # remota de código y es lo primero que busca un escáner.
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=False, request_handler=QuietHandler)
