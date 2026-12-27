import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { Action, Badge, Card, DataTable, FilterBar, Page, Stat } from "../manager/components/ManagerUI";
import { useManagerList } from "../manager/hooks/useManagerList";
import { AdminField, LoadState } from "./AdminShared";
import { adminError, getAdmin, money, saveAdmin } from "./adminApi";

const plans = ["Basic", "Pro", "Enterprise"];
const planFees = { Basic: 10000, Pro: 25000, Enterprise: 50000 };
const statuses = ["Active", "Trial", "Suspended"];
const tones = { Active: "green", Trial: "amber", Suspended: "red" };
const choices = values => values.map(value => ({ value, label: value }));
const loadApartments = () => getAdmin("apartments");
const loadManagers = () => getAdmin("managers");
const emptyApartment = { name: "", type: "Apartment", city: "", address: "", description: "",
  country: "Sri Lanka", initialBlocks: "0", plan: "Basic", status: "Trial", fee: "10000", managerId: "" };

const columns = [
  { key: "name", label: "Apartment", render: row => <>
    <Link className="fx-text-link" to={String(row.id)}>{row.name}</Link><small>{row.city}</small></> },
  { key: "managers", label: "Managers", render: row => row.managers || "Unassigned" },
  { key: "blocks", label: "Blocks" },
  { key: "residents", label: "Residents" },
  { key: "plan", label: "Plan", render: row => <Badge tone="blue">{row.plan}</Badge> },
  { key: "status", label: "Status", render: row => <Badge tone={tones[row.status]}>{row.status}</Badge> },
  { key: "fee", label: "Fee/month", render: row => money.format(row.fee) },
  { key: "actions", label: "Actions", render: row => <Link className="fx-text-link" to={row.id + "/edit"}>Edit</Link> },
];

export function Apartments() {
  const { items, loading, error, refresh } = useManagerList(loadApartments, "Could not load apartments.");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [plan, setPlan] = useState("");
  const rows = items.filter(row => row.name.toLowerCase().includes(search.trim().toLowerCase())
    && (!status || row.status === status) && (!plan || row.plan === plan));

  return <Page title="Apartments" subtitle="Manage registered properties"
    action={<Action icon={Plus} to="new">Add Apartment</Action>}>
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} /> : <>
      <div className="fx-stats">
        <Stat label="Total" value={items.length} tone="dark" />
        {statuses.map(value => <Stat key={value} label={value}
          value={items.filter(row => row.status === value).length} tone={tones[value]} />)}
      </div>
      <FilterBar search={search} onSearch={setSearch} placeholder="Search apartment by name"
        filters={[{ label: "statuses", value: status, onChange: setStatus, options: statuses },
          { label: "plans", value: plan, onChange: setPlan, options: plans }]} />
      <Card><DataTable rows={rows} columns={columns} empty="No apartments match your filters." /></Card>
    </>}
  </Page>;
}

export function ApartmentDetail() {
  const { id } = useParams();
  const { items, loading, error, refresh } = useManagerList(loadApartments, "Could not load the apartment.");
  const record = items.find(item => String(item.id) === id);
  return <Page title={record?.name || "Apartment details"} subtitle={record?.address || "Property details"}
    action={<div className="fx-actions">
      <Action variant="secondary" to="/admin/apartments">Back to apartments</Action>
      {record && <Action to="edit">Edit apartment</Action>}
    </div>}>
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} />
      : record ? <>
        <div className="fx-stats">
          <Stat label="Blocks" value={record.blocks} />
          <Stat label="Residents" value={record.residents} />
          <Stat label="Monthly fee" value={money.format(record.fee)} />
          <Stat label="Subscription status" value={record.status} tone={tones[record.status]} />
        </div>
        <Card title="Apartment information">
          <dl className="fx-detail-grid">
            <div><dt>City</dt><dd>{record.city}</dd></div>
            <div><dt>Country</dt><dd>{record.country}</dd></div>
            <div><dt>Property type</dt><dd>{record.type}</dd></div>
            <div><dt>Managers</dt><dd>{record.managers || "Unassigned"}</dd></div>
            <div><dt>Plan</dt><dd>{record.plan}</dd></div>
            {record.trialEndsOn && <div><dt>Trial ends</dt><dd>{record.trialEndsOn}</dd></div>}
          </dl>
          {record.description && <p>{record.description}</p>}
        </Card>
      </> : <Card><p role="alert">Apartment not found.</p></Card>}
  </Page>;
}

