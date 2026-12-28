import { useEffect, useReducer, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import ManagerSidebar from "../components/ManagerSidebar";
import { getUnreadCount } from "../services/notificationService";
import "../styles/ManagerLayout.css";

export function ManagerLayout({ children, unread }) {
  const [count, setCount] = useState(null);
  const [revision, refreshUnread] = useReducer(value => value + 1, 0);
  const { pathname } = useLocation();

  useEffect(() => {
    // The dashboard already includes the unread count in its own response.
    if (unread !== undefined) return;
    const controller = new AbortController();
    getUnreadCount(controller.signal)
      .then(value => { if (!controller.signal.aborted) setCount(value); })
      .catch(() => { if (!controller.signal.aborted) setCount(null); });
    return () => controller.abort();
  }, [pathname, revision, unread]);

  return <div className="fx-manager">
    <ManagerSidebar unreadCount={unread ?? count ?? 0} />
    <div className="fx-shell">{children ?? <Outlet context={{ refreshUnread }} />}</div>
  </div>;
}
