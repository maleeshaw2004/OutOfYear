import { statusLabels } from "./residentDisplay";

export function ResidentStatus({ value }) {
  return <span className={"rp-status rp-" + value?.toLowerCase()}>{statusLabels[value] || value}</span>;
}

export function ResidentLoad({ source, empty, children, showWhenEmpty = false }) {
  if (source.loading) return <p role="status">Loading…</p>;
  if (source.error) return <div role="alert"><p>{source.error}</p><button onClick={source.refresh}>Retry</button></div>;
  return source.items.length || showWhenEmpty ? children : <p className="rp-muted">{empty}</p>;
}