export function ApartmentEditor() {
  const { id } = useParams();
  const records = useManagerList(loadApartments, "Could not load the apartment.");
  const managers = useManagerList(loadManagers, "Could not load property managers.");
  const record = records.items.find(item => String(item.id) === id);
  return <Page title={id ? "Edit Apartment" : "Add Apartment"} subtitle="Property details, manager and subscription"
    action={<Action variant="secondary" to="/admin/apartments">Back to apartments</Action>}>
    {id && (records.loading || records.error)
      ? <LoadState loading={records.loading} error={records.error} retry={records.refresh} />
      : id && !record ? <Card><p role="alert">Apartment not found.</p></Card>
        : <ApartmentForm key={id || "new"} record={record} managers={managers} />}
  </Page>;
}

function ApartmentForm({ record, managers }) {
  const [form, setForm] = useState(() => record ? { ...record, managerId: "" } : emptyApartment);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const field = key => ({ value: form[key], onChange: value => setForm(current => ({ ...current, [key]: value })) });

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const saved = await saveAdmin("apartments", { ...form, managerId: form.managerId || null }, record?.id);
      navigate("/admin/apartments/" + saved.id);
    } catch (failure) {
      setError(adminError(failure, "Could not save this apartment."));
    } finally {
      setSaving(false);
    }
  }

  return <Card title="Apartment details">
    <form onSubmit={submit}>
      <div className="fx-form-grid">
        <AdminField label="Apartment name" required maxLength={150} {...field("name")} />
        <AdminField label="City" required maxLength={100} {...field("city")} />
        <AdminField label="Country" required maxLength={100} {...field("country")} />
        <AdminField label="Property type" required maxLength={50} {...field("type")} />
        <AdminField label="Address" required maxLength={500} {...field("address")} />
        {!record && <AdminField label="Initial blocks" required type="number" min="0" max="100" {...field("initialBlocks")} />}
        <AdminField label="Status" required options={choices(statuses)} {...field("status")} />
        <AdminField label="Monthly fee (LKR)" required type="number" min="0" max="9999999999.99" step="0.01" {...field("fee")} />
        <AdminField label={record ? "Add another manager" : "Assign manager"}
          options={managers.items.map(row => ({ value: row.id, label: row.name + " · " + row.email }))}
          {...field("managerId")} />
      </div>
      {managers.loading && <p role="status">Loading managers…</p>}
      {managers.error && <p role="alert">{managers.error} <button type="button" onClick={managers.refresh}>Retry</button></p>}
      {record?.managers && <p>Current managers: {record.managers}</p>}
      <fieldset className="admin-plans">
        <legend>Subscription plan</legend>
        <div className="fx-grid three">{plans.map(plan => <label key={plan} className="admin-plan">
          <input type="radio" name="plan" checked={form.plan === plan} onChange={() =>
            setForm(current => ({ ...current, plan, fee: String(planFees[plan]) }))} />
          <strong>{plan}</strong><span>{money.format(planFees[plan])} / month</span>
        </label>)}</div>
        {form.status === "Trial" && <p className="fx-muted">New trials are recorded with a 14-day end date.</p>}
      </fieldset>
      <AdminField label="Description" multiline maxLength={2000} {...field("description")} />
      {error && <p className="fx-form-error" role="alert">{error}</p>}
      <div className="fx-form-actions">
        <Action variant="secondary" to={record ? "/admin/apartments/" + record.id : "/admin/apartments"}>Cancel</Action>
        <Action type="submit" disabled={saving}>{saving ? "Saving…" : "Save apartment"}</Action>
      </div>
    </form>
  </Card>;
}
