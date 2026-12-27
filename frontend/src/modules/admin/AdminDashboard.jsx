import { useEffect, useState } from "react";
import { Action, Badge, Card, Page, Stat } from "../manager/components/ManagerUI";
import { useManagerList } from "../manager/hooks/useManagerList";
import { AdminField, AdminMoney, LoadState } from "./AdminShared";
import { adminError, getAdmin } from "./adminApi";

const loadActivity = () => getAdmin("notifications");
const statusNames = { OPEN: "Open", ASSIGNED: "Assigned", IN_PROGRESS: "In Progress",
  PENDING_REVIEW: "Pending Review", COMPLETED: "Resolved", CANCELLED: "Cancelled" };

export default function AdminDashboard({ analytics = false }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  const [from, setFrom] = useState(today.slice(0, 7) + "-01");
  const [to, setTo] = useState(today);
  const [query, setQuery] = useState(() => ({ from, to }));
  const [result, setResult] = useState(null);
  const invalid = from > to;

  useEffect(() => {
    const controller = new AbortController();
    getAdmin("analytics", { params: query, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ query, data }); })
      .catch(failure => {
        if (!controller.signal.aborted) setResult({ query, error: adminError(failure, "Could not load analytics.") });
      });
    return () => controller.abort();
  }, [query]);

  const current = result?.query === query ? result : null;
  const data = current?.data;
  const totals = data?.totals;

  function filter(event) {
    event.preventDefault();
    if (!invalid) setQuery({ from, to });
  }

  function exportReport() {
    const cell = value => {
      const text = String(value ?? "");
      return '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text).replaceAll('"', '""') + '"';
    };
    const rows = [["From", "Through", "Ticket status", "Tickets"], ...data.tickets.map(row =>
      [query.from, query.to, statusNames[row.status] || row.status, row.count])];
    const url = URL.createObjectURL(new Blob([rows.map(row => row.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fixora-admin-ticket-report.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <Page title={analytics ? "Analytics" : "Dashboard"}
    subtitle={analytics ? "Maintenance activity across properties" : "Platform overview"}
    action={analytics && <Action onClick={exportReport} disabled={!data?.tickets.length}>Export ticket report</Action>}>
    <form className="fx-inline-form" onSubmit={filter}>
      <AdminField label="Tickets from" type="date" value={from} onChange={setFrom} required />
      <AdminField label="Tickets through" type="date" value={to} onChange={setTo} required />
      <Action type="submit" disabled={invalid}>Apply dates</Action>
    </form>
    {invalid && <p role="alert">The end date must be on or after the start date.</p>}
    {!data ? <LoadState loading={!current} error={current?.error} retry={() => setQuery({ ...query })} /> : <>
      <div className="fx-stats five">
        <Stat label="Total apartments" value={totals.apartments} tone="dark" />
        <Stat label="Active apartments" value={totals.active} />
        <Stat label="Total residents" value={totals.residents} tone="dark" />
        <Stat label="Tickets in range" value={data.tickets.reduce((count, row) => count + row.count, 0)} tone="blue" />
        <Stat label="Active monthly fees" value={<AdminMoney value={totals.fees} />} />
      </div>
      <div className="fx-grid detail">
        <Card title="Platform growth"><Growth rows={data.growth} /></Card>
        <Card title={analytics ? "Ticket status" : "Subscription status"}>
          {analytics ? <Bars rows={data.tickets.map(row => ({ ...row, name: statusNames[row.status] || row.status }))} />
            : <Subscriptions totals={totals} />}
        </Card>
      </div>
      <div className="fx-grid two">
        <Card title="Top apartments by tickets"><Bars rows={data.ranked} /></Card>
        <RecentActivity />
      </div>
    </>}
  </Page>;
}

function Growth({ rows }) {
  const max = Math.max(1, ...rows.map(row => row.apartments + row.residents));
  return <>
    <p className="fx-muted">New apartments and approved resident registrations by month</p>
    <div className="fx-chart" aria-hidden="true">{rows.map(row => <div key={row.month}>
      <b className="admin-bar-count">{row.apartments + row.residents}</b>
      <span style={{ height: (row.apartments + row.residents) / max * 75 + "%" }} />
      <small>{row.month}</small>
    </div>)}</div>
    <details className="admin-monthly-counts">
      <summary>Monthly counts</summary>
      {rows.length ? <table aria-label="Monthly apartment and approved resident counts">
        <thead><tr><th scope="col">Month</th><th scope="col">Apartments</th><th scope="col">Residents</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.month}>
          <th scope="row">{row.month}</th>
          <td data-zero={row.apartments === 0}>{row.apartments.toLocaleString()}</td>
          <td data-zero={row.residents === 0}>{row.residents.toLocaleString()}</td>
        </tr>)}</tbody>
      </table> : <p className="fx-muted">No monthly counts available.</p>}
    </details>
  </>;
}

function Subscriptions({ totals }) {
  const active = totals.apartments ? totals.active / totals.apartments * 100 : 0;
  const trial = totals.apartments ? totals.trial / totals.apartments * 100 : 0;
  const ring = totals.apartments
    ? "conic-gradient(var(--green) 0 " + active + "%, var(--amber) " + active + "% " + (active + trial) + "%, var(--red) 0)"
    : "var(--line)";
  return <div className="admin-status-layout">
    <div className="fx-donut" style={{ background: ring }}><span>{totals.apartments}<small>Total</small></span></div>
    <div className="fx-legend admin-legend">
      <div><Badge>Active</Badge><b>{totals.active}</b></div>
      <div><Badge tone="amber">Trial</Badge><b>{totals.trial}</b></div>
      <div><Badge tone="red">Suspended</Badge><b>{totals.suspended}</b></div>
    </div>
  </div>;
}

function Bars({ rows }) {
  if (!rows.length) return <p className="fx-muted">No tickets in this date range.</p>;
  const max = Math.max(1, ...rows.map(row => row.count));
  return <ul className="admin-activity">{rows.map((row, index) => <li key={index}>
    <div className="fx-workload-line"><span>{row.name}</span><b>{row.count}</b></div>
    <div className="fx-meter" aria-hidden="true"><i style={{ width: row.count / max * 100 + "%" }} /></div>
  </li>)}</ul>;
}

function RecentActivity() {
  const { items, loading, error, refresh } = useManagerList(loadActivity, "Could not load recent activity.");
  return <Card title="Recent activity" action={<Action variant="secondary" to="/admin/notifications">View all</Action>}>
    {loading ? <p role="status">Loading activity…</p> : error ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p>
      : items.length ? <ul className="admin-activity">{items.slice(0, 5).map(row => <li key={row.id}>
        <strong>{row.title}</strong><small className="fx-block">{row.body}</small>
      </li>)}</ul> : <p className="fx-muted">No recent activity.</p>}
  </Card>;
}
