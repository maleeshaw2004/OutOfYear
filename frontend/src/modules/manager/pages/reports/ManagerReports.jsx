import { useState } from "react";
import { Boxes, Download, Ticket, UsersRound, Wrench } from "lucide-react";
import { Action, Badge, Card, DataTable, Page, Stat } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listAssets } from "../../services/assetService";
import { listResidents } from "../../services/residentDirectoryService";
import { listTechnicians } from "../../services/technicianDirectoryService";
import { listTickets } from "../../services/ticketService";

const reports = [
  { key: "tickets", title: "Repair tickets", description: "Status and location of maintenance work", icon: Ticket,
    load: listTickets, row: ticket => ({
      key: ticket.id, id: "#" + ticket.id, name: ticket.title, detail: ticket.location, status: ticket.status,
    }) },
  { key: "technicians", title: "Technicians", description: "Skills and current availability", icon: Wrench,
    load: listTechnicians, row: technician => ({
      key: technician.id, id: technician.id, name: technician.name,
      detail: technician.skills.join(", "), status: technician.status,
    }) },
  { key: "residents", title: "Residents", description: "Residents and their room assignments", icon: UsersRound,
    load: listResidents, row: resident => ({
      key: resident.id, id: resident.residentId, name: resident.name,
      detail: resident.block + " · " + resident.room, status: resident.status,
    }) },
  { key: "assets", title: "Equipment", description: "Equipment condition and warranty", icon: Boxes,
    load: listAssets, row: asset => ({
      key: asset.id, id: "AST-" + asset.id, name: asset.name,
      detail: [asset.block, asset.location, asset.condition].join(" · "), status: asset.warranty,
    }) },
];

const columns = [
  { key: "id", label: "ID" },
  { key: "name", label: "Name" },
  { key: "detail", label: "Details" },
  { key: "status", label: "Status", render: row => <Badge>{row.status}</Badge> },
];

function csvCell(value) {
  const text = String(value ?? "");
  // Open user-entered values as text in spreadsheet software.
  const safe = /^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export default function ManagerReports() {
  const [selected, setSelected] = useState("tickets");
  const report = reports.find(option => option.key === selected);

  return <Page title="Reports" subtitle="Review manager records and download them as CSV">
    <div className="fx-grid four">{reports.map(option => {
      const Icon = option.icon;
      return <button key={option.key} type="button"
        className={"fx-report-choice" + (selected === option.key ? " selected" : "")}
        onClick={() => setSelected(option.key)} aria-pressed={selected === option.key}>
        <span className="fx-icon-box"><Icon size={27} aria-hidden="true" /></span>
        <strong>{option.title}</strong><small>{option.description}</small>
      </button>;
    })}</div>
    <Report key={selected} report={report} />
  </Page>;
}

function Report({ report }) {
  const { items, loading, error, refresh } = useManagerList(report.load, "Could not load this report.");
  const [property, setProperty] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const isTicketReport = report.key === "tickets";
  const properties = new Map(isTicketReport ? items.map(ticket => [ticket.propertyId, ticket.propertyName]) : []);
  const invalidRange = Boolean(from && to && from > to);
  const matchingItems = items.filter(ticket => !isTicketReport || (!invalidRange
    && (!property || String(ticket.propertyId) === property)
    && (!from || (ticket.due && ticket.due >= from))
    && (!to || (ticket.due && ticket.due <= to))));
  const rows = matchingItems.map(item => {
    const row = report.row(item);
    return { ...row, displayId: row.id, id: row.key };
  });
  const counts = new Map();
  for (const row of rows) {
    counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  }
  const maxCount = Math.max(1, ...counts.values());

  function exportCsv() {
    const values = [["ID", "Name", "Details", "Status"],
      ...rows.map(row => [row.displayId, row.name, row.detail, row.status])];
    const csv = values.map(row => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fixora-" + report.key + ".csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <Card><p role="status">Loading report…</p></Card>;
  if (error) return <Card><p role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p></Card>;

  return <>
    {isTicketReport && <Card title="Filter repair tickets">
      <div className="fx-form-grid">
        <label className="fx-field">Property <select value={property} onChange={event => setProperty(event.target.value)}>
          <option value="">All properties</option>
          {[...properties].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        <label className="fx-field">Due from <input type="date" value={from} onChange={event => setFrom(event.target.value)} /></label>
        <label className="fx-field">Due through <input type="date" value={to} onChange={event => setTo(event.target.value)} /></label>
      </div>
      {invalidRange && <p role="alert">The end date must be on or after the start date.</p>}
    </Card>}
    <Card title={report.title + " overview"}
      action={<Action onClick={exportCsv} icon={Download} disabled={!rows.length}>Download CSV</Action>}>
      <div className="fx-stats fx-stats-inner">
        <Stat label="Total records" value={rows.length} />
        <Stat label="Different statuses" value={counts.size} tone="blue" />
      </div>
      <div className="fx-report-bars">{[...counts].map(([status, count]) => <div key={status}>
        <Badge>{status}</Badge>
        <div className="fx-meter" aria-hidden="true"><i style={{ width: count / maxCount * 100 + "%" }} /></div>
        <strong>{count}</strong>
      </div>)}</div>
    </Card>
    <Card title={report.title + " preview"}>
      <DataTable rows={rows.slice(0, 6)} columns={columns.map(column => column.key === "id"
        ? { ...column, render: row => row.displayId } : column)} empty={isTicketReport ? "No tickets match these filters." : "No records for this report yet."} />
      {rows.length > 6 && <p className="fx-muted">Showing 6 of {rows.length}. Download the CSV for the full list.</p>}
    </Card>
  </>;
}
