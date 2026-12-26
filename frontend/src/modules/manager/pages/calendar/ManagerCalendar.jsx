import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import api from "../../../../lib/api";
import { Badge, Card, Field, Page, Stat } from "../../components/ManagerUI";
import "../../styles/ManagerCalendar.css";

const statuses = {
  OPEN: "Open", ASSIGNED: "Assigned", IN_PROGRESS: "In Progress", COMPLETED: "Resolved",
};
const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayNumber = date => Date.parse(date + "T00:00:00Z");
const dateLabel = new Intl.DateTimeFormat("en-LK", { dateStyle: "full", timeZone: "UTC" });

export default function ManagerCalendar() {
  const [params] = useSearchParams();
  const [request, setRequest] = useState(() => {
    const start = params.get("start");
    const end = params.get("end");
    return start && end ? { params: { start, end }, isRange: true } : {};
  });
  const [result, setResult] = useState(null);
  const [start, setStart] = useState(params.get("start") || "");
  const [end, setEnd] = useState(params.get("end") || "");
  const [rangeError, setRangeError] = useState("");
  const [shownMonth, setShownMonth] = useState("");
  const current = result?.request === request ? result : null;
  const calendar = current?.calendar;
  const month = shownMonth || calendar?.start.slice(0, 7);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/manager/calendar", { params: request.params, signal: controller.signal, timeout: 15000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ request, calendar: data });
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setResult({ request, error: error.response?.data?.message || "Could not load the calendar." });
        }
      });
    return () => controller.abort();
  }, [request]);

  function selectRange(event) {
    event.preventDefault();
    const days = (dayNumber(end) - dayNumber(start)) / 86400000;
    if (!Number.isFinite(days) || days < 0 || days >= 366) {
      setRangeError("Choose a start and end date in order, up to 366 days.");
      return;
    }
    setRangeError("");
    setShownMonth("");
    setRequest({ params: { start, end }, isRange: true });
  }

  function goToToday() {
    setRangeError("");
    setShownMonth("");
    setRequest({});
  }

  function changeMonth(amount) {
    const [year, monthNumber] = month.split("-").map(Number);
    const next = new Date(0);
    next.setUTCFullYear(year, monthNumber - 1 + amount, 1);
    if (next.getUTCFullYear() < 1 || next.getUTCFullYear() > 9999) return;
    const first = next.toISOString().slice(0, 10);
    const nextMonth = first.slice(0, 7);
    if (request.isRange) {
      setShownMonth(nextMonth);
      return;
    }
    next.setUTCMonth(next.getUTCMonth() + 1, 0);
    setShownMonth("");
    setRequest({ params: { start: first, end: next.toISOString().slice(0, 10) } });
  }

  return <Page title="Maintenance Calendar" subtitle="View ticket due dates and property events in Sri Lanka time">
    <Card title="Select date range" action={calendar && <Link className="fx-button secondary"
      to={"/manager/calendar/worklist?start=" + calendar.start + "&end=" + calendar.end}>Open Worklist</Link>}>
      <form className="fx-inline-form" onSubmit={selectRange}>
        <Field label="Start date" type="date" value={start} onChange={setStart} required />
        <Field label="End date" type="date" value={end} onChange={setEnd} required />
        <button className="fx-button" type="submit">Go</button>
        {request.isRange && <button type="button" className="fx-button secondary" onClick={goToToday}>Clear</button>}
      </form>
      {rangeError && <p role="alert">{rangeError}</p>}
    </Card>
    {!current && <p role="status">Loading calendar…</p>}
    {current?.error && <p role="alert">{current.error}{" "}
      <button className="fx-button secondary" onClick={() => setRequest({ ...request })}>Retry</button>
    </p>}
    {calendar && <>
      <div className="fx-stats">
        <Stat label="Scheduled this month" value={calendar.scheduled} />
        <Stat label="Due this week" value={calendar.dueThisWeek} tone="blue" />
        <Stat label="Overdue tasks" value={calendar.overdue} tone="red" />
        <Stat label="Completion rate" value={calendar.completionRate + "%"} tone="purple" />
      </div>
      <div className="fx-grid calendar-layout">
        <Card className="fx-calendar-month" title={<>
          {new Date(month + "-01T00:00:00Z").toLocaleDateString("en-LK", {
            month: "long", year: "numeric", timeZone: "UTC",
          })}
          <span className="fx-calendar-current-date">
            Today, <time dateTime={calendar.today}>{dateLabel.format(dayNumber(calendar.today))}</time>
          </span>
        </>} action={<div className="fx-actions">
          <button type="button" className="fx-button secondary" onClick={goToToday}>Today</button>
          <button className="fx-button secondary" aria-label="Previous month"
            disabled={request.isRange && month <= calendar.start.slice(0, 7)}
            onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></button>
          <button className="fx-button secondary" aria-label="Next month"
            disabled={request.isRange && month >= calendar.end.slice(0, 7)}
            onClick={() => changeMonth(1)}><ChevronRight size={18} /></button>
        </div>}>
          <CalendarGrid month={month} calendar={calendar} />
        </Card>
        <Schedule calendar={calendar} filtered={request.isRange} />
      </div>
    </>}
  </Page>;
}

