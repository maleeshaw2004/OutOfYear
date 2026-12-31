
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function ManagerSidebar({ activePage, pendingCount = 0 }) {

    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    const isApplicationsActive =
        location.pathname === "/dashboard" &&
        location.hash === "#applications";

    return (
        <aside className="manager-sidebar">

            <div className="manager-brand">
                <span className="manager-brand-mark">F</span>

                <div>
                    <strong>FIXORA</strong>
                    <small>HOSTEL MANAGEMENT</small>
                </div>
            </div>

            <div className="manager-sidebar-label">
                WORKSPACE
            </div>

            <NavLink
                to="/dashboard"
                end
                className={({ isActive }) =>
                    `manager-nav-item ${
                        isActive && !isApplicationsActive ? "active" : ""
                    }`
                }
            >
                <span className="manager-nav-icon">◈</span>
                <span>Overview</span>
            </NavLink>

            <NavLink
                to="/manager/units"
                className={({ isActive }) =>
                    `manager-nav-item ${isActive ? "active" : ""}`
                }
            >
                <span className="manager-nav-icon">▣</span>
                <span>Manage Units</span>
            </NavLink>

            <NavLink
                to="/dashboard#applications"
                className={() =>
                    `manager-nav-item ${
                        isApplicationsActive ? "active" : ""
                    }`
                }
                onClick={() => {
                    if (location.pathname === "/dashboard") {
                        document.getElementById("applications")
                            ?.scrollIntoView({ behavior: "smooth" });
                    }
                }}
            >
                <span className="manager-nav-icon">♧</span>
                <span>Resident Applications</span>

                {pendingCount > 0 && (
                    <span className="manager-nav-count">
                        {pendingCount}
                    </span>
                )}
            </NavLink>

            <div className="manager-sidebar-label manager-management-label">
                MANAGEMENT
            </div>

            <NavLink
                to="/manager/technicians"
                className={({ isActive }) =>
                    `manager-nav-item ${isActive ? "active" : ""}`
                }
            >
                <span className="manager-nav-icon">🔧</span>
                <span>Technicians</span>
            </NavLink>

            <NavLink
                to="/manager/maintenance-tickets"
                className={({ isActive }) =>
                    `manager-nav-item ${isActive ? "active" : ""}`
                }
            >
                <span className="manager-nav-icon">🛠</span>
                <span>Maintenance Tickets</span>
            </NavLink>

            {/* Ticket History */}

            <NavLink
                to="/manager/ticket-history"
                className={({ isActive }) =>
                    `manager-nav-item ${isActive ? "active" : ""}`
                }
            >
                <span className="manager-nav-icon">◷</span>
                <span>Ticket History</span>
            </NavLink>

            <div className="manager-sidebar-bottom">

                <div className="manager-profile-avatar">
                    {(user?.firstName?.[0] || "M").toUpperCase()}
                </div>

                <div className="manager-profile-details">
                    <strong>{user?.firstName || "Manager"}</strong>
                    <small>Property Manager</small>
                </div>

                <button
                    className="manager-logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </div>

        </aside>
    );
}

export default ManagerSidebar;
