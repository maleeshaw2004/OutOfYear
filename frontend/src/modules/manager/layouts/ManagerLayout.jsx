import { Outlet } from "react-router-dom";
import ManagerSidebar from "../components/ManagerSidebar";
import "../styles/ManagerLayout.css";

export function ManagerLayout({ children, unread }) {
  return <div className="fx-manager">
    <ManagerSidebar unreadCount={unread} />
    <div className="fx-shell">{children ?? <Outlet />}</div>
  </div>;
}
