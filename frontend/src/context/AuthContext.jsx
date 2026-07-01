import React, { createContext, useContext, useEffect, useState } from "react";
import { api, setAdminToken, getAdminToken } from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [admin, setAdmin] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const check = async () => {
            if (!getAdminToken()) {
                setLoading(false);
                return;
            }
            try {
                const res = await api.get("/auth/me");
                setAdmin(res.data);
            } catch {
                setAdminToken(null);
                setAdmin(null);
            } finally {
                setLoading(false);
            }
        };
        check();
    }, []);

    const login = async (email, password) => {
        const res = await api.post("/auth/login", { email, password });
        setAdminToken(res.data.token);
        setAdmin(res.data);
        return res.data;
    };

    const logout = async () => {
        try { await api.post("/auth/logout"); } catch {}
        setAdminToken(null);
        setAdmin(null);
    };

    return (
        <AuthContext.Provider value={{ admin, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