function CalendarGrid({ month, calendar }) {
  const first = new Date(month + "-01T00:00:00Z");
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const offset = (first.getUTCDay() + 6) % 7;

  return <div className="fx-calendar-grid">
    {dayNames.map(day => <b key={day}>{day}</b>)}
    {Array.from({ length: offset }, (_, i) => <span key={i} />)}
    {Array.from({ length: last.getUTCDate() }, (_, i) => {
      const date = month + "-" + String(i + 1).padStart(2, "0");
      const isToday = date === calendar.today;
      const inRange = date >= calendar.start && date <= calendar.end;
      const events = inRange ? calendar.events.filter(event => event.start <= date && date <= event.end) : [];
      return <div className={isToday ? "fx-calendar-day is-today" : "fx-calendar-day"} key={date}>
        <div className="fx-calendar-day-header">
          <time className="fx-calendar-day-number" dateTime={date} aria-current={isToday ? "date" : undefined}>
            {i + 1}
          </time>
        </div>
        {calendar.tickets.filter(ticket => ticket.due === date).map(ticket =>
          <Link key={ticket.id} to={"/manager/tickets/" + ticket.id}>{ticket.category}: {ticket.title}</Link>
        )}
        {events.map(event => <small key={event.id} title={event.type + " · " + event.area}>
          {event.title}
        </small>)}
      </div>;
    })}
  </div>;
}

function Schedule({ calendar, filtered }) {
  const tickets = filtered ? calendar.tickets
    : calendar.tickets.filter(ticket => ticket.due >= calendar.today && ticket.status !== "COMPLETED");
  const events = filtered ? calendar.events : calendar.events.filter(event => event.end >= calendar.today);
  return <Card title={filtered ? "Worklist for selected dates" : "Upcoming maintenance this month"}>
    {!tickets.length && !events.length && <p className="fx-empty">No maintenance work in this range.</p>}
    {tickets.map(ticket => <Link className="fx-calendar-job" key={ticket.id} to={"/manager/tickets/" + ticket.id}>
      <strong>{ticket.title}</strong><small>{ticket.location} · {ticket.due}</small>
      <Badge>{statuses[ticket.status] || ticket.status}</Badge>
    </Link>)}
    {events.map(event => <div className="fx-calendar-job" key={event.id}>
      <strong>{event.title}</strong>
      <small>{event.area} · {event.start}{event.end !== event.start && " to " + event.end}</small>
      <Badge tone="blue">{event.type}</Badge>
    </div>)}
    <Link className="fx-text-link" to="/manager/tickets">View all tickets <ArrowRight size={15} /></Link>
  </Card>;
}
