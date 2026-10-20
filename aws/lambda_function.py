"""Lambda CRUD para las 2 tablas DynamoDB del proyecto.

Tablas:
  * facturacion_idempotencia  (PK: idempotency_key)
  * log_eventos_facturacion   (PK: factura_id)

La tabla se elige con el campo ``tabla`` del cuerpo:
  - "idempotencia" -> facturacion_idempotencia
  - "eventos"      -> log_eventos_facturacion

Contrato (lo que envía el BFF):
  {
    "httpMethod": "GET" | "POST" | "PUT" | "DELETE",
    "body": "<json string>"      # siempre; incluye 'tabla' y los datos
  }

GET  : si viene la PK -> get_item; si no -> scan de la tabla.
POST : alta (put_item). PUT: modificación (put_item, sobrescribe completo).
DELETE: elimina por PK.
"""

import json
from decimal import Decimal

import boto3

dynamodb = boto3.resource("dynamodb")

# recurso lógico -> (nombre real de la tabla, atributo de la clave de partición)
TABLAS = {
    "idempotencia": ("facturacion_idempotencia", "idempotency_key"),
    "eventos": ("log_eventos_facturacion", "factura_id"),
}


def lambda_handler(event, context):
    metodo = event.get("httpMethod")
    try:
        # Los números llegan como Decimal para que DynamoDB los acepte.
        datos = json.loads(event.get("body") or "{}", parse_float=Decimal)
        if not isinstance(datos, dict):
            return respuesta(400, {"mensaje": "El cuerpo debe ser un objeto JSON."})

        recurso = datos.get("tabla")
        if recurso not in TABLAS:
            return respuesta(400, {"mensaje": "tabla inválida. Usa 'idempotencia' o 'eventos'."})
        nombre_tabla, pk = TABLAS[recurso]
        table = dynamodb.Table(nombre_tabla)

        if metodo == "GET":
            if datos.get(pk):
                item = table.get_item(Key={pk: datos[pk]}).get("Item")
                return respuesta(200, item) if item else respuesta(404, {"mensaje": "No encontrado"})
            return respuesta(200, table.scan().get("Items", []))

        if metodo in ("POST", "PUT"):
            item = {k: v for k, v in datos.items() if k != "tabla"}
            if not item.get(pk):
                return respuesta(400, {"mensaje": f"{pk} es obligatorio."})
            table.put_item(Item=item)
            estado = 201 if metodo == "POST" else 200
            return respuesta(estado, {"mensaje": "ok", "datos": item})

        if metodo == "DELETE":
            if not datos.get(pk):
                return respuesta(400, {"mensaje": f"{pk} es obligatorio."})
            table.delete_item(Key={pk: datos[pk]})
            return respuesta(200, {"mensaje": "eliminado"})

        return respuesta(400, {"mensaje": "Método HTTP no soportado"})
    except Exception as e:  # noqa: BLE001
        return respuesta(500, {"error": str(e)})


def _default(value):
    # DynamoDB devuelve números como Decimal; los pasamos a int/float para JSON.
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    raise TypeError


def respuesta(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "OPTIONS,POST,GET,PUT,DELETE",
        },
        "body": json.dumps(body, default=_default),
    }
