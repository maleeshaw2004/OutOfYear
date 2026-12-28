export const statusLabels = {
  OPEN: "Open", ASSIGNED: "Assigned", IN_PROGRESS: "In progress", ON_HOLD: "On hold",
  PENDING_REVIEW: "Pending review", COMPLETED: "Resolved", CANCELLED: "Cancelled",
};

export function localDate(value, showTime = false) {
  if (!value) return "—";
  const exactDate = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(exactDate ? value + "T00:00:00+05:30" : value.length === 19 ? value + "+05:30" : value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("en-LK", {
    timeZone: "Asia/Colombo", dateStyle: "medium", ...(showTime && !exactDate ? { timeStyle: "short" } : {}),
  }).format(date);
}

