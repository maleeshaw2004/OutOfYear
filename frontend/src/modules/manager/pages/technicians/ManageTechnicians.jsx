import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Avatar, Badge, Card, Page, Stat } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listTechnicians } from "../../services/technicianDirectoryService";

export default function ManageTechnicians() {
  const { items, loading, error, refresh } = useManagerList(listTechnicians, "Could not load technicians.");
  const count = status => items.filter(technician => technician.status === status).length;

  return <Page title="Technicians" subtitle="Manage technicians, skills and availability"
    action={<Link className="fx-button" to="/manager/technicians/new"><Plus size={17} /> Add Technician</Link>}>
    {loading ? <p role="status">Loading technicians…</p> : error
      ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p>
      : <>
        <div className="fx-stats">
          <Stat label="Total Technicians" value={items.length} tone="dark" />
          <Stat label="Available Now" value={count("Available")} />
          <Stat label="On Work" value={count("On Work")} tone="amber" />
          <Stat label="Unavailable" value={count("Unavailable") + count("Inactive")} tone="red" />
          <Stat label="Pending Acceptance" value={count("Pending")} tone="blue" />
        </div>
        {!items.length && <Card><p className="fx-empty">No technicians assigned to your properties yet.</p></Card>}
        <div className="fx-grid two">{items.map(tech => <Card key={tech.id}>
          <div className="fx-person">
            <Avatar name={tech.name} />
            <div><h2>{tech.name}</h2><small>{tech.id}</small></div>
            <Badge tone={tech.status === "Unavailable" || tech.status === "Inactive" ? "red" : undefined}>{tech.status}</Badge>
          </div>
          <p>{tech.email}{tech.phone && " · " + tech.phone}</p>
          <p>{tech.qualification} · {tech.experience} years of experience</p>
          <div className="fx-skills">Skills: {tech.skills.map(skill => <Badge key={skill} tone="blue">{skill}</Badge>)}</div>
          <div className="fx-workload-line"><span>Workload</span><strong>{tech.workload} open</strong>
            <span>Completed <b>{tech.completed}</b></span>
          </div>
        </Card>)}</div>
      </>}
  </Page>;
}
