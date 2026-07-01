import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Lock, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function AdminLogin() {
    const { login, admin } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("admin@alain-directory.ae");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);

    React.useEffect(() => { if (admin) navigate("/admin"); }, [admin, navigate]);

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await login(email, password);
            navigate("/admin");
        } catch (err) {
            toast.error(formatError(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div data-testid="admin-login-page" className="min-h-[80vh] flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md">
                <Link to="/" className="flex items-center gap-2 justify-center mb-8">
                    <div className="w-10 h-10 rounded-xl bg-[#1E3F20] flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <span className="font-heading font-bold text-xl text-[#1E3F20]">Al Ain Directory</span>
                </Link>
                <div className="bg-white border border-[#E8E4DB] rounded-3xl p-8 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-[#F3F0EA] flex items-center justify-center">
                            <Lock className="w-5 h-5 text-[#1E3F20]" />
                        </div>
                        <div>
                            <h1 className="font-heading text-2xl font-bold text-[#1A1A1A]">Admin login</h1>
                            <p className="text-xs text-[#5C5C5C]">Sign in to manage the directory</p>
                        </div>
                    </div>
                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold mb-2">Email</label>
                            <input
                                data-testid="admin-email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-[#E8E4DB] outline-none focus:border-[#1E3F20]"
                            />
                        </div>
                        <div>
                            <label className="block text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold mb-2">Password</label>
                            <input
                                data-testid="admin-password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-[#E8E4DB] outline-none focus:border-[#1E3F20]"
                            />
                        </div>
                        <Button data-testid="admin-submit" type="submit" disabled={busy} className="w-full rounded-full bg-[#1E3F20] hover:bg-[#152e17] py-6">
                            {busy ? "Signing in…" : "Sign in"}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}
