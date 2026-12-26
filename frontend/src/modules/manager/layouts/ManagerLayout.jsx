import { Outlet } from "react-router-dom";
import ManagerSidebar from "../components/ManagerSidebar";
import "../styles/ManagerLayout.css";

export function ManagerLayout({ children, unread }) {
  return <div className="fx-manager">
    <ManagerSidebar unreadCount={unread} />
    <div className="fx-shell">{children ?? <Outlet />}<footer className="fx-footer">© 2026 Fixora. All rights reserved.<span>Manager workspace{!children && " · Frontend demo"}</span></footer></div>
  </div>;
}
