import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Droplet, Fan, Hammer, Lightbulb, Paintbrush, Plus, ShieldCheck, Wrench, Zap } from "lucide-react";
import { Action, Badge, Card, FilterBar, Page } from "../manager/components/ManagerUI";
import { useManagerList } from "../manager/hooks/useManagerList";
import { AdminField, LoadState } from "./AdminShared";
import { adminError, getAdmin, saveAdmin } from "./adminApi";

const loadCategories = () => getAdmin("categories");
const icons = { Paintbrush, Wrench, Droplet, Zap, Fan, ShieldCheck, Lightbulb, Hammer };

function CategoryIcon({ name }) {
  const Icon = icons[name] || Wrench;
  return <Icon size={20} aria-hidden="true" />;
}

export function Categories() {
  const { items, loading, error, refresh } = useManagerList(loadCategories, "Could not load categories.");
  const [search, setSearch] = useState("");
  const rows = items.filter(row => row.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <Page title="Master Categories" subtitle="Default maintenance categories"
    action={<Action icon={Plus} to="new">Add Category</Action>}>
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} /> : <>
      <FilterBar search={search} onSearch={setSearch} placeholder="Search categories" />
      <div className="fx-grid four">{rows.map(row => <Card key={row.id} className="admin-category-card">
        <div className="fx-card-heading"><span className="fx-icon-box"><CategoryIcon name={row.icon} /></span>
          <Link className="fx-text-link" to={row.id + "/edit"} aria-label={"Edit " + row.name}>Edit</Link></div>
        <h2>{row.name}</h2>
        <p className="fx-muted">{row.description}</p>
        {!row.active && <Badge tone="gray">Inactive</Badge>}
        <div className="admin-category-counts"><span>{row.properties} apartments</span>
          <strong>{row.tickets.toLocaleString()} tickets</strong></div>
      </Card>)}</div>
      {!rows.length && <Card><p>No categories found.</p></Card>}
    </>}
  </Page>;
}

export function CategoryEditor() {
  const { id } = useParams();
  const { items, loading, error, refresh } = useManagerList(loadCategories, "Could not load the category.");
  const current = items.find(row => String(row.id) === id);
  return <Page title={id ? "Edit Category" : "Add Category"} subtitle="Name and describe a type of maintenance work">
    {id && (loading || error) ? <LoadState loading={loading} error={error} retry={refresh} />
      : id && !current ? <Card><p role="alert">Category not found.</p></Card>
        : <CategoryForm key={id || "new"} current={current} />}
  </Page>;
}

function CategoryForm({ current }) {
  const [name, setName] = useState(current?.name || "");
  const [description, setDescription] = useState(current?.description || "");
  const [active, setActive] = useState(current?.active ?? true);
  const [icon, setIcon] = useState(current?.icon || "Wrench");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await saveAdmin("categories", { name, description, active, icon }, current?.id);
      navigate("/admin/categories");
    } catch (failure) {
      setError(adminError(failure, "Could not save this category."));
    } finally {
      setSaving(false);
    }
  }

  return <div className="fx-grid detail"><Card title="Category details">
    <form onSubmit={submit}>
      <AdminField label="Category name" value={name} onChange={setName} required maxLength={50} />
      <AdminField label="Description" value={description} onChange={setDescription} multiline maxLength={500} />
      <fieldset className="admin-plans"><legend>Category icon</legend>
        <div className="fx-choice-row">{Object.keys(icons).map(option => <button type="button" key={option}
          className={"fx-choice" + (icon === option ? " selected" : "")} aria-pressed={icon === option}
          aria-label={option} title={option} onClick={() => setIcon(option)}><CategoryIcon name={option} /></button>)}</div>
      </fieldset>
      <label className="fx-check"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> Active</label>
      {error && <p className="fx-form-error" role="alert">{error}</p>}
      <div className="fx-form-actions"><Action variant="secondary" to="/admin/categories">Cancel</Action>
        <Action type="submit" disabled={saving}>{saving ? "Saving…" : "Save category"}</Action></div>
    </form>
  </Card><Card title="Preview">
    <span className="fx-icon-box"><CategoryIcon name={icon} /></span>
    <h3>{name.trim() || "Category name"}</h3>
    {description && <p>{description}</p>}
    <Badge tone={active ? "green" : "gray"}>{active ? "Active" : "Inactive"}</Badge>
  </Card></div>;
}
