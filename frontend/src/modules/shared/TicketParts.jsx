import { useCallback, useState } from "react";
import api from "../../lib/api";
import { useManagerList } from "../manager/hooks/useManagerList";
import { ResidentLoad } from "../residents/ResidentShared";

export default function TicketParts({ role, ticketId, requestAllowed = false }) {
  const path = "/" + role + "/maintenance-tickets/" + ticketId + "/parts";
  const load = useCallback(() => api.get(path).then(r => r.data), [path]);
  const parts = useManagerList(load, "Could not load parts requests.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(action, onSaved) {
    setBusy(true); setError("");
    try { await action(); onSaved?.(); await parts.refresh(); }
    catch (failure) { setError(failure.response?.data?.message || "Could not save the parts request."); }
    finally { setBusy(false); }
  }
  return <section><h3>Parts requests</h3>
    {error && <p role="alert">{error}</p>}
    <ResidentLoad source={parts} empty="No parts requested."><ul>{parts.items.map(item => <li key={item.id}>
      <strong>{item.part} × {item.quantity}</strong> · {item.status}<p>{item.notes}</p>
      {role === "manager" && item.status === "PENDING" && ["APPROVED", "REJECTED"].map(status =>
        <button key={status} type="button" disabled={busy} onClick={() => save(() => api.patch(path + "/" + item.id, { status }))}>{status === "APPROVED" ? "Approve" : "Reject"}</button>)}
    </li>)}</ul></ResidentLoad>
    {requestAllowed && <form onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const fields = Object.fromEntries(new FormData(form));
      save(() => api.post(path, { ...fields, quantity: Number(fields.quantity) }), () => form.reset());
    }}><fieldset disabled={busy}>
      <label>Part<input name="part" required maxLength={150} /></label>
      <label>Quantity<input name="quantity" type="number" min={1} max={999} defaultValue={1} required /></label>
      <label>Notes<textarea name="notes" maxLength={1000} /></label>
      <button>Request parts</button>
    </fieldset></form>}
  </section>;
}
