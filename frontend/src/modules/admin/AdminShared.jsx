import { Action, Card } from "../manager/components/ManagerUI";
import { money } from "./adminApi";

export function AdminMoney({ value }) {
  const amount = money.formatToParts(value)
    .filter(part => !["currency", "literal"].includes(part.type))
    .map(part => part.value).join("");
  return <span className="admin-money"><small>LKR</small><span>{amount}</span></span>;
}

export function LoadState({ loading, error, retry }) {
  if (loading) return <Card><p role="status">Loading…</p></Card>;
  if (error) return <Card>
    <p role="alert">{error}</p>
    <Action variant="secondary" onClick={retry}>Retry</Action>
  </Card>;
  return null;
}

export function AdminField({ label, value, onChange, options, multiline, required, ...attributes }) {
  return <label className="fx-field">
    <span>{label}{required ? " *" : ""}</span>
    {options ? <select value={value} required={required} onChange={event => onChange(event.target.value)}>
      <option value="">Select {label.toLowerCase()}</option>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select> : multiline
      ? <textarea {...attributes} value={value} required={required} onChange={event => onChange(event.target.value)} />
      : <input {...attributes} value={value} required={required} onChange={event => onChange(event.target.value)} />}
  </label>;
}
