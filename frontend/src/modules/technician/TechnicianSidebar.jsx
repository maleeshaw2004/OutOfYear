import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "../../context/AuthContext";

function TechnicianSidebar({ pendingCount = 0 }) {

    const { user, logout } = useAuth();

    const location = useLocation();
    const navigate = useNavigate();

    const isDashboard = location.pathname === "/technician/dashboard";

    const currentSection = location.hash.replace("#", "");

    // Scroll to selected dashboard section
    useEffect(() => {

        if (!isDashboard || !currentSection) return;

        const timer = setTimeout(() => {

            document.getElementById(currentSection)?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }, 100);

        return () => clearTimeout(timer);

    }, [isDashboard, currentSection]);


    // Logout
    const handleLogout = () => {

        logout();

        navigate("/login", { replace: true });

    };


    // Manually control active navigation item
    const getNavClass = (section) => {

        const active =
            isDashboard &&
            (
                section === "overview"
                    ? !currentSection || currentSection === "overview"
                    : currentSection === section
            );

        return `technician-nav-item ${active ? "active" : ""}`;

    };


    return (

        <aside className="technician-sidebar">

            {/* BRAND */}

            <div className="technician-brand">

                <span className="technician-brand-mark">
                    F
                </span>

                <div>
                    <strong>FIXORA</strong>
                    <small>HOSTEL MANAGEMENT</small>
                </div>

            </div>


            <p className="technician-sidebar-label">
                WORKSPACE
            </p>


            {/* OVERVIEW */}

            <NavLink
                to="/technician/dashboard#overview"
                className={() => getNavClass("overview")}
            >
                <span>▦</span>
                Overview
            </NavLink>


            {/* ASSIGNMENT REQUESTS */}

            <NavLink
                to="/technician/dashboard#assignments"
                className={() => getNavClass("assignments")}
            >

                <span>▣</span>

                <span>Assignment Requests</span>

                {pendingCount > 0 && (

                    <span className="technician-nav-count">
                        {pendingCount}
                    </span>

                )}

            </NavLink>


            {/* MY PROPERTIES */}

            <NavLink
                to="/technician/dashboard#properties"
                className={() => getNavClass("properties")}
            >

                <span>⌂</span>

                My Properties

            </NavLink>


            {/* MAINTENANCE TICKETS */}

            <NavLink
                to="/technician/maintenance-tickets"
                className={({ isActive }) =>
                    `technician-nav-item ${
                        isActive && !isDashboard ? "active" : ""
                    }`
                }
            >
               
                

                <span>⚒</span>

                Maintenance Tickets

            </NavLink>

            {/* TICKET HISTORY */}

<NavLink
    to="/technician/ticket-history"
    className={({ isActive }) =>
        `technician-nav-item ${
            isActive && !isDashboard ? "active" : ""
        }`
    }
>
    <span>◷</span>
    Ticket History
</NavLink>


            {/* PROFILE AND LOGOUT */}

            <div className="technician-sidebar-bottom">

                <div className="technician-avatar">

                    {(user?.firstName?.[0] || "T").toUpperCase()}

                </div>

                <div className="technician-profile-details">

                    <strong>
                        {user?.firstName || "Technician"}
                    </strong>

                    <small>
                        Technician
                    </small>

                </div>

                <button
                    className="technician-logout"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </div>

        </aside>

    );

}

export default TechnicianSidebar;