import { useState } from "react";
import { useManagerData } from "../../context/ManagerContext";
import { Card, FilterBar, Page } from "../../components/ManagerUI";
import TicketTable from "../../components/TicketTable";

export default function ManageTickets() {
  const { data } = useManagerData();
  const [search, setSearch] = useState(""); const [status, setStatus] = useState(""); const [priority, setPriority] = useState(""); const [block, setBlock] = useState(""); const [category, setCategory] = useState("");
  const tickets = data.tickets.filter(t => `${t.id} ${t.title}`.toLowerCase().includes(search.toLowerCase()) && (!status || t.status === status) && (!priority || t.priority === priority) && (!block || t.block === block) && (!category || t.category === category));
  return <Page title="Tickets" subtitle="Manage all maintenance tickets"><FilterBar search={search} onSearch={setSearch} placeholder="Search by ID or title..." filters={[{ label: "Status", value: status, onChange: setStatus, options: ["Open", "In Progress", "On Hold", "Resolved", "Closed"] }, { label: "Priority", value: priority, onChange: setPriority, options: ["Low", "Medium", "High", "Urgent"] }, { label: "Blocks", value: block, onChange: setBlock, options: ["Block A", "Block B", "Block C", "Block D"] }, { label: "Category", value: category, onChange: setCategory, options: ["AC", "Plumbing", "Electrical", "Carpentry", "Internet"] }]} /><Card><TicketTable tickets={tickets} /></Card></Page>;
}
