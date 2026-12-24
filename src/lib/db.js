import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

export async function listAll(entity, query = {}, opts = {}) {
  const res = await base44.entities[entity].filter(query, {
    sort: opts.sort || "-created_date",
    limit: opts.limit || 300,
  });
  if (Array.isArray(res)) return res;
  return res?.items || [];
}

export async function countAll(entity, query = {}) {
  return base44.entities[entity].count(query);
}

export function useAsync(fn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fnRef.current();
      setData(result);
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, reload: load };
}