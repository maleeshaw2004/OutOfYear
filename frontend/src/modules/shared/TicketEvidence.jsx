import { useCallback, useState } from "react";
import api from "../../lib/api";
import { useManagerList } from "../manager/hooks/useManagerList";

export default function TicketEvidence({ role, ticketId, uploadAllowed = false }) {
  const path = "/" + role + "/maintenance-tickets/" + ticketId + "/evidence";
  const load = useCallback(() => api.get(path).then(response => response.data), [path]);
  const evidence = useManagerList(load, "Could not load evidence.");
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const form = new FormData();
      form.set("photo", photo);
      await api.post(path, form, { headers: { "Content-Type": "multipart/form-data" } });
      setPhoto(null);
      await evidence.refresh();
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not upload the photo.");
    } finally { setBusy(false); }
  }

  async function download(id) {
    setError("");
    try {
      const { data } = await api.get(path + "/" + id, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "evidence-" + id + (data.type === "image/png" ? ".png" : ".jpg");
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError("Could not download the photo."); }
  }

  return <section><h3>Evidence photos</h3>
    {error && <p role="alert">{error}</p>}
    {evidence.loading ? <p role="status">Loading evidence…</p> : evidence.error ? <p role="alert">{evidence.error} <button type="button" onClick={evidence.refresh}>Retry</button></p>
      : evidence.items.length ? <ul>{evidence.items.map((item, index) => <li key={item.id}>
        <button type="button" onClick={() => download(item.id)}>Download {item.source.toLowerCase()} photo {index + 1}</button>
      </li>)}</ul> : <p>No evidence attached.</p>}
    {uploadAllowed && <form onSubmit={save}>
      <label>Photo (JPEG or PNG, up to 5 MB)<input type="file" accept="image/jpeg,image/png" onChange={event => {
        const file = event.target.files[0];
        event.target.value = "";
        setPhoto(file?.size <= 5 * 1024 * 1024 ? file : null);
        setError(file?.size > 5 * 1024 * 1024 ? "Choose a photo up to 5 MB." : "");
      }} /></label>
      {photo && <span>{photo.name} </span>}<button type="submit" disabled={!photo || busy}>{busy ? "Uploading…" : "Upload photo"}</button>
    </form>}
  </section>;
}
