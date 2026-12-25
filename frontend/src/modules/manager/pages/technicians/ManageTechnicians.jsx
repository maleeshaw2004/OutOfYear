import { Link } from "react-router-dom";
import { useManagerData } from "../../context/ManagerContext";
import { Avatar, Badge, Card, Page, Stat } from "../../components/ManagerUI";
import { Plus } from "lucide-react";

export default function ManageTechnicians() {
  const { data } = useManagerData();
  return <Page title="Technicians" subtitle="Manage technicians, skills and availability" action={<Link className="fx-button" to="/manager/technicians/new"><Plus size={17}/> Add Technician</Link>}><div className="fx-stats"><Stat label="Total Technicians" value={data.technicians.length} tone="dark"/><Stat label="Available Now" value={data.technicians.filter(t => t.status === "Available").length}/><Stat label="On Work" value={data.technicians.filter(t => t.status === "On Work").length} tone="amber"/><Stat label="On Leave" value={data.technicians.filter(t => t.status === "On Leave").length} tone="red"/></div><div className="fx-grid two">{data.technicians.map(tech => <Card key={tech.id}><div className="fx-person"><Avatar name={tech.name}/><div><h2>{tech.name}</h2><small>{tech.id}</small></div><Badge>{tech.status}</Badge></div><div className="fx-skills">Skills: {tech.skills.map(skill => <Badge key={skill} tone="blue">{skill}</Badge>)}</div><div className="fx-workload-line"><span>Workload</span><strong>{tech.workload} tickets</strong><span>Performance <b>{tech.performance}/100</b></span></div><div className="fx-meter"><i style={{ width: `${Math.min(tech.workload * 8, 100)}%` }} /></div></Card>)}</div></Page>;
}
