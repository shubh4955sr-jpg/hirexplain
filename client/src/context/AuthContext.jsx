import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("hirexplain-token");
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem("hirexplain-token");
      })
      .finally(() => setLoading(false));
  }, []);

  const authenticate = useCallback(async (endpoint, payload) => {
    const { data } = await api.post(`/auth/${endpoint}`, payload);
    localStorage.setItem("hirexplain-token", data.token);
    setUser(data.user);
    navigate(data.user.role === "candidate" ? "/candidate" : "/recruiter");
    toast.success(endpoint === "login" ? "Welcome back" : "Account created");
  }, [navigate]);

  const logout = useCallback(() => {
    localStorage.removeItem("hirexplain-token");
    setUser(null);
    navigate("/");
  }, [navigate]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login: (payload) => authenticate("login", payload),
      signup: (payload) => authenticate("signup", payload),
      logout,
    }),
    [user, loading, authenticate, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
