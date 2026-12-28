import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../../../lib/api";
import { Badge, Card, DataTable, Field, Page, Stat } from "../../components/ManagerUI";

const endpoint = "/manager/worklist";
const clock = new Intl.DateTimeFormat("en-LK", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

export default function ManagerWorklist() {
  const [params] = useSearchParams();
  const start = params.get("start");
  const end = params.get("end");
  if (!start || !end) return <Page title="Worklist & Technician Availability">
    <p>Select a date range on the <Link to="/manager/calendar">calendar</Link>.</p>
  </Page>;
  return <Worklist key={start + end} start={start} end={end} />;
}

function Worklist({ start, end }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(null);
  const [slotId, setSlotId] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ assignmentId: "", date: start, start: "", end: "" });

  useEffect(() => {
    const controller = new AbortController();
    api.get(endpoint, { params: { start, end }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setData(response.data); })
      .catch(failure => {
        if (!controller.signal.aborted) setLoadError(failure.response?.data?.message || "Could not load the worklist.");
      });
    return () => controller.abort();
  }, [start, end, revision]);

  function refresh() {
    setData(null);
    setLoadError("");
    setRevision(value => value + 1);
  }

  async function save(event, booking) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      if (booking) {
        await api.post(endpoint + "/book", { ticketId: selected.id, slotId: Number(slotId) });
        setSelected(null);
        setSlotId("");
        setMessage("Job assigned and time slot booked.");
      } else {
        await api.post(endpoint + "/slots", { ...form, assignmentId: Number(form.assignmentId) });
        setMessage("Availability slot added.");
      }
      refresh();
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not save the change.");
      if (booking) {
        setSlotId("");
        refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  const slots = data?.slots.filter(slot => !selected || slot.propertyId === selected.propertyId) || [];
  const set = key => value => setForm(current => ({ ...current, [key]: value }));

  return <Page title="Worklist & Technician Availability" subtitle={start + " to " + end + " · Sri Lanka time"}
    action={<Link className="fx-button secondary" to={"/manager/calendar?start=" + start + "&end=" + end}>Back to Calendar</Link>}>
    {message && <p role="status" className="fx-info">{message}</p>}
    {error && <p role="alert">{error}</p>}
    {loadError ? <p role="alert">{loadError} <button onClick={refresh}>Retry</button></p>
      : !data ? <p role="status">Loading worklist…</p> : <>
        <div className="fx-stats">
          <Stat label="Jobs in range" value={data.jobs.length} />
          <Stat label="Technicians with open slots" value={new Set(data.slots.map(slot => slot.technicianId)).size} />
          <Stat label="Unassigned jobs" value={data.jobs.filter(job => !job.technicianId && job.status !== "COMPLETED").length} />
        </div>
        <div className="fx-grid detail">
          <Card title="Worklist for selected dates"><DataTable rows={data.jobs} empty="No jobs are due in this range." columns={[
            { key: "title", label: "Job / Location", render: job => <div>
              <Link className="fx-text-link" to={"/manager/tickets/" + job.id}>#{job.id} · {job.title}</Link>
              <small className="fx-block">{job.location}</small>
            </div> },
            { key: "due", label: "Due date" },
            { key: "priority", label: "Priority", render: job => <Badge>{job.priority[0] + job.priority.slice(1).toLowerCase()}</Badge> },
            { key: "action", label: "Action", render: job => job.status === "COMPLETED" ? "Resolved" :
              <button className="fx-button secondary" disabled={saving} aria-pressed={selected?.id === job.id}
                onClick={() => { setSelected(job); setSlotId(""); }}>
                {selected?.id === job.id ? "Selected" : "Select job"}
              </button> },
          ]} /></Card>
          <div className="fx-stack">
            <Card title="Available technician slots">
              {selected && <p>Choose a slot for #{selected.id} · {selected.title}. The slot date becomes the due date.</p>}
              {!slots.length && <p>No open slots{selected ? " at this property" : " in this range"}.</p>}
              <form onSubmit={event => save(event, true)}>
                {slots.map(slot => <div className="fx-calendar-job" key={slot.id}>
                  <label>
                    {selected && <input type="radio" name="slot" required value={slot.id} checked={slotId === String(slot.id)}
                      onChange={event => setSlotId(event.target.value)} />}
                    <strong>{slot.name}</strong>
                    <small>{slot.property} · {clock.formatRange(new Date(slot.start), new Date(slot.end))}</small>
                  </label>
                </div>)}
                {selected && <button className="fx-button" disabled={saving || !slotId}>Assign selected job</button>}
              </form>
            </Card>
            <Card title="Add an availability slot">
              {!data.technicians.length ? <p>No available technicians have accepted an assignment at your properties.</p>
                : <form onSubmit={event => save(event, false)}>
                  <label className="fx-field"><span>Technician and property</span>
                    <select value={form.assignmentId} onChange={event => set("assignmentId")(event.target.value)} required>
                      <option value="">Select a technician</option>
                      {data.technicians.map(tech => <option key={tech.assignmentId} value={tech.assignmentId}>
                        {tech.name} · {tech.property} · {tech.skill}
                      </option>)}
                    </select>
                  </label>
                  <div className="fx-form-grid">
                    <label className="fx-field"><span>Date</span>
                      <input type="date" min={start} max={end} required value={form.date}
                        onChange={event => set("date")(event.target.value)} />
                    </label>
                    <Field label="Start time" type="time" value={form.start} onChange={set("start")} required />
                    <Field label="End time" type="time" value={form.end} onChange={set("end")} required />
                  </div>
                  <p>Record an agreed 1, 2 or 4 hour slot in Sri Lanka time.</p>
                  <button className="fx-button" disabled={saving}>Save slot</button>
                </form>}
            </Card>
          </div>
        </div>
      </>}
  </Page>;
}
