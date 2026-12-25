import { Link } from "react-router-dom";
import { Badge, DataTable } from "../components/ManagerUI";
import { ArrowRight } from "lucide-react";

export default function TicketTable({ tickets }) {
  return <DataTable columns={[
    { key: "id", label: "ID", render: row => <Link className="fx-text-link" to={`/manager/tickets/${row.id}`}>#{row.id}</Link> },
    { key: "title", label: "Title" }, { key: "location", label: "Location" }, { key: "category", label: "Category" },
    { key: "priority", label: "Priority", render: row => <Badge>{row.priority}</Badge> },
    { key: "status", label: "Status", render: row => <Badge>{row.status}</Badge> },
    { key: "assignedTo", label: "Assigned To", render: row => row.assignedTo || "—" },
    { key: "actions", label: "Actions", render: row => <Link className="fx-text-link" to={`/manager/tickets/${row.id}`}>View <ArrowRight size={15}/></Link> },
  ]} rows={tickets} empty="No tickets match these filters." />;
}
