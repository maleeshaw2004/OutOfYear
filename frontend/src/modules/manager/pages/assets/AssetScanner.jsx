import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Action, Card, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listAssets } from "../../services/assetService";
import "./AssetScreens.css";

const parseCode = value => value.trim().match(/^AST-0*([1-9][0-9]*)$/i)?.[1];

export default function AssetScanner() {
  const assets = useManagerList(listAssets, "Could not load equipment.");
  const [input, setInput] = useState("");
  const [scanned, setScanned] = useState([]);
  const [error, setError] = useState("");
  const [camera, setCamera] = useState(false);
  const video = useRef(null);

  function find(value) {
    const id = parseCode(value);
    setError("");
    if (!id) { setError("Enter a code such as AST-002."); return; }
    if (!assets.items.some(asset => String(asset.id) === id)) {
      setError("This asset was not found in your managed properties.");
      return;
    }
    setScanned(previous => [id, ...previous.filter(item => item !== id)].slice(0, 5));
  }

  useEffect(() => {
    if (!camera) return;
    let active = true;
    let stream;
    let frame;
    const player = video.current;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    (async () => {
      try {
        const { default: jsQR } = await import("jsqr");
        if (!active) return;
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (!active) { stream.getTracks().forEach(track => track.stop()); return; }
        player.srcObject = stream;
        await player.play();
        function scan() {
          if (!active) return;
          if (player.videoWidth && player.videoHeight) {
            canvas.width = Math.min(640, player.videoWidth);
            canvas.height = Math.round(canvas.width * player.videoHeight / player.videoWidth);
            context.drawImage(player, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            const result = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "dontInvert" });
            if (result) {
              const id = parseCode(result.data);
              if (id && assets.items.some(asset => String(asset.id) === id)) {
                setScanned(previous => [id, ...previous.filter(item => item !== id)].slice(0, 5));
              } else setError("The scanned code does not match an asset in your managed properties.");
              setCamera(false);
              return;
            }
          }
          frame = requestAnimationFrame(scan);
        }
        frame = requestAnimationFrame(scan);
      } catch {
        if (active) {
          setError("Camera unavailable. Check browser permissions or enter the code manually.");
          setCamera(false);
        }
      }
    })();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      player.srcObject = null;
    };
  }, [camera, assets.items]);

  return <Page title="QR Code Scanner" subtitle="Assets and QR codes" action={<Action variant="secondary" to="/manager/assets">Back to assets</Action>}>
    <div className="fx-grid detail">
      <Card title="Scan a QR code"><div className="fx-asset-viewfinder">
        {camera ? <video ref={video} muted playsInline aria-label="Asset scanner camera preview" /> : <strong>Position an asset QR code inside the frame</strong>}
      </div><div className="fx-asset-actions">
        <Action disabled={assets.loading || Boolean(assets.error)} onClick={() => { setError(""); setCamera(!camera); }}>{camera ? "Stop camera" : "Start camera"}</Action>
        <a href="#asset-code">Enter code manually</a>
      </div></Card>
      <Card title="Recently scanned">{scanned.length ? <ul className="fx-asset-recent">
        {scanned.map(id => {
          const asset = assets.items.find(item => String(item.id) === id);
          return asset && <li key={id}><Link to={"/manager/assets/" + id}>AST-{id} · {asset.name}</Link><p>{asset.block} · {asset.location}</p></li>;
        })}
      </ul> : <p>No assets scanned yet.</p>}</Card>
    </div>
    <Card title="Enter asset code">
      <form className="fx-asset-actions" onSubmit={event => { event.preventDefault(); find(input); }}>
        <label htmlFor="asset-code">Asset ID<input id="asset-code" placeholder="AST-002" required maxLength={40} value={input} onChange={event => setInput(event.target.value)} /></label>
        <Action type="submit" disabled={assets.loading || Boolean(assets.error)}>Find asset</Action>
      </form>
      {assets.error && <p role="alert">{assets.error} <button onClick={assets.refresh}>Retry</button></p>}
      {error && <p role="alert">{error}</p>}
    </Card>
  </Page>;
}
