"""Pruebas del BFF (2 tablas DynamoDB + autenticación) con AWS simulado."""
import json
import os
import sys
import tempfile
from pathlib import Path
from unittest import mock

# Base de usuarios temporal y clave fija ANTES de importar la app.
_TMP_DB = os.path.join(tempfile.gettempdir(), "folio_test_usuarios.db")
if os.path.exists(_TMP_DB):
    os.remove(_TMP_DB)
os.environ["USERS_DB"] = _TMP_DB
os.environ["SECRET_KEY"] = "clave-de-prueba-fija"

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app as bff  # noqa: E402

bff.init_db()


def _wrapper(status, body):
    resp = mock.Mock()
    resp.raise_for_status = lambda: None
    resp.json = lambda: {"statusCode": status, "body": json.dumps(body)}
    return resp


def fresh_client():
    bff.app.config["TESTING"] = True
    return bff.app.test_client()


def auth_client(email="user@demo.com", password="SuperSecreta1"):
    """Cliente ya autenticado (cookie de sesión persistida)."""
    c = fresh_client()
    c.post("/api/auth/register", json={"email": email, "password": password})
    return c


# --- Autenticación ---------------------------------------------------------
def test_registro_y_me():
    c = fresh_client()
    r = c.post("/api/auth/register", json={"email": "nuevo@demo.com", "password": "SuperSecreta1"})
    assert r.status_code == 201
    assert r.get_json()["email"] == "nuevo@demo.com"
    assert c.get("/api/auth/me").status_code == 200


def test_registro_password_debil_rechazado():
    c = fresh_client()
    r = c.post("/api/auth/register", json={"email": "corto@demo.com", "password": "123"})
    assert r.status_code == 400


def test_registro_duplicado_409():
    c = fresh_client()
    c.post("/api/auth/register", json={"email": "dup@demo.com", "password": "SuperSecreta1"})
    c2 = fresh_client()
    r = c2.post("/api/auth/register", json={"email": "dup@demo.com", "password": "SuperSecreta1"})
    assert r.status_code == 409


def test_login_correcto_e_incorrecto():
    email, pwd = "login@demo.com", "SuperSecreta1"
    auth_client(email, pwd)  # registra
    c = fresh_client()
    assert c.post("/api/auth/login", json={"email": email, "password": pwd}).status_code == 200
    c2 = fresh_client()
    assert c2.post("/api/auth/login", json={"email": email, "password": "malamala1"}).status_code == 401


def test_inyeccion_sql_en_email_rechazada():
    c = fresh_client()
    r = c.post("/api/auth/login", json={"email": "a' OR '1'='1", "password": "x"})
    assert r.status_code == 401  # formato inválido / credenciales inválidas


def test_fuerza_bruta_bloquea():
    email = "brute@demo.com"
    auth_client(email, "SuperSecreta1")
    c = fresh_client()
    codes = [c.post("/api/auth/login", json={"email": email, "password": "malamala1"}).status_code for _ in range(6)]
    assert 429 in codes  # tras varios fallos se bloquea


def test_datos_requieren_sesion():
    c = fresh_client()
    assert c.get("/api/estado").status_code == 401


# --- Datos (DynamoDB) con sesión -------------------------------------------
def test_estado_agrupa_dos_tablas():
    def fake_post(url, json=None, **kw):
        tabla = __import__("json").loads(json["body"])["tabla"]
        if tabla == "idempotencia":
            return _wrapper(200, [{"idempotency_key": "k1", "status": "COMPLETED", "factura_id": "FAC-0001"}])
        return _wrapper(200, [{"factura_id": "FAC-0001", "eventos": [{"evento": "x"}]}])

    with mock.patch.object(bff.requests, "post", side_effect=fake_post):
        r = auth_client("estado@demo.com").get("/api/estado")
    assert r.status_code == 200
    data = r.get_json()
    assert data["idempotencia"][0]["idempotency_key"] == "k1"
    assert data["eventos"][0]["factura_id"] == "FAC-0001"


def test_crear_idempotencia_envia_selector_tabla():
    captured = {}

    def fake_post(url, json=None, **kw):
        captured["envelope"] = json
        return _wrapper(201, {"mensaje": "ok"})

    payload = {"idempotency_key": "demo-FAC-0001", "status": "COMPLETED", "factura_id": "FAC-0001"}
    with mock.patch.object(bff.requests, "post", side_effect=fake_post):
        r = auth_client("idem@demo.com").post("/api/idempotencia", json=payload)
    assert r.status_code == 201
    sent = json.loads(captured["envelope"]["body"])
    assert sent["tabla"] == "idempotencia"
    assert sent["idempotency_key"] == "demo-FAC-0001"


def test_crear_eventos_lista():
    def fake_post(url, json=None, **kw):
        return _wrapper(201, {"mensaje": "ok"})

    payload = {"factura_id": "FAC-0001", "eventos": [{"timestamp": "t", "evento": "Timbrado", "simulado": True}]}
    with mock.patch.object(bff.requests, "post", side_effect=fake_post):
        r = auth_client("ev@demo.com").post("/api/eventos", json=payload)
    assert r.status_code == 201


def test_rechaza_campos_extra():
    payload = {"idempotency_key": "k", "status": "COMPLETED", "factura_id": "FAC-0001", "hack": "x"}
    r = auth_client("extra@demo.com").post("/api/idempotencia", json=payload)
    assert r.status_code == 400


def test_tabla_desconocida_404():
    r = auth_client("t404@demo.com").get("/api/noexiste")
    assert r.status_code == 404


def test_cabeceras_de_seguridad_presentes():
    r = fresh_client().get("/api/auth/me")
    assert r.headers.get("X-Content-Type-Options") == "nosniff"
    assert r.headers.get("X-Frame-Options") == "DENY"
    assert "default-src 'self'" in r.headers.get("Content-Security-Policy", "")
    assert "Werkzeug" not in r.headers.get("Server", "")


if __name__ == "__main__":
    funcs = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    passed = 0
    for fn in funcs:
        # Estado en memoria aislado por prueba (rate limit y antifuerza bruta).
        bff._rate_hits.clear()
        bff._login_fails.clear()
        try:
            fn()
            print(f"PASS {fn.__name__}")
            passed += 1
        except AssertionError as exc:
            print(f"FAIL {fn.__name__}: {exc}")
        except Exception as exc:  # noqa: BLE001
            import traceback
            print(f"ERROR {fn.__name__}: {exc!r}")
            traceback.print_exc()
    print(f"\n{passed}/{len(funcs)} pruebas correctas")
    sys.exit(0 if passed == len(funcs) else 1)
