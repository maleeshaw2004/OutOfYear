import { useState } from "react";

import { Boxes, Plus } from "lucide-react";
import { useManagerList } from "../../hooks/useManagerList";
import { listAssets } from "../../services/assetService";
import { Action, Badge, Card, EmptyState, FilterBar, Page, Stat } from "../../components/ManagerUI";

export default function ManageAssets() {
  const { items, loading, error, refresh } = useManagerList(listAssets, "Could not load assets.");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [block, setBlock] = useState("");
  const allAssets = items.map(asset => ({ ...asset, displayId: "AST-" + asset.id }));
  const assets = allAssets.filter(asset => `${asset.name} ${asset.displayId}`.toLowerCase().includes(search.trim().toLowerCase()) && (!type || asset.type === type) && (!block || asset.block === block));
  return <Page title="Assets" subtitle="Find equipment, check its condition, and keep photos with it" action={<><Action to="/manager/assets/scan" variant="secondary">Scan QR code</Action><Action to="/manager/assets/new" icon={Plus}>Add Asset</Action></>}>
    {loading ? <p role="status">Loading assets…</p> : error ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p> : <>
    <div className="fx-stats"><Stat label="Total Assets" value={allAssets.length} tone="dark"/><Stat label="Under Warranty" value={allAssets.filter(a => a.warranty === "Valid").length}/><Stat label="Needs Service" value={allAssets.filter(a => a.condition === "Needs service").length} tone="amber"/><Stat label="Warranty Expired" value={allAssets.filter(a => a.warranty === "Expired").length} tone="red"/></div>
    <FilterBar search={search} onSearch={setSearch} placeholder="Search by equipment name or ID..." filters={[{ label: "Types", value: type, onChange: setType, options: [...new Set(allAssets.map(a => a.type))] }, { label: "Buildings", value: block, onChange: setBlock, options: [...new Set(allAssets.map(a => a.block))] }]} />
    {assets.length ? <div className="fx-grid three">{assets.map(asset => <Card key={asset.id}><div className="fx-asset-photo">{asset.photo ? <img src={asset.photo} alt={asset.name}/> : <div><Boxes size={42}/><small>No photo yet</small></div>}</div><h2>{asset.name}</h2><p className="fx-muted">{asset.displayId} · {asset.block} · {asset.location}</p><div className="fx-asset-meta"><span>Warranty</span><Badge>{asset.warranty}</Badge></div><div className="fx-asset-meta"><span>Service history</span><strong>{asset.serviceCount} {asset.serviceCount === 1 ? "service" : "services"}</strong></div><Action variant="secondary" to={"/manager/assets/" + asset.id} className="fx-full-button">View Details</Action></Card>)}</div> : <Card><EmptyState title="No matching equipment" description="Try another search or clear a filter." action={<><Action to="/manager/assets/scan" variant="secondary">Scan QR code</Action><Action to="/manager/assets/new" icon={Plus}>Add Asset</Action></>}/></Card>}
    </>}
  </Page>;
}
