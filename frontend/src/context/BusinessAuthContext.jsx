import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const KEY = "alain_owner_token";
const BusinessAuthContext = createContext(null);

export const BusinessAuthProvider = ({ children }) => {
    const [owner, setOwner] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const t = localStorage.getItem(KEY);
        if (!t) { setLoading(false); return; }
        api.get("/business/me", { headers: { Authorization: `Bearer ${t}` } })
            .then((r) => setOwner({ ...r.data, token: t }))
            .catch(() => { localStorage.removeItem(KEY); setOwner(null); })
            .finally(() => setLoading(false));
    }, []);

    const register = async (data) => {
        const r = await api.post("/business/register", data);
        localStorage.setItem(KEY, r.data.token);
        setOwner(r.data);
        return r.data;
    };

    const login = async (email, password) => {
        const r = await api.post("/business/login", { email, password });
        localStorage.setItem(KEY, r.data.token);
        setOwner(r.data);
        return r.data;
    };

    const logout = () => {
        localStorage.removeItem(KEY);
        setOwner(null);
    };

    const getToken = () => localStorage.getItem(KEY);

    const ownerApi = {
        get: (url, cfg = {}) => api.get(url, { ...cfg, headers: { ...(cfg.headers || {}), Authorization: `Bearer ${getToken()}` } }),
        post: (url, body, cfg = {}) => api.post(url, body, { ...cfg, headers: { ...(cfg.headers || {}), Authorization: `Bearer ${getToken()}` } }),
        patch: (url, body, cfg = {}) => api.patch(url, body, { ...cfg, headers: { ...(cfg.headers || {}), Authorization: `Bearer ${getToken()}` } }),
        delete: (url, cfg = {}) => api.delete(url, { ...cfg, headers: { ...(cfg.headers || {}), Authorization: `Bearer ${getToken()}` } }),
    };

    return (
        <BusinessAuthContext.Provider value={{ owner, loading, register, login, logout, ownerApi, getToken }}>
            {children}
        </BusinessAuthContext.Provider>
    );
};

export const useBusinessAuth = () => useContext(BusinessAuthContext);
