import { Outlet } from "react-router-dom";
import ManagerSidebar from "../components/ManagerSidebar";
import "../styles/ManagerLayout.css";

export function ManagerLayout() {
  return <div className="fx-manager">
    <ManagerSidebar />
    <div className="fx-shell"><Outlet /><footer className="fx-footer">© 2026 Fixora. All rights reserved.<span>Manager workspace · Frontend demo</span></footer></div>
  </div>;
}
