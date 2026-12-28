import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../../lib/api";
import { Card } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { ResidentLoad } from "../../../residents/ResidentShared";

export default function AssetTickets({ id }) {
  const path = "/manager/assets/" + id;
  const loadTickets = useCallback(() => api.get(path + "/tickets").then(r => r.data), [path]);
  const loadOptions = useCallback(() => api.get(path + "/ticket-options").then(r => [r.data]), [path]);
  const tickets = useManagerList(loadTickets, "Could not load linked tickets.");
  const options = useManagerList(loadOptions, "Could not load ticket options.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { assignment, ...fields } = Object.fromEntries(new FormData(form));
    const [residentId, unitId] = assignment.split("/").map(Number);
    setBusy(true); setError("");
    try {
      await api.post(path + "/tickets", { ...fields, residentId, unitId });
      form.reset();
      await tickets.refresh();
    } catch (failure) { setError(failure.response?.data?.message || "Could not create the ticket."); }
    finally { setBusy(false); }
  }
  return <Card title="Linked maintenance tickets">
    <ResidentLoad source={tickets} empty="No tickets linked to this asset."><ul>{tickets.items.map(ticket =>
      <li key={ticket.id}><Link to={"/manager/tickets/" + ticket.id}>#{ticket.id} · {ticket.title}</Link> · {ticket.status.replaceAll("_", " ")}</li>)}</ul></ResidentLoad>
    <details><summary>Create a ticket for this asset</summary>
      <ResidentLoad source={options} empty="No ticket options available.">
        {options.items[0]?.residents.length ? <form className="fx-stack" onSubmit={submit}><fieldset disabled={busy} className="fx-stack">
          <label>Resident and room<select name="assignment" required defaultValue=""><option value="">Choose a room</option>
            {options.items[0].residents.map(r => <option key={r.residentId + "/" + r.unitId} value={r.residentId + "/" + r.unitId}>{r.name} · Room {r.room}</option>)}</select></label>
          <label>Issue title<input name="title" maxLength={150} required /></label>
          <label>Category<select name="category" required>{options.items[0].categories.map(category => <option key={category}>{category}</option>)}</select></label>
          <label>Priority<select name="priority" defaultValue="MEDIUM">{["LOW","MEDIUM","HIGH","URGENT"].map(priority => <option key={priority}>{priority}</option>)}</select></label>
          <label>Description<textarea name="description" maxLength={4000} required /></label>
          {error && <p role="alert">{error}</p>}<button className="fx-button">Create ticket</button>
        </fieldset></form> : <p>No approved residents in this building.</p>}
      </ResidentLoad>
    </details>
  </Card>;
}
