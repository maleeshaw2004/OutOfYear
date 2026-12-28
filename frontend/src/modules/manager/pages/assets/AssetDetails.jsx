import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Action, Badge, Card, ImageUpload, Page, Stat } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listAssets, saveAssetPhoto } from "../../services/assetService";
import AssetServiceHistory from "./AssetServiceHistory";
import AssetTickets from "./AssetTickets";
import "./AssetScreens.css";

export default function AssetDetails() {
  const { id } = useParams();
  const assets = useManagerList(listAssets, "Could not load equipment.");
  const asset = assets.items.find(item => String(item.id) === id);
  return <Page title={asset ? "Asset Details · AST-" + asset.id : "Asset Details"}
    subtitle={asset && [asset.block, asset.location].filter(Boolean).join(" · ")}
    action={<Action to="/manager/assets" variant="secondary">Back to assets</Action>}>
    {assets.loading ? <p role="status">Loading asset…</p>
      : assets.error ? <p role="alert">{assets.error} <button onClick={assets.refresh}>Retry</button></p>
      : asset ? <Details key={asset.id} asset={asset} refresh={assets.refresh} /> : <p>Asset not found.</p>}
  </Page>;
}

function Details({ asset, refresh }) {
  const code = "AST-" + asset.id;
  const [qr, setQr] = useState("");
  const [qrError, setQrError] = useState(false);
  const [photo, setPhoto] = useState(asset.photo || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    import("qrcode").then(({ default: QRCode }) => QRCode.toDataURL(code, { width: 240, margin: 3 })).then(value => {
      if (active) setQr(value);
    }).catch(() => { if (active) setQrError(true); });
    return () => { active = false; };
  }, [code]);

  async function changePhoto(value) {
    setBusy(true);
    setError("");
    try {
      await saveAssetPhoto(asset.id, value);
      setPhoto(value);
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not save the photo.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="fx-stack">
    <Card><h2>{asset.name}</h2><p>{code} · {asset.type}</p><p>{asset.block} · {asset.location}</p></Card>
    <div className="fx-stats"><Stat label="Condition" value={asset.condition || "—"} />
      <Stat label="Warranty" value={asset.warranty || "—"} /><Stat label="Recorded services" value={asset.serviceCount} /></div>
    <div className="fx-grid detail">
      <Card title="Asset information"><div className="fx-detail-grid">
        {[["Manufacturer", asset.manufacturer], ["Model", asset.model], ["Serial number", asset.serial],
          ["Purchased", asset.purchased], ["Warranty ends", asset.warrantyExpiry], ["Maintenance frequency", asset.frequency]].map(([label, value]) =>
          <div className="fx-detail" key={label}><small>{label}</small><strong>{value || "—"}</strong></div>)}
      </div>{asset.notes && <p>{asset.notes}</p>}
        {error && <p role="alert">{error}</p>}
        {busy ? <p role="status">Saving photo…</p> : <ImageUpload label="Equipment photo" value={photo} onChange={changePhoto} />}
      </Card>
      <Card title="QR code"><div className="fx-asset-qr">
        {qrError ? <p role="alert">Could not generate the QR label.</p> : qr ? <img src={qr} alt={"QR label for " + code} /> : <p role="status">Generating QR label…</p>}
        <Badge>{code}</Badge>
        {qr && <div className="fx-asset-actions"><a className="fx-button" download={code + ".png"} href={qr}>Download QR</a>
          <Action variant="secondary" onClick={() => window.print()}>Print QR label</Action></div>}
        <Action to="/manager/assets/scan" variant="secondary">Open scanner</Action>
      </div></Card>
    </div>
    <Card><AssetServiceHistory assetId={asset.id} onSaved={refresh} /></Card>
    <AssetTickets id={asset.id} />
    {qr && <div className="fx-print-asset"><img src={qr} alt="" /><strong>{code}</strong><span>{asset.name}</span></div>}
  </div>;
}
