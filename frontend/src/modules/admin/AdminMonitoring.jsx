import { useCallback } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Action, Badge, Card, DataTable, FilterBar, Page, Stat } from "../manager/components/ManagerUI";
import { useManagerList } from "../manager/hooks/useManagerList";
import { LoadState } from "./AdminShared";
import { getAdmin } from "./adminApi";
import { monitoring, statusTones } from "./adminMonitoringData";

const loadApartments = () => getAdmin("apartments");

export default function AdminMonitoring({ section }) {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { title, subtitle, fields, details } = monitoring[section];
  const load = useCallback(() => getAdmin("tracking/" + section), [section]);
  const { items: rows, loading, error, refresh } = useManagerList(load, "Could not load " + title.toLowerCase() + ".");
  const apartments = useManagerList(loadApartments, "Could not load apartment filters.");
  const search = params.get("q") || "";
  const property = params.get("property") || "";
  const status = params.get("status") || "";
  const suffix = params.size ? "?" + params.toString() : "";
  const base = "/admin/" + section;
  const statusOptions = [...new Set(rows.map(row => row.status))].sort();
  const columns = [
    { key: "id", label: "ID" },
    { key: "name", label: "Name", render: row => <Link className="fx-text-link" to={base + "/" + row.id + suffix}>{row.name}</Link> },
    { key: "property", label: "Apartment", render: row => row.property || "Unassigned" },
    ...Object.entries(fields).map(([key, label]) => ({ key, label, render: row => row[key] ?? "—" })),
    { key: "status", label: "Status", render: row => <Badge tone={statusTones[row.status]}>{row.status}</Badge> },
  ];

  function filter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  if (id) {
    const row = rows.find(item => String(item.id) === id);
    return <Page title={row?.name || title} subtitle={row ? row.id + " · " + (row.property || "Unassigned") : subtitle}
      action={<Action variant="secondary" to={base + suffix}>Back to {title.toLowerCase()}</Action>}>
      {loading || error ? <LoadState loading={loading} error={error} retry={refresh} />
      : row ? <><Card title="Record details">
        <Badge tone={statusTones[row.status]}>{row.status}</Badge>
        <dl className="fx-detail-grid admin-monitoring-details">
          {Object.entries({ ...fields, ...details }).map(([key, label]) => <div key={key}>
            <dt>{label}</dt><dd>{row[key] ?? "—"}</dd>
          </div>)}
        </dl>
        {row.notes && <><hr /><h3>Description</h3><p>{row.notes}</p></>}
        {row.managerNotes && <p><strong>Manager notes</strong> {row.managerNotes}</p>}
        {section === "reviews" && <Action variant="secondary" to={"/admin/tickets/" + row.ticketId}>Open ticket</Action>}
        {row.propertyId != null && <Action variant="secondary" to={"/admin/apartments/" + row.propertyId}>Open apartment</Action>}
      </Card>
      {section === "tickets" && <LinkedHistory key={id} endpoint={"tracking/tickets/" + id + "/activity"} ticket />}
      {section === "assets" && <LinkedHistory key={id} endpoint={"tracking/assets/" + id + "/services"} />}
      {section === "billing" && <Card title="Invoices"><p>Fixora stores subscription configuration. Invoice history and payments are unavailable.</p></Card>}
      </> : <Card><p role="alert">This record could not be found.</p></Card>}
    </Page>;
  }

  const visible = rows.filter(row =>
    (!property || String(row.propertyId) === property) && (!status || row.status === status)
    && Object.values(row).some(value => String(value ?? "").toLowerCase().includes(search.trim().toLowerCase()))
  );
  return <Page title={title} subtitle={subtitle}>
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} /> : <>
      <div className="fx-stats">
        <Stat label="Records in view" value={visible.length} tone="dark" />
        <Stat label="Apartments in view" value={new Set(visible.map(row => row.propertyId).filter(id => id != null)).size} />
        {statusOptions.slice(0, 2).map(value => <Stat key={value} label={value}
          value={visible.filter(row => row.status === value).length} tone={statusTones[value]} />)}
      </div>
      <FilterBar search={search} onSearch={value => filter("q", value)} placeholder="Search records"
        filters={[{ label: "statuses", value: status, onChange: value => filter("status", value), options: statusOptions }]}
        action={<><select aria-label="Apartment" value={property} disabled={apartments.loading || !!apartments.error}
          onChange={event => filter("property", event.target.value)}>
          <option value="">All apartments</option>
          {apartments.items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>{(search || property || status) && <Action variant="secondary" onClick={() => setParams({})}>Clear filters</Action>}</>} />
      {apartments.error && <p role="alert">{apartments.error} <button onClick={apartments.refresh}>Retry</button></p>}
      <Card><p className="admin-table-cue">Scroll sideways to see more columns.</p>
        <DataTable rows={visible} columns={columns} scrollLabel={title + " table"} empty="No records match these filters." /></Card>
    </>}
  </Page>;
}

function LinkedHistory({ endpoint, ticket }) {
  const load = useCallback(() => getAdmin(endpoint), [endpoint]);
  const history = useManagerList(load, "Could not load the history.");
  return <Card title={ticket ? "Activity timeline" : "Service history"}>
    {history.loading ? <p role="status">Loading history…</p> : history.error ?
      <p role="alert">{history.error} <button onClick={history.refresh}>Retry</button></p> : history.items.length ?
        <ol className="admin-plain-list fx-stack">{history.items.map(item => <li key={item.id}>
          <strong>{ticket ? item.description : item.servicedOn}</strong>
          <p className="fx-muted">{ticket ? item.actor + " · " + new Date(item.happenedAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })
            : [item.notes, item.nextServiceOn && "Next service " + item.nextServiceOn].filter(Boolean).join(" · ")}</p>
        </li>)}</ol> : <p>No history recorded.</p>}
  </Card>;
}
