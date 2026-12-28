import { createContext, useContext, useState } from "react";
import { loginUser } from "../modules/auth/services/authService";
import { roles } from "../modules/auth/roleRoutes";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() =>
    localStorage.getItem("token")
  );

  // Login
  const login = async (credentials, portal) => {

    const response = await loginUser(credentials);
    const role = roles[response.role];
    if (!role) throw new Error("Your account role is not recognized.");
    if (portal && role[1] !== portal) {
      throw new Error("This account uses the other sign-in page. Follow the link below.");
    }

    // Save JWT token
    localStorage.setItem("token", response.token);
    setToken(response.token);

    // Save user details
    const userData = {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      username: response.username,
      email: response.email,
      role: response.role,
    };

    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);

    return response;
  };

  // Logout
  const logout = () => {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  };

  const isAuthenticated = !!token;

  function updateProfile({ firstName, lastName, email, phone }) {
    if (!user) return;
    const updated = { ...user, firstName, lastName, email, phone };
    localStorage.setItem("user", JSON.stringify(updated));
    setUser(updated);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        login,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  return useContext(AuthContext);
};
