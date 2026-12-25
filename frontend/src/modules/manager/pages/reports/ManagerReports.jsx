import { useState } from "react";
import { Boxes, Download, FileChartColumn, Ticket, UsersRound, Wrench } from "lucide-react";
import { useManagerData } from "../../context/ManagerContext";
import { Action, Badge, Card, HelpPanel, Page, Stat } from "../../components/ManagerUI";

const reportOptions = [
  { key: "tickets", title: "Repair tickets", description: "What needs fixing and what is complete", icon: Ticket },
  { key: "technicians", title: "Technicians", description: "Who is available and who has work", icon: Wrench },
  { key: "residents", title: "Residents", description: "People and their room assignments", icon: UsersRound },
  { key: "assets", title: "Equipment", description: "Asset condition and warranty", icon: Boxes },
];

export default function ManagerReports() {
  const { data } = useManagerData();
  const [selected, setSelected] = useState("tickets");
  const active = reportOptions.find(option => option.key === selected);
  const rows = {
    tickets: data.tickets.map(item => ({ id: item.id, name: item.title, detail: item.location, status: item.status })),
    technicians: data.technicians.map(item => ({ id: item.id, name: item.name, detail: item.skills.join(", "), status: item.status })),
    residents: data.residents.map(item => ({ id: item.id, name: item.name, detail: `${item.block} · ${item.room}`, status: item.status })),
    assets: data.assets.map(item => ({ id: item.id, name: item.name, detail: `${item.block} · ${item.location}`, status: item.warranty })),
  }[selected];
  const statusCounts = [...new Set(rows.map(row => row.status))].map(status => ({ status, count: rows.filter(row => row.status === status).length }));
  const maxCount = Math.max(1, ...statusCounts.map(item => item.count));
  function exportCsv() {
    const values = [["ID", "Name", "Details", "Status"], ...rows.map(row => [row.id, row.name, row.detail, row.status])];
    const csv = values.map(row => row.map(cell => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `fixora-${selected}.csv`; link.click(); URL.revokeObjectURL(url);
  }
  return <Page title="Reports" subtitle="Choose what you want to review, then download it" action={<Action onClick={exportCsv} icon={Download}>Download CSV</Action>}>
    <HelpPanel title="Choose a report">Select a topic below. The preview and chart update immediately with the information currently in this workspace.</HelpPanel>
    <div className="fx-grid four">{reportOptions.map(option => { const Icon = option.icon; return <button key={option.key} className={`fx-report-choice ${selected === option.key ? "selected" : ""}`} onClick={() => setSelected(option.key)} aria-pressed={selected === option.key}><span className="fx-icon-box"><Icon size={27}/></span><strong>{option.title}</strong><small>{option.description}</small></button>; })}</div>
    <div className="fx-grid detail"><Card title={`${active.title} overview`}><div className="fx-stats fx-stats-inner"><Stat label="Total records" value={rows.length}/><Stat label="Different statuses" value={statusCounts.length} tone="blue"/></div><div className="fx-report-bars">{statusCounts.map(item => <div key={item.status}><Badge>{item.status}</Badge><div className="fx-meter"><i style={{ width: `${item.count / maxCount * 100}%` }}/></div><strong>{item.count}</strong></div>)}</div></Card><Card title="What you can do"><div className="fx-visual-card"><span className="fx-icon-box"><FileChartColumn size={28}/></span><div><h3>Review the numbers</h3><p>Use this summary to spot work that needs attention.</p></div></div><div className="fx-visual-card"><span className="fx-icon-box"><Download size={28}/></span><div><h3>Share the list</h3><p>Download a CSV file to open in a spreadsheet.</p></div></div></Card></div>
    <Card title={`${active.title} preview`}><div className="fx-table-wrap"><table className="fx-table"><thead><tr><th>ID</th><th>Name</th><th>Details</th><th>Status</th></tr></thead><tbody>{rows.slice(0, 6).map(row => <tr key={row.id}><td>{row.id}</td><td>{row.name}</td><td>{row.detail}</td><td><Badge>{row.status}</Badge></td></tr>)}</tbody></table></div>{rows.length > 6 && <p className="fx-muted">Showing 6 of {rows.length}. Download the CSV for the full list.</p>}</Card>
  </Page>;
}
