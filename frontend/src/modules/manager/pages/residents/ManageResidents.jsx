import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { Avatar, Badge, Card, DataTable, FilterBar, Page, Stat } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listResidents, moveResidentOut } from "../../services/residentDirectoryService";

import ResidentApprovals from "./ResidentApprovals";

const columns = [
  { key: "name", label: "Resident", render: r => <div className="fx-person">
    <Avatar name={r.name} /><div><strong>{r.name}</strong><small>{r.residentId}</small></div>
  </div> },
  { key: "email", label: "Contact", render: r => <div>{r.email}<small className="fx-block">{r.phone}</small></div> },
  { key: "room", label: "Room", render: r => r.block + " · " + r.room },
  { key: "status", label: "Status", render: r => <Badge>{r.status}</Badge> },
  { key: "openTickets", label: "Open Tickets" },
  { key: "latestTicket", label: "Latest Ticket", render: r => r.latestTicket || "—" },
];

function countResidents(rows) {
  return new Set(rows.map(row => row.residentId)).size;
}

function csvCell(value) {
  // Keep spreadsheet software from interpreting contact details as formulas.
  const text = String(value ?? "").replace(/^\s*[=+@-]/, match => "'" + match);
  return '"' + text.replaceAll('"', '""') + '"';
}

export default function ManageResidents() {
  const [params] = useSearchParams();
  if (params.get("view") === "approvals") return <Page title="Residents" subtitle="Review pending resident applications"
    action={<Link className="fx-button secondary" to="/manager/residents">Back to residents</Link>}>
    <ResidentApprovals />
  </Page>;
  return <ResidentDirectory />;
}

function ResidentDirectory() {
  const { items, loading, error, refresh } = useManagerList(listResidents, "Could not load residents.");
  const [search, setSearch] = useState("");
  const [block, setBlock] = useState("");
  const [status, setStatus] = useState("");
  const [moving, setMoving] = useState(null);
  const [moveError, setMoveError] = useState("");

  async function moveOut(row) {
    if (!window.confirm("Move " + row.name + " out and free this room?")) return;
    setMoving(row.id);
    setMoveError("");
    try {
      await moveResidentOut(row.id);
      await refresh();
    } catch (failure) {
      setMoveError(failure.response?.data?.message || "Could not record move-out.");
    } finally {
      setMoving(null);
    }
  }

  const actions = { key: "moveOut", label: "Actions", render: row => row.canMoveOut
    ? <button type="button" className="fx-button secondary" disabled={moving !== null}
        onClick={() => moveOut(row)}>{moving === row.id ? "Saving…" : "Move out"}</button>
    : row.movedOutDate && <small>Moved out {row.movedOutDate}</small> };

  const query = search.trim().toLowerCase();
  const blocks = [...new Set(items.map(row => row.block))].sort();
  const residents = items.filter(row =>
    [row.residentId, row.name, row.email, row.room].some(value =>
      String(value ?? "").toLowerCase().includes(query)
    ) && (!block || row.block === block) && (!status || row.status === status)
  );

  function exportCsv() {
    const rows = [
      ["ID", "Name", "Email", "Phone", "Block", "Room", "Status"],
      ...residents.map(r => [r.residentId, r.name, r.email, r.phone, r.block, r.room, r.status]),
    ];
    const csv = rows.map(row => row.map(csvCell).join(",")).join("\n");
    const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "fixora-residents.csv";
    link.click();
    URL.revokeObjectURL(href);
  }

  return <Page title="Residents" subtitle="Manage resident details and room assignments"
    action={<div className="fx-actions"><Link className="fx-button secondary" to="/manager/residents?view=approvals">Review applications</Link><Link className="fx-button" to="/manager/residents/new"><Plus size={17} /> Add Resident</Link></div>}>
    {loading ? <p role="status">Loading residents…</p> : error
      ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p>
      : <>
        <div className="fx-stats">
          <Stat label="Total Residents" value={countResidents(items)} note={new Set(items.map(r => r.buildingId)).size + " buildings"} tone="dark" />
          <Stat label="Active" value={countResidents(items.filter(r => r.status === "Active"))} note="Currently staying" />
          <Stat label="Pending" value={countResidents(items.filter(r => r.status === "Pending"))} note="Awaiting approval or move-in" tone="amber" />
          <Stat label="With Open Tickets" value={countResidents(items.filter(r => r.openTickets > 0))} tone="blue" />
        </div>
        <FilterBar search={search} onSearch={setSearch} placeholder="Search by resident ID, name, email or room..."
          filters={[
            { label: "Blocks", value: block, onChange: setBlock, options: blocks },
            { label: "Status", value: status, onChange: setStatus, options: ["Active", "Pending", "Inactive", "Moved Out"] },
          ]}
          action={<button className="fx-button secondary" disabled={!residents.length} onClick={exportCsv}>Export</button>} />
        {moveError && <p role="alert">{moveError}</p>}
        <Card><DataTable rows={residents} columns={[...columns, actions]}
          empty={items.length ? "No residents match your filters." : "No residents have been added yet."} /></Card>
      </>}
  </Page>;
}
