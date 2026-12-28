import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Badge, Card, DataTable, FilterBar, Page, Stat } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { completeEvent, eventTypes, listEvents } from "../../services/eventService";

const eventTime = new Intl.DateTimeFormat("en-LK", {
  timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short",
});

export default function ManageEvents() {
  const { items, loading, error, refresh } = useManagerList(listEvents, "Could not load events.");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [saving, setSaving] = useState(null);
  const [actionError, setActionError] = useState("");
  const events = items.filter(event => event.title.toLowerCase().includes(search.trim().toLowerCase())
    && (!status || event.status === status) && (!type || event.type === type));
  const count = value => items.filter(event => event.status === value).length;

  async function complete(id) {
    setSaving(id);
    setActionError("");
    try {
      await completeEvent(id);
      await refresh();
    } catch (failure) {
      setActionError(failure.response?.data?.message || "Could not complete the event.");
    } finally {
      setSaving(null);
    }
  }

  return <Page title="Events" subtitle="Manage maintenance notices and property announcements"
    action={<Link className="fx-button" to="/manager/events/new"><Plus size={17} /> Create Event</Link>}>
    {actionError && <p role="alert">{actionError}</p>}
    {loading ? <p role="status">Loading events…</p> : error
      ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p>
      : <>
        <div className="fx-stats">
          <Stat label="Total Events" value={items.length} />
          <Stat label="Active" value={count("Active")} />
          <Stat label="Upcoming" value={count("Upcoming")} tone="blue" />
          <Stat label="Completed" value={count("Completed")} tone="gray" />
        </div>
        <FilterBar search={search} onSearch={setSearch} placeholder="Search by event title..." filters={[
          { label: "Status", value: status, onChange: setStatus, options: ["Active", "Upcoming", "Completed", "Cancelled"] },
          { label: "Event Types", value: type, onChange: setType, options: eventTypes },
        ]} />
        <Card title={"All Events (" + events.length + ")"}>
          <DataTable rows={events} empty={items.length ? "No events match your filters." : "No events published yet."} columns={[
            { key: "title", label: "Title", render: e => <div><strong>{e.title}</strong><small className="fx-block">{e.description}</small></div> },
            { key: "type", label: "Event Type", render: e => <Badge tone="blue">{e.type}</Badge> },
            { key: "area", label: "Affected Area", render: e => e.property + " · " + e.area },
            { key: "start", label: "Start (SL)", render: e => eventTime.format(new Date(e.start)) },
            { key: "end", label: "End (SL)", render: e => eventTime.format(new Date(e.end)) },
            { key: "status", label: "Status", render: e => <Badge>{e.status}</Badge> },
            { key: "actions", label: "Actions", render: e => e.status === "Active"
              ? <button className="fx-text-link" disabled={saving !== null} onClick={() => complete(e.id)}>
                {saving === e.id ? "Saving…" : "Complete"}
              </button> : "—" },
          ]} />
        </Card>
      </>}
  </Page>;
}
