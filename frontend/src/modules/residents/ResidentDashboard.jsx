import React, { useEffect, useState } from "react";
import api from "../../lib/api";
import "./ResidentDashboard.css";

function ResidentDashboard() {

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [user, setUser] = useState(null);

    useEffect(() => {

        const storedUser = JSON.parse(localStorage.getItem("user"));
        const token = localStorage.getItem("token");

        setUser(storedUser);

        const fetchProperties = async () => {

            try {

                const response = await api.get("/resident/dashboard/my-properties");

                setProperties(response.data);

            } catch (err) {

                setError(
                    err.response?.data?.message ||
                    "Unable to load your properties."
                );

            } finally {

                setLoading(false);
            }
        };

        if (token) {
            fetchProperties();
        } else {
            setError("Please login again.");
            setLoading(false);
        }

    }, []);

    return (
        <div className="resident-dashboard">

            <header className="resident-header">
                <h2>FIXORA</h2>

                <div>
                    Welcome, {user?.firstName || "Resident"}
                </div>
            </header>

            <main className="resident-content">

                <h1>My Properties</h1>

                <p className="resident-subtitle">
                    View your registered properties and unit details.
                </p>

                {loading && <p>Loading properties...</p>}

                {error && <p className="resident-error">{error}</p>}

                {!loading && !error && properties.length === 0 && (
                    <p>No approved properties found.</p>
                )}

                <div className="resident-property-grid">

                    {properties.map((property) => (

                        <div
                            className="resident-property-card"
                            key={property.applicationId}
                        >

                            <h2>{property.propertyName}</h2>

                            <p>
                                <strong>Address:</strong> {property.address}
                            </p>

                            <p>
                                <strong>City:</strong> {property.city}
                            </p>

                            <hr />

                            <h3>My Unit Details</h3>

                            <p>
                                <strong>Building:</strong> {property.buildingName}
                            </p>

                            <p>
                                <strong>Floor:</strong> {property.floorName}
                            </p>

                            <p>
                                <strong>Unit:</strong> {property.unitNumber}
                            </p>

                            <p>
                                <strong>Unit Type:</strong> {property.unitType}
                            </p>

                            <span className="resident-status">
                                {property.applicationStatus}
                            </span>

                        </div>

                    ))}

                </div>

            </main>

        </div>
    );
}

export default ResidentDashboard;
