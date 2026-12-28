import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { loginPaths, roles } from "../roleRoutes";
import logo from "../../../assets/brand-mark.png";
import "./StaffLogin.css";

export default function Login({ portal, adminAvailable = false, technicianAvailable = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const staff = portal !== "community";
  const communityRoles = technicianAvailable ? "Resident and Technician" : "Resident";
  const roleName = staff ? (portal === "admin" ? "Admin" : "Property Manager") : communityRoles;
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = form.get("username").trim();
    setError("");
    if (!username) {
      setError("Enter your username.");
      return;
    }
    setBusy(true);
    try {
      const user = await login({ username, password: form.get("password") }, portal);
      navigate(roles[user.role][0], { replace: true });
    } catch (failure) {
      setError(failure.response?.data?.message || failure.message || "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return <main className={staff ? "login-container staff-login" : "login-container staff-login community-login"}>
    <aside className="staff-login-brand">
      <div className="staff-login-logo"><img src={logo} alt="" /><div><strong>Fixora</strong>{!staff && <small>Community Portal</small>}</div></div>
      <div className="staff-login-welcome"><p>Welcome to<br />Fixora</p><span>{staff ? roleName + " portal" : "Sign in to your " + roleName.toLowerCase().replace(" and ", " or ") + " workspace."}</span></div>
    </aside>
    <div className="login-card">
    <h2>Sign in</h2>
    <p className="staff-login-description">{staff ? "Use your " + roleName + " account." : "Use your " + communityRoles.toLowerCase().replace(" and ", " or ") + " account."}</p>
    <form onSubmit={submit}>
      <div className="form-group"><label htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" placeholder={staff ? undefined : "Enter your username"} required /></div>
      <div className="form-group"><label htmlFor="password">Password</label>
        <div className="password-wrapper">
          <input id="password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required />
          <button className="show-password-btn" type="button" onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
        </div>
      </div>
      {error && <p className="login-error" role="alert">{error}</p>}
      <button className="login-button" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
    <div className="register-section">
      {adminAvailable && portal !== "admin" && <p><Link to={loginPaths.admin}>Admin sign in</Link></p>}
      {portal !== "manager" && <p><Link to={loginPaths.manager}>Manager sign in</Link></p>}
      {staff && <p><Link to={loginPaths.community}>{communityRoles} sign in</Link></p>}
      {portal === "manager" && <Link to="/register/manager">Register as Property Manager</Link>}
      {!staff && <>
        <Link to="/register/resident">Register as Resident</Link>
        {technicianAvailable && <p><Link to="/register/technician">Register as Technician</Link></p>}
      </>}
    </div>
  </div></main>;
}
