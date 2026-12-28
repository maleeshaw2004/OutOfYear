import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowRight, Megaphone, Settings2, Ticket } from "lucide-react";
import { Badge, Card, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "../../services/notificationService";

const tabs = ["All", "Unread", "Tickets", "System", "Announcements"];
const icons = { Tickets: Ticket, System: Settings2, Announcements: Megaphone };

export default function ManagerNotifications() {
  const { refreshUnread } = useOutletContext();
  const { items, loading, error, refresh } = useManagerList(listNotifications, "Could not load notifications.");
  const [tab, setTab] = useState("All");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const unread = items.filter(item => !item.read).length;
  const visible = items.filter(item => tab === "All" || (tab === "Unread" ? !item.read : item.type === tab));

  async function markRead(id) {
    setSaving(true);
    setActionError("");
    try {
      if (id === undefined) await markAllNotificationsRead();
      else await markNotificationRead(id);
      refreshUnread();
      await refresh();
    } catch (failure) {
      setActionError(failure.response?.data?.message || "Could not update notifications.");
    } finally {
      setSaving(false);
    }
  }

  function retry() {
    refreshUnread();
    refresh();
  }

  return <Page title="Notifications" subtitle="Your maintenance alerts and updates"
    action={<button className="fx-button secondary" disabled={loading || saving || !unread}
      onClick={() => markRead()}>Mark all read</button>}>
    {actionError && <p role="alert">{actionError}</p>}
    {loading ? <p role="status">Loading notifications…</p> : error
      ? <p role="alert">{error} <button onClick={retry}>Retry</button></p>
      : <>
        <div className="fx-tabs" aria-label="Notification filters">{tabs.map(value =>
          <button key={value} type="button" aria-pressed={tab === value} className={tab === value ? "active" : ""}
            onClick={() => setTab(value)}>{value}{value === "Unread" ? " (" + unread + ")" : ""}</button>
        )}</div>
        <div className="fx-stack">
          {visible.map(item => {
            const Icon = icons[item.type] || Settings2;
            return <Card key={item.id}>
              <div className="fx-notification">
                <span className="fx-icon-box"><Icon size={26} aria-hidden="true" /></span>
                <div>
                  <h2>{item.title} {!item.read && <span className="fx-unread-dot" aria-label="Unread" />}</h2>
                  <p>{item.body}</p>
                  <Badge tone="blue">{item.type}</Badge>
                </div>
                <div className="fx-actions">
                  {!item.read && <button className="fx-text-link" disabled={saving} onClick={() => markRead(item.id)}>Mark read</button>}
                  {item.ticketId && <Link className="fx-text-link" to={"/manager/tickets/" + item.ticketId}>
                    View ticket <ArrowRight size={15} aria-hidden="true" />
                  </Link>}
                </div>
              </div>
            </Card>;
          })}
          {!visible.length && <Card><p className="fx-empty">No notifications here.</p></Card>}
        </div>
      </>}
  </Page>;
}
