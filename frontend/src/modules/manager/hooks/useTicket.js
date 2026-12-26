import { useEffect, useState } from "react";
import { getTechnicians, getTicket, ticketError } from "../services/ticketService";

export function useTicket(id, loadTechnicians = false) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      try {
        const ticket = await getTicket(id, signal);
        const technicians = loadTechnicians && ticket.open
          ? await getTechnicians(id, signal) : [];
        if (!signal.aborted) setResult({ id, ticket, technicians });
      } catch (error) {
        if (!signal.aborted) setResult({ id, error: ticketError(error) });
      }
    }
    load();
    return () => controller.abort();
  }, [id, loadTechnicians]);

  return result?.id === id ? result : null;
}
