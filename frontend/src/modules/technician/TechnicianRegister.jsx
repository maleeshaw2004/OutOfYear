import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { registerTechnician } from "./services/technicianService";

import "./TechnicianRegister.css";

function TechnicianRegister() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        username: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        specialization: "",
        qualification: "",
        experienceYears: ""
    });

    const [qualificationDocument, setQualificationDocument] =
        useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

    };

    const handleFileChange = (e) => {

        const file = e.target.files?.[0];

        setQualificationDocument(file || null);

    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        if (formData.password !== formData.confirmPassword) {

            setError("Passwords do not match.");
            return;

        }

        if (formData.password.length < 8) {

            setError("Password must contain at least 8 characters.");
            return;

        }

        if (!qualificationDocument) {

            setError("Please upload your qualification certificate.");
            return;

        }

        const allowedTypes = [
            "pdf",
            "jpg",
            "jpeg",
            "png"
        ];

        const extension = qualificationDocument.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!allowedTypes.includes(extension)) {

            setError("Only PDF, JPG, JPEG and PNG files are allowed.");
            return;

        }

        if (qualificationDocument.size > 5 * 1024 * 1024) {

            setError("File size must be 5 MB or smaller.");
            return;

        }

        const data = new FormData();

        data.append("firstName", formData.firstName);
        data.append("lastName", formData.lastName);
        data.append("username", formData.username);
        data.append("email", formData.email);
        data.append("phone", formData.phone);
        data.append("password", formData.password);

        data.append("specialization", formData.specialization);
        data.append("qualification", formData.qualification);

        data.append(
            "experienceYears",
            formData.experienceYears
        );

        data.append(
            "qualificationDocument",
            qualificationDocument
        );

        setLoading(true);

        try {

            const response = await registerTechnician(data);

            setSuccess(
                response.message ||
                "Technician registration successful!"
            );

            setTimeout(() => {

                navigate("/login/community");

            }, 2000);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Registration failed. Please try again."
            );

        } finally {

            setLoading(false);

        }

    };

    return (

        <div className="technician-register-container">

            <div className="technician-register-card">

                <div className="technician-register-header">

                    <h1>FIXORA</h1>

                    <p>Technician Registration</p>

                    <span>
                        Join our maintenance service team
                    </span>

                </div>


                <form onSubmit={handleSubmit}>

                    {/* Personal Information */}

                    <h3>Personal Information</h3>

                    <div className="technician-form-grid">

                        <div className="technician-form-group">

                            <label>First Name</label>

                            <input
                                type="text"
                                name="firstName"
                                value={formData.firstName}
                                onChange={handleChange}
                                placeholder="Enter first name"
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Last Name</label>

                            <input
                                type="text"
                                name="lastName"
                                value={formData.lastName}
                                onChange={handleChange}
                                placeholder="Enter last name"
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Username</label>

                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                placeholder="Choose a username"
                                maxLength={50}
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Email Address</label>

                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="example@gmail.com"
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Phone Number</label>

                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="07XXXXXXXX"
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Specialization</label>

                            <select
                                name="specialization"
                                value={formData.specialization}
                                onChange={handleChange}
                                required
                            >

                                <option value="">
                                    Select specialization
                                </option>

                                <option value="Electrical">
                                    Electrical
                                </option>

                                <option value="Plumbing">
                                    Plumbing
                                </option>

                                <option value="Carpentry">
                                    Carpentry
                                </option>

                                <option value="Masonry">
                                    Masonry
                                </option>

                                <option value="Painting">
                                    Painting
                                </option>

                                <option value="HVAC">
                                    HVAC
                                </option>

                                <option value="General Maintenance">
                                    General Maintenance
                                </option>

                                <option value="Other">
                                    Other
                                </option>

                            </select>

                        </div>

                    </div>


                    {/* Professional Information */}

                    <h3>Professional Information</h3>

                    <div className="technician-form-grid">

                        <div className="technician-form-group">

                            <label>Qualification</label>

                            <input
                                type="text"
                                name="qualification"
                                value={formData.qualification}
                                onChange={handleChange}
                                placeholder="e.g. NVQ Level 4 - Electrical"
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Experience (Years)</label>

                            <input
                                type="number"
                                name="experienceYears"
                                value={formData.experienceYears}
                                onChange={handleChange}
                                placeholder="Enter experience years"
                                min="0"
                                max="60"
                                required
                            />

                        </div>

                    </div>


                    {/* Qualification Document */}

                    <div className="technician-form-group technician-file-group">

                        <label>
                            Qualification Certificate
                        </label>

                        <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleFileChange}
                            required
                        />

                        <small>
                            Supported formats: PDF, JPG, JPEG, PNG.
                            Maximum size: 5 MB.
                        </small>

                        {qualificationDocument && (

                            <p className="selected-file">

                                Selected: {qualificationDocument.name}

                            </p>

                        )}

                    </div>


                    {/* Account Security */}

                    <h3>Account Security</h3>

                    <div className="technician-form-grid">

                        <div className="technician-form-group">

                            <label>Password</label>

                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Create password"
                                minLength={8}
                                required
                            />

                        </div>


                        <div className="technician-form-group">

                            <label>Confirm Password</label>

                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm password"
                                required
                            />

                        </div>

                    </div>


                    {/* Messages */}

                    {error && (

                        <div className="technician-register-error">

                            {error}

                        </div>

                    )}


                    {success && (

                        <div className="technician-register-success">

                            {success}

                        </div>

                    )}


                    {/* Submit */}

                    <button
                        type="submit"
                        className="technician-register-button"
                        disabled={loading}
                    >

                        {loading
                            ? "Creating Account..."
                            : "Create Technician Account"
                        }

                    </button>


                </form>


                <div className="technician-register-footer">

                    <p>
                        Already have an account?
                        {" "}
                        <Link to="/login/community">
                            Login
                        </Link>
                    </p>

                </div>

            </div>

        </div>

    );

}

export default TechnicianRegister;
