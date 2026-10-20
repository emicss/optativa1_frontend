import { useEffect, useRef, useState } from "react";
import {
  applyBillingAction,
  createInitialBillingState,
} from "../utils/invoices.js";
import { api, mergeNoSql, syncNoSql } from "../data/api.js";
import { USAR_AWS } from "../config.js";

export default function useInvoices() {
  const [state, setState] = useState(() => createInitialBillingState());
  const current = useRef(state);
  const [backendError, setBackendError] = useState("");
  const [syncError, setSyncError] = useState("");

  useEffect(() => {
    if (!USAR_AWS) return;
    let active = true;
    (async () => {
      try {
        const grouped = await api.estado();
        if (!active) return;
        const merged = mergeNoSql(current.current, grouped);
        current.current = merged;
        setState(merged);
      } catch {
        if (active)
          setBackendError(
            "No se pudieron leer idempotencia/eventos de DynamoDB.",
          );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function run(type, payload) {
    const base = current.current;
    const transaction = applyBillingAction(base, { type, payload });
    if (transaction.result.ok) {
      current.current = transaction.state;
      setState(transaction.state);
      if (USAR_AWS) {
        // Persistencia en segundo plano de eventos/idempotencia.
        syncNoSql(base, transaction.state)
          .then((result) => {
            if (result.errors.length)
              setSyncError(
                "No se guardaron algunos eventos/idempotencia en DynamoDB.",
              );
          })
          .catch(() =>
            setSyncError(
              "No se guardaron algunos eventos/idempotencia en DynamoDB.",
            ),
          );
      }
    }
    return transaction.result;
  }

  return {
    ...state,
    backendError,
    syncError,
    clearSyncError: () => setSyncError(""),
    clearBackendError: () => setBackendError(""),
    createInvoice: (payload) => run("CREATE_INVOICE", payload),
    validateInvoice: (factura_id) => run("VALIDATE_INVOICE", { factura_id }),
    stampInvoice: (factura_id, idempotency_key) =>
      run("STAMP_INVOICE", { factura_id, idempotency_key }),
    cancelInvoice: (factura_id, reason) =>
      run("CANCEL_INVOICE", { factura_id, reason }),
    addClient: (payload) => run("ADD_CLIENT", payload),
    addService: (payload) => run("ADD_SERVICE", payload),
    assignCharacteristic: (
      servicio_id,
      caracteristica_id,
      valor_caracteristica,
    ) =>
      run("ASSIGN_CHARACTERISTIC", {
        servicio_id,
        caracteristica_id,
        valor_caracteristica,
      }),
  };
}
