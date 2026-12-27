import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    getAvailableProperties,
    getPropertyUnits,
    registerResident
} from "../auth/services/authService";

import "./ResidentRegister.css";


const initialForm = {

    firstName: "",
    lastName: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",

    propertyId: "",
    unitId: ""

};


function ResidentRegister() {

    const [formData, setFormData] = useState(initialForm);

    const [properties, setProperties] = useState([]);

    const [units, setUnits] = useState([]);

    const [loadingProperties, setLoadingProperties] = useState(true);

    const [loadingUnits, setLoadingUnits] = useState(false);

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");


    // Load properties when page opens
    useEffect(() => {

        let active = true;

        const loadProperties = async () => {

            try {

                const data = await getAvailableProperties();

                if (active) {
                    setProperties(data);
                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Could not load properties."
                    );

                }

            } finally {

                if (active) {
                    setLoadingProperties(false);
                }

            }

        };

        loadProperties();

        return () => {
            active = false;
        };

    }, []);


    // Handle form changes
    const handleChange = async (event) => {

        const { name, value } = event.target;

        setError("");
        setSuccess("");


        // Property selection
        if (name === "propertyId") {

            setFormData(current => ({
                ...current,
                propertyId: value,
                unitId: ""
            }));

            setUnits([]);

            if (!value) return;

            setLoadingUnits(true);

            try {

                const data = await getPropertyUnits(value);

                setUnits(data);

            } catch (err) {

                setError(
                    err.response?.data?.message ||
                    "Could not load rooms for this property."
                );

            } finally {

                setLoadingUnits(false);

            }

            return;
        }


        setFormData(current => ({
            ...current,
            [name]: value
        }));

    };


    // Submit registration
    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");
        setSuccess("");


        // Password validation
        if (formData.password !== formData.confirmPassword) {

            setError("Passwords do not match.");

            return;
        }


        // Property and Unit validation
        if (!formData.propertyId || !formData.unitId) {

            setError("Please select both a property and a room.");

            return;
        }


        setSubmitting(true);

        try {

            const payload = {

                firstName: formData.firstName.trim(),

                lastName: formData.lastName.trim(),

                username: formData.username.trim(),

                email: formData.email.trim(),

                phone: formData.phone.trim(),

                password: formData.password,

                propertyId: Number(formData.propertyId),

                unitId: Number(formData.unitId)

            };


            const response = await registerResident(payload);


            setSuccess(
                response.message ||
                "Registration submitted successfully."
            );


            setFormData(initialForm);

            setUnits([]);


        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Registration failed. Please check your details."
            );

        } finally {

            setSubmitting(false);

        }

    };


    return (

        <main className="resident-register-page">

            <section className="resident-register-card">


                {/* Header */}

                <header className="resident-register-header">

                    <h1>FIXORA</h1>

                    <h2>Resident Registration</h2>

                    <p>
                        Create your account and request access to your hostel.
                    </p>

                </header>


                <form onSubmit={handleSubmit}>


                    {/* Personal Details */}

                    <h3>Personal Details</h3>

                    <div className="resident-form-grid">


                        <label>

                            First Name

                            <input
                                name="firstName"
                                value={formData.firstName}
                                onChange={handleChange}
                                required
                                autoComplete="given-name"
                            />

                        </label>


                        <label>

                            Last Name

                            <input
                                name="lastName"
                                value={formData.lastName}
                                onChange={handleChange}
                                required
                                autoComplete="family-name"
                            />

                        </label>


                        <label>

                            Username

                            <input
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                autoComplete="username"
                            />

                        </label>


                        <label>

                            Email Address

                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                                autoComplete="email"
                            />

                        </label>


                        <label>

                            Phone Number

                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                                autoComplete="tel"
                            />

                        </label>


                        <label>

                            Password

                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                minLength="8"
                                autoComplete="new-password"
                            />

                        </label>


                        <label>

                            Confirm Password

                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                required
                                minLength="8"
                                autoComplete="new-password"
                            />

                        </label>


                    </div>


                    {/* Hostel Details */}

                    <h3 className="resident-section-title">
                        Hostel Details
                    </h3>


                    <div className="resident-form-grid">


                        {/* Property Selection */}

                        <label>

                            Choose Property

                            <select
                                name="propertyId"
                                value={formData.propertyId}
                                onChange={handleChange}
                                required
                                disabled={loadingProperties}
                            >

                                <option value="">

                                    {loadingProperties
                                        ? "Loading properties..."
                                        : "Select your hostel"}

                                </option>


                                {properties.map(property => (

                                    <option
                                        key={property.id}
                                        value={property.id}
                                    >

                                        {property.propertyName} — {property.city}

                                    </option>

                                ))}


                            </select>

                        </label>


                        {/* Unit Selection */}

                        <label>

                            Choose Room / Unit

                            <select
                                name="unitId"
                                value={formData.unitId}
                                onChange={handleChange}
                                required
                                disabled={
                                    !formData.propertyId ||
                                    loadingUnits ||
                                    units.length === 0
                                }
                            >

                                <option value="">

                                    {loadingUnits
                                        ? "Loading rooms..."
                                        : "Select your room/unit"}

                                </option>


                                {units.map(unit => (

                                    <option
                                        key={unit.id}
                                        value={unit.id}
                                    >

                                        {unit.unitNumber}

                                        {unit.unitType
                                            ? ` (${unit.unitType})`
                                            : ""}

                                        {" — "}

                                        {unit.buildingName}, {unit.floorName}

                                    </option>

                                ))}


                            </select>

                        </label>


                    </div>


                    {formData.propertyId &&
                        !loadingUnits &&
                        units.length === 0 && (

                            <p className="resident-form-hint">

                                No rooms/units are currently available
                                under this property.

                            </p>

                        )}


                    {/* Error Message */}

                    {error && (

                        <div className="resident-form-message error">

                            {error}

                        </div>

                    )}


                    {/* Success Message */}

                    {success && (

                        <div className="resident-form-message success">

                            {success}

                            <br />

                            Please wait until the relevant
                            Property Manager reviews your application.

                        </div>

                    )}


                    {/* Submit Button */}

                    <button

                        className="resident-submit-button"

                        type="submit"

                        disabled={
                            submitting ||
                            loadingProperties ||
                            loadingUnits ||
                            properties.length === 0 ||
                            units.length === 0
                        }

                    >

                        {submitting
                            ? "Submitting..."
                            : "Submit Registration"}

                    </button>


                </form>


                {/* Back to Login */}

                <p className="resident-login-link">

                    Already have an account?

                    {" "}

                    <Link to="/login/community">
                        Back to Login
                    </Link>

                </p>


            </section>

        </main>

    );

}


export default ResidentRegister;