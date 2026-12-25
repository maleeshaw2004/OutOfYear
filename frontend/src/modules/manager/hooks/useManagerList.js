import { useCallback, useEffect, useRef, useState } from "react";

export function useManagerList(fetchList, fallback) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const fetchItems = useCallback(() => {
    const request = ++latest.current;
    return fetchList().then(data => {
      if (request === latest.current) setItems(Array.isArray(data) ? data : []);
    }).catch(err => {
      if (request === latest.current) setError(err.response?.data?.message || fallback);
    }).finally(() => {
      if (request === latest.current) setLoading(false);
    });
  }, [fetchList, fallback]);

  useEffect(() => {
    fetchItems();
    return () => { latest.current += 1; };
  }, [fetchItems]);

  function refresh() {
    setLoading(true);
    setError("");
    return fetchItems();
  }

  return { items, loading, error, setError, refresh };
}
