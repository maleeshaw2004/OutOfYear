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
      if (request !== latest.current) return;
      const status = err.response?.status;
      if (status === 401) setError("Your session has ended. Sign in again.");
      else if (status === 403) setError("You do not have permission to view these records.");
      else if (err.code === "ERR_NETWORK") setError("Could not reach Spring Boot. Check that the backend is running.");
      else if (err.code === "ECONNABORTED") setError("The request timed out. Please try again.");
      else setError(err.response?.data?.message || fallback);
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
