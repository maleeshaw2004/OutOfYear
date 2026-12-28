import { useState } from "react";
import { useManagerList } from "../../hooks/useManagerList";
import { listTickets } from "../../services/ticketService";
import { Card, FilterBar, Page } from "../../components/ManagerUI";
import TicketTable from "../../components/TicketTable";

export default function ManageTickets() {
  const { items, loading, error, refresh } = useManagerList(listTickets, "Could not load tickets.");
  const options = field => [...new Set(items.map(ticket => ticket[field]).filter(Boolean))].sort();
  const [search, setSearch] = useState(""); const [status, setStatus] = useState(""); const [priority, setPriority] = useState(""); const [block, setBlock] = useState(""); const [category, setCategory] = useState("");
  const tickets = items.filter(t => `${t.id} ${t.title}`.toLowerCase().includes(search.trim().replace(/^#/, "").toLowerCase()) && (!status || t.status === status) && (!priority || t.priority === priority) && (!block || t.block === block) && (!category || t.category === category));
  return <Page title="Tickets" subtitle="Manage all maintenance tickets"><FilterBar search={search} onSearch={setSearch} placeholder="Search by ID or title..." filters={[{ label: "Status", value: status, onChange: setStatus, options: options("status") }, { label: "Priority", value: priority, onChange: setPriority, options: ["Low", "Medium", "High", "Urgent"] }, { label: "Blocks", value: block, onChange: setBlock, options: options("block") }, { label: "Category", value: category, onChange: setCategory, options: options("category") }]} /><Card>{loading ? <p role="status">Loading tickets…</p> : error
    ? <p role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p>
    : <TicketTable tickets={tickets} />}</Card></Page>;
}
