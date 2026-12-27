import { Link } from "react-router-dom";
import { useEffect, useReducer, useState } from "react";
import api from "../../../../lib/api";
import { ManagerLayout } from "../../layouts/ManagerLayout";
import { DataTable, Action, Avatar, Badge, Card, HelpPanel, Page, Stat } from "../../components/ManagerUI";
import { ArrowRight, CalendarDays, ClipboardList, Droplets, Plus, UsersRound, Wrench, Zap } from "lucide-react";

const statuses = {
  OPEN: "Open", ASSIGNED: "Assigned", IN_PROGRESS: "In Progress",
  PENDING_REVIEW: "Pending Review",
  COMPLETED: "Resolved", CANCELLED: "Cancelled",
};

function validDashboard(data) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const text = s => typeof s === "string" && s.trim().length > 0;
  return data && count(data.residentCount) && count(data.unread) && count(data.overdue)
    && data.counts && !Array.isArray(data.counts) && typeof data.counts === "object"
    && Object.entries(data.counts).every(([key,n]) => Object.hasOwn(statuses,key) && count(n))
    && Array.isArray(data.trend) && data.trend.length === 6
    && data.trend.every(m => text(m.label) && count(m.count))
    && Array.isArray(data.technicians) && data.technicians.every(t => count(t.id) && text(t.name) && count(t.assigned))
    && Array.isArray(data.events) && data.events.every(e => count(e.id) && text(e.title) && text(e.type) && text(e.area) && Number.isFinite(Date.parse(e.start)))
    && Array.isArray(data.tickets) && data.tickets.every(t => count(t.id) && text(t.title) && text(t.priority) && Object.hasOwn(statuses,t.status));
}

export default function ManagerDashboard() {
  const [revision, refresh] = useReducer(n => n + 1, 0);
  const [result, setResult] = useState(null);
  const current = result?.revision === revision ? result : null;
  useEffect(() => {
    const controller = new AbortController();
    api.get("/manager/dashboard", { signal: controller.signal, timeout: 15000 })
      .then(({ data }) => {
        if (!validDashboard(data)) throw new Error("Invalid dashboard response");
        if (!controller.signal.aborted) setResult({ data, revision });
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        const denied = [401,403].includes(error.response?.status);
        setResult({ revision, error: denied ? "Sign in again with a manager account." : "Could not load the dashboard. Please try again." });
      });
    return () => controller.abort();
  }, [revision]);

  return <ManagerLayout unread={current?.data?.unread ?? 0}>
    <Page title="Dashboard" subtitle="Overview of maintenance activities"
      action={<Action onClick={refresh} disabled={!current}>Refresh</Action>}>
      {!current ? <p role="status">Loading dashboard…</p> :
        current.error ? <p role="alert">{current.error} <Link to="/manager/login">Sign in</Link></p> :
        <Overview data={current.data} />}
    </Page>
  </ManagerLayout>;
}

function Overview({ data }) {
  const { counts, trend, tickets } = data;
  const total = Object.values(counts).reduce((sum,n) => sum + n, 0);
  const open = counts.OPEN ?? 0;
  const resolved = counts.COMPLETED ?? 0;
  const maxTrend = Math.max(1, ...trend.map(month => month.count));
  return <>
    <HelpPanel title="Your work at a glance">Review recent repairs and upcoming notices. Refresh to see the latest changes.</HelpPanel>
    <div className="fx-grid three"><Card><div className="fx-visual-card"><span className="fx-icon-box"><ClipboardList size={30}/></span><div><h2>Review repairs</h2><p>{open} {open === 1 ? "request is" : "requests are"} open</p><Action to="/manager/tickets" variant="secondary">Open tickets</Action></div></div></Card><Card><div className="fx-visual-card"><span className="fx-icon-box"><UsersRound size={30}/></span><div><h2>Residents</h2><p>{data.residentCount} people in the directory</p><Action to="/manager/residents" variant="secondary">View residents</Action></div></div></Card><Card><div className="fx-visual-card"><span className="fx-icon-box"><CalendarDays size={30}/></span><div><h2>Plan maintenance</h2><p>See upcoming due dates</p><Action to="/manager/calendar" variant="secondary">Open calendar</Action></div></div></Card></div>
    <Card title="Active Events & Notices" action={<Link className="fx-button" to="/manager/events/new"><Plus size={17}/> New Event</Link>}><div className="fx-event-strip">{!data.events.length && <p>No active or upcoming events.</p>}{data.events.map(event => <Link to="/manager/events" className={`fx-event-tile ${event.type.toLowerCase().replace(" ", "-")}`} key={event.id}><strong>{event.type === "Water Cut" ? <Droplets size={18}/> : event.type === "Power Cut" ? <Zap size={18}/> : <Wrench size={18}/>} {event.title}</strong><span>{event.area} · {new Date(event.start).toLocaleDateString()}</span></Link>)}<Link to="/manager/calendar" className="fx-event-tile calendar"><strong><CalendarDays size={18}/> Maintenance Calendar</strong><span>View scheduled work <ArrowRight size={15}/></span></Link></div></Card>
    <div className="fx-stats five"><Stat label="Total Tickets" value={total} note="All maintenance requests" /><Stat label="Open" value={open} tone="blue" /><Stat label="In Progress" value={counts.IN_PROGRESS ?? 0} tone="amber" /><Stat label="Resolved" value={resolved} /><Stat label="Overdue" value={data.overdue} tone="red" /></div>
    <div className="fx-grid three"><Card title="Ticket Status Overview"><div className="fx-donut" style={{ "--progress": `${total ? resolved / total * 100 : 0}%` }}><span>{total}<small>Tickets</small></span></div><div className="fx-legend">{Object.entries(statuses).map(([status,label]) => <div key={status}><Badge>{label}</Badge><strong>{counts[status] ?? 0}</strong></div>)}</div></Card><Card title="Repairs due by month"><div className="fx-chart">{trend.map(month => <div key={month.label}><span title={`${month.count} repairs due`} style={{ height: `${month.count / maxTrend * 90}%` }} /><small>{month.label}</small></div>)}</div><p className="fx-muted">Based on the due dates in your ticket list.</p></Card><Card title="Technician Workload">{!data.technicians.length && <p>No assigned technicians.</p>}{data.technicians.map(tech => { const assigned = tech.assigned; return <div className="fx-workload" key={tech.id}><Avatar name={tech.name}/><span>{tech.name}<i style={{ width: `${Math.min(assigned * 25, 100)}%` }} /></span><b>{assigned}</b></div>; })}<Link className="fx-text-link" to="/manager/technicians">View all <ArrowRight size={15}/></Link></Card></div>
    <Card title="Recent Tickets" action={<Link className="fx-text-link" to="/manager/tickets">View all <ArrowRight size={15}/></Link>}>{!tickets.length ? <p>No recent tickets.</p> : <DataTable rows={tickets} columns={[
      { key: "id", label: "ID", render: t => "#"+t.id },
      { key: "title", label: "Title" }, { key: "location", label: "Location" },
      { key: "category", label: "Category" },
      { key: "priority", label: "Priority", render: t => <Badge>{t.priority[0]+t.priority.slice(1).toLowerCase()}</Badge> },
      { key: "status", label: "Status", render: t => <Badge>{statuses[t.status]}</Badge> },
      { key: "assignedTo", label: "Assigned To", render: t => t.assignedTo || "—" },
      { key: "details", label: "Details", render: t => <details><summary>View</summary><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxWidth:300}}>{t.description}</p>Due: {t.due || "Unscheduled"}</details> },
    ]} />}</Card>
  </>;
}
