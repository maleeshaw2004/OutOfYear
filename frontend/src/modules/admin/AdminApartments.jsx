import { monitoring, statusTones } from "./adminMonitoringData";
import { useCallback, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Building2, Plus } from "lucide-react";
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
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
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
        filters={[{ label: "statuses", value: status, onChange: value => setParams(value ? { status: value } : {}), options: statuses },
          { label: "plans", value: plan, onChange: setPlan, options: plans }]} />
      <Card className="admin-apartment-table">
        <p className="admin-table-cue">Scroll sideways to see more columns.</p>
        <DataTable rows={rows} columns={columns} scrollLabel="Apartments table" empty="No apartments match your filters." />
      </Card>
    </>}
  </Page>;
}

export function ApartmentDetail() {
  const { id } = useParams();
  const { items, loading, error, refresh } = useManagerList(loadApartments, "Could not load the apartment.");
  const record = items.find(item => String(item.id) === id);
  const [actionError, setActionError] = useState("");

  async function changeStatus() {
    const status = record.status === "Suspended" ? "Active" : "Suspended";
    setActionError("");
    try {
      await saveAdmin("apartments", { ...record, status }, record.id);
      await refresh();
    } catch (failure) {
      setActionError(adminError(failure, "Could not update this apartment."));
    }
  }
  return <Page title={record?.name || "Apartment details"} subtitle={record ? record.city + ", " + record.country : "Property details"}
    action={<div className="fx-actions">
      <Action variant="secondary" to="/admin/apartments">Back to apartments</Action>
      {record && <Action to="edit">Edit apartment</Action>}
      {record && <Action variant="secondary" onClick={changeStatus}>{record.status === "Suspended" ? "Reactivate" : "Suspend"}</Action>}
    </div>}>
    {actionError && <p role="alert">{actionError}</p>}
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} />
      : record ? <>
        <Card className="admin-property-summary">
          <div className="admin-property-icon"><Building2 size={42} aria-hidden="true" /></div>
          <div><div className="fx-inline-badges"><Badge tone={tones[record.status]}>{record.status}</Badge>
            <Badge tone="blue">{record.plan} plan</Badge></div>
            <dl className="fx-detail-grid">
              <div><dt>Address</dt><dd>{record.address}</dd></div>
              <div><dt>Joined</dt><dd>{record.joined || "—"}</dd></div>
              <div><dt>{record.status === "Trial" ? "Trial ends" : "Subscription expires"}</dt>
                <dd>{record.status === "Trial" ? record.trialEndsOn || "—" : record.expires || "—"}</dd></div>
              <div><dt>Monthly fee</dt><dd>{money.format(record.fee)}</dd></div>
            </dl>
          </div>
        </Card>
        <div className="fx-stats">
          <Stat label="Blocks" value={record.blocks} />
          <Stat label="Residents" value={record.residents} />
          <Stat label="Technicians" value={record.technicians ?? 0} />
          <Stat label="Open tickets" value={record.openTickets ?? 0} />
        </div>
        <ApartmentOverview key={id} record={record} />
      </> : <Card><p role="alert">Apartment not found.</p></Card>}
  </Page>;
}

const sections = ["Overview", "Blocks & Rooms", "Residents", "Technicians", "Tickets", "Billing"];
const blockColumns = [{ key: "name", label: "Block" }, { key: "floors", label: "Floors" }, { key: "rooms", label: "Rooms" }, { key: "residents", label: "Residents" }, { key: "tickets", label: "Active tickets" }];

const trackingSections = { Residents: "residents", Technicians: "technicians", Tickets: "tickets", Billing: "billing" };

function ApartmentRecords({ section, record }) {
  const key = trackingSections[section];
  const load = useCallback(() => getAdmin("tracking/" + key), [key]);
  const data = useManagerList(load, "Could not load property records.");
  const rows = data.items.filter(item => item.propertyId === record.id);
  const filter = new URLSearchParams({ property: record.id }).toString();
  const url = "/admin/" + key;
  const columns = [
    { key: "id", label: "ID" },
    { key: "name", label: "Name", render: row =>
      <Link className="fx-text-link" to={url + "/" + row.id + "?" + filter}>{row.name}</Link> },
    ...Object.entries(monitoring[key].fields).map(([key, label]) => ({ key, label })),
    { key: "status", label: "Status", render: row => <Badge tone={statusTones[row.status]}>{row.status}</Badge> },
  ];
  return <Card title={section === "Billing" ? "Invoice history" : section}
    action={<Action variant="secondary" to={url + "?" + filter}>Open tracking page</Action>}>
    {data.loading || data.error ? <LoadState loading={data.loading} error={data.error} retry={data.refresh} /> : <DataTable columns={columns} rows={rows} empty="No records for this apartment." />}
  </Card>;
}

function ApartmentOverview({ record }) {
  const [section, setSection] = useState("Overview");
  const loadBlocks = useCallback(() => getAdmin("apartments/" + record.id + "/blocks"), [record.id]);
  const blocks = useManagerList(loadBlocks, "Could not load blocks.");
  return <>
    <div className="fx-tabs" aria-label="Apartment sections">
      {sections.map(name => <button type="button" key={name} className={section === name ? "active" : ""}
        aria-pressed={section === name} onClick={() => setSection(name)}>{name}</button>)}
    </div>
    {section === "Overview" && <div className="fx-grid detail">
      <Card title="Maintenance activity">
        <dl className="admin-health-list">
          <div><dt>Open tickets</dt><dd>{record.openTickets}</dd></div>
        </dl>
        <Action variant="secondary" to={"/admin/tickets?property=" + record.id}>View tickets</Action>
      </Card>
      <Card title="Manager Info"><strong>{record.managers || "Unassigned"}</strong>
        <div className="fx-form-actions"><Action variant="secondary" to={"/admin/managers?property=" + record.id}>View managers</Action></div>
        {record.description && <p>{record.description}</p>}
      </Card>
    </div>}
    {(section === "Overview" || section === "Blocks & Rooms") &&
      <Card title="Blocks Overview">{blocks.loading || blocks.error ? <LoadState loading={blocks.loading} error={blocks.error} retry={blocks.refresh} /> : <DataTable rows={blocks.items} columns={blockColumns} empty="No blocks added." />}</Card>}
    {section === "Residents" && <Stat label="Total residents" value={record.residents} />}
    {section === "Technicians" && <Stat label="Assigned technicians" value={record.technicians ?? 0} />}
    {section === "Tickets" && <Stat label="Open tickets" value={record.openTickets ?? 0} />}
    {section === "Billing" && <Card title="Subscription"><p>{record.plan} plan · {record.status}</p><strong>{money.format(record.fee)} per month</strong></Card>}
    {trackingSections[section] && <ApartmentRecords section={section} record={record} />}
  </>;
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
