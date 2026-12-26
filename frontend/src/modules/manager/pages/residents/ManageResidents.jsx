import { useState } from "react";
import { Link } from "react-router-dom";
import { useManagerData } from "../../context/ManagerContext";
import { Avatar, Badge, Card, DataTable, FilterBar, Page, Stat } from "../../components/ManagerUI";
import { Plus } from "lucide-react";

export default function ManageResidents() {
  const { data } = useManagerData(); const [search, setSearch] = useState(""); const [block, setBlock] = useState(""); const [status, setStatus] = useState("");
  const query = search.trim().toLowerCase();
  const residents = data.residents.filter(r =>
    [r.id, r.name, r.email, r.room].some(value =>
      String(value ?? "").toLowerCase().includes(query)
    ) &&
    (!block || r.block === block) &&
    (!status || r.status === status)
  );
  function exportCsv() { const rows = [["ID", "Name", "Email", "Phone", "Block", "Room", "Status"], ...residents.map(r => [r.id, r.name, r.email, r.phone, r.block, r.room, r.status])]; const csv = rows.map(row => row.map(value => `"${String(value || "").replaceAll('"', '""')}"`).join(",")).join("\n"); const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); link.download = "fixora-residents.csv"; link.click(); URL.revokeObjectURL(link.href); }
  return <Page title="Residents" subtitle="Manage resident details and room assignments" action={<Link className="fx-button" to="/manager/residents/new"><Plus size={17}/> Add Resident</Link>}><div className="fx-stats"><Stat label="Total Residents" value={data.residents.length} note={`${data.blocks.length} buildings`} tone="dark"/><Stat label="Active" value={data.residents.filter(r => r.status === "Active").length} note="Currently staying"/><Stat label="Pending Move-in" value={data.residents.filter(r => r.status === "Pending").length} note="Upcoming arrivals" tone="amber"/><Stat label="With Open Tickets" value={data.residents.filter(r => data.tickets.some(t => t.reporter === r.name && !["Closed", "Resolved"].includes(t.status))).length} tone="blue"/></div><FilterBar search={search} onSearch={setSearch} placeholder="Search by resident ID, name, email or room..." filters={[{ label: "Blocks", value: block, onChange: setBlock, options: ["Block A", "Block B", "Block C", "Block D"] }, { label: "Status", value: status, onChange: setStatus, options: ["Active", "Pending", "Inactive"] }]} action={<button className="fx-button secondary" onClick={exportCsv}>Export</button>} /><Card><DataTable rows={residents} columns={[{ key: "name", label: "Resident", render: r => <div className="fx-person"><Avatar name={r.name}/><div><strong>{r.name}</strong><small>{r.id}</small></div></div> }, { key: "email", label: "Contact", render: r => <div>{r.email}<small className="fx-block">{r.phone}</small></div> }, { key: "room", label: "Room", render: r => `${r.block} · ${r.room}` }, { key: "status", label: "Status", render: r => <Badge>{r.status}</Badge> }, { key: "open", label: "Open Tickets", render: r => data.tickets.filter(t => t.reporter === r.name && !["Closed", "Resolved"].includes(t.status)).length }, { key: "latest", label: "Latest Ticket", render: r => data.tickets.find(t => t.reporter === r.name)?.title || "—" }]} /></Card></Page>;
}
