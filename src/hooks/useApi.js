import { useCallback, useEffect, useState } from "react";

/**
 * Hook genérico para peticiones GET: expone data/loading/error y refetch.
 * `fetcher` debe ser una función estable (useCallback) que retorna una promesa.
 */
export default function useApi(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      setError(err.message || "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, refetch: load, setData };
}
