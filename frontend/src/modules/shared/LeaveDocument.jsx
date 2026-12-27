import { useState } from "react";
import api from "../../lib/api";

export default function LeaveDocument({ role, request, refresh }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(event) {
    const document = event.target.files[0];
    event.target.value = "";
    if (!document) return;
    setBusy(true); setError("");
    try {
      const data = new FormData();
      data.set("document", document);
      await api.post("/technician/workspace/leave/" + request.id + "/document", data, { headers: { "Content-Type": "multipart/form-data" } });
      await refresh();
    } catch (failure) { setError(failure.response?.data?.message || "Could not upload the document."); }
    finally { setBusy(false); }
  }
  async function download() {
    setError("");
    try {
      const { data } = await api.get("/" + role + "/technician-leave/" + request.id + "/document", { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "leave-document." + ({ "application/pdf": "pdf", "image/png": "png" }[data.type] || "jpg");
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError("Could not download the document."); }
  }
  return <div>
    {request.hasDocument && <button type="button" onClick={download}>Download supporting document</button>}
    {role === "technician" && request.status === "PENDING" && <label>{busy ? "Uploading…" : "Attach supporting PDF or image"}
      <input type="file" accept="application/pdf,image/jpeg,image/png" disabled={busy} onChange={upload} /></label>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
