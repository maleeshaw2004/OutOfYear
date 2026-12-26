import { useState } from "react";
import AssetServiceHistory from "./AssetServiceHistory";
import { Boxes, Plus } from "lucide-react";
import { useManagerList } from "../../hooks/useManagerList";
import { listAssets, saveAssetPhoto } from "../../services/assetService";
import { Action, Badge, Card, EmptyState, FilterBar, ImageUpload, Page, Stat } from "../../components/ManagerUI";

export default function ManageAssets() {
  const { items, loading, error, refresh } = useManagerList(listAssets, "Could not load assets.");
  const [addedServices, setAddedServices] = useState({});
  const [savedPhotos, setSavedPhotos] = useState({});
  const [photoError, setPhotoError] = useState("");
  const [saving, setSaving] = useState(false);
  const allAssets = items.map(asset => ({
    ...asset, serviceCount: asset.serviceCount + (addedServices[asset.id] || 0), displayId: "AST-" + asset.id,
    photo: Object.hasOwn(savedPhotos, asset.id) ? savedPhotos[asset.id] : asset.photo,
  }));
  const [search, setSearch] = useState(""); const [type, setType] = useState(""); const [block, setBlock] = useState(""); const [selectedId, setSelected] = useState(null);
  const selected = allAssets.find(asset => asset.id === selectedId);
  async function changePhoto(photo) {
    const id = selected.id;
    setPhotoError("");
    setSaving(true);
    try {
      await saveAssetPhoto(id, photo);
      setSavedPhotos(current => ({ ...current, [id]: photo }));
    } catch (failure) {
      setPhotoError(failure.response?.data?.message || "Could not save the photo.");
    } finally {
      setSaving(false);
    }
  }
  const assets = allAssets.filter(asset => `${asset.name} ${asset.displayId}`.toLowerCase().includes(search.trim().toLowerCase()) && (!type || asset.type === type) && (!block || asset.block === block));
  return <Page title="Assets" subtitle="Find equipment, check its condition, and keep photos with it" action={<Action to="/manager/assets/new" icon={Plus}>Add Asset</Action>}>
    {loading ? <p role="status">Loading assets…</p> : error ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p> : <>
    <div className="fx-stats"><Stat label="Total Assets" value={allAssets.length} tone="dark"/><Stat label="Under Warranty" value={allAssets.filter(a => a.warranty === "Valid").length}/><Stat label="Needs Service" value={allAssets.filter(a => a.condition === "Needs service").length} tone="amber"/><Stat label="Warranty Expired" value={allAssets.filter(a => a.warranty === "Expired").length} tone="red"/></div>
    <FilterBar search={search} onSearch={setSearch} placeholder="Search by equipment name or ID..." filters={[{ label: "Types", value: type, onChange: setType, options: [...new Set(allAssets.map(a => a.type))] }, { label: "Buildings", value: block, onChange: setBlock, options: [...new Set(allAssets.map(a => a.block))] }]} />
    {assets.length ? <div className="fx-grid three">{assets.map(asset => <Card key={asset.id}><div className="fx-asset-photo">{asset.photo ? <img src={asset.photo} alt={asset.name}/> : <div><Boxes size={42}/><small>No photo yet</small></div>}</div><h2>{asset.name}</h2><p className="fx-muted">{asset.displayId} · {asset.block} · {asset.location}</p><div className="fx-asset-meta"><span>Warranty</span><Badge>{asset.warranty}</Badge></div><div className="fx-asset-meta"><span>Service history</span><strong>{asset.serviceCount} {asset.serviceCount === 1 ? "service" : "services"}</strong></div><Action variant="secondary" onClick={() => { setPhotoError(""); setSelected(asset.id); }} className="fx-full-button">View Details</Action></Card>)}</div> : <Card><EmptyState title="No matching equipment" description="Try another search or clear a filter." action={<Action to="/manager/assets/new" icon={Plus}>Add Asset</Action>}/></Card>}
    {selected && <div className="fx-modal-backdrop" onClick={() => setSelected(null)}><section className="fx-modal" role="dialog" aria-modal="true" aria-label={`${selected.name} details`} onClick={event => event.stopPropagation()}><div className="fx-card-heading"><h2>{selected.name}</h2><Action variant="secondary" onClick={() => setSelected(null)}>Close</Action></div>{photoError && <p role="alert">{photoError}</p>}{saving ? <p role="status">Saving photo…</p> : <ImageUpload label="Equipment photo" value={selected.photo || ""} onChange={changePhoto}/> }<div className="fx-detail-grid"><div className="fx-detail"><small>Location</small><strong>{selected.block} · {selected.location}</strong></div><div className="fx-detail"><small>Category</small><strong>{selected.type}</strong></div>{[["Condition", selected.condition], ["Serial number", selected.serial], ["Manufacturer", selected.manufacturer], ["Model", selected.model], ["Purchased", selected.purchased], ["Warranty ends", selected.warrantyExpiry], ["Maintenance frequency", selected.frequency]].map(([label, value]) => <div className="fx-detail" key={label}><small>{label}</small><strong>{value || "—"}</strong></div>)}<div className="fx-detail"><small>Warranty</small><strong>{selected.warranty}</strong></div><div className="fx-detail"><small>Service history</small><strong>{selected.serviceCount} services</strong></div></div>{selected.notes && <p>{selected.notes}</p>}<AssetServiceHistory key={selected.id} assetId={selected.id} onSaved={() => setAddedServices(counts => ({ ...counts, [selected.id]: (counts[selected.id] || 0) + 1 }))} /></section></div>}
    </>}
  </Page>;
}
