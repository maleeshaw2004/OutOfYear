import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loginPaths, roles } from "../modules/auth/roleRoutes";

export default function ProtectedRoute({ children, allowedRoles, loginPortal = "manager" }) {
  const { isAuthenticated, user } = useAuth();
  const login = loginPaths[loginPortal];
  if (!isAuthenticated) return <Navigate to={login} replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={roles[user?.role]?.[0] || login} replace />;
  }
  return children;
}
