import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBusinessAuth } from "@/context/BusinessAuthContext";
import { formatError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Store, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function BusinessRegister() {
    const { register, owner } = useBusinessAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: "", business_name: "", email: "", phone: "", password: "" });
    const [busy, setBusy] = useState(false);

    React.useEffect(() => { if (owner) navigate("/business/dashboard"); }, [owner]);

    const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await register(form);
            toast.success("Welcome! Your account is ready.");
            navigate("/business/dashboard");
        } catch (err) { toast.error(formatError(err)); }
        finally { setBusy(false); }
    };

    return (
        <div data-testid="business-register-page" className="min-h-[80vh] flex items-center justify-center px-4 py-12">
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
                            <Store className="w-5 h-5 text-[#1E3F20]" />
                        </div>
                        <div>
                            <h1 className="font-heading text-2xl font-bold text-[#1A1A1A]">Create business account</h1>
                            <p className="text-xs text-[#5C5C5C]">List, manage and upgrade your business</p>
                        </div>
                    </div>
                    <form onSubmit={submit} className="space-y-4">
                        <Field label="Your name">
                            <input data-testid="biz-reg-name" required value={form.name} onChange={upd("name")} className={INPUT} />
                        </Field>
                        <Field label="Business name (optional)">
                            <input data-testid="biz-reg-business" value={form.business_name} onChange={upd("business_name")} className={INPUT} />
                        </Field>
                        <Field label="Email">
                            <input data-testid="biz-reg-email" type="email" required value={form.email} onChange={upd("email")} className={INPUT} />
                        </Field>
                        <Field label="Mobile">
                            <input data-testid="biz-reg-phone" value={form.phone} onChange={upd("phone")} className={INPUT} placeholder="+9715XXXXXXXX" />
                        </Field>
                        <Field label="Password (min 6 chars)">
                            <input data-testid="biz-reg-password" type="password" required minLength={6} value={form.password} onChange={upd("password")} className={INPUT} />
                        </Field>
                        <Button data-testid="biz-reg-submit" type="submit" disabled={busy} className="w-full rounded-full bg-[#1E3F20] hover:bg-[#152e17] py-6">
                            {busy ? "Creating…" : "Create account"}
                        </Button>
                    </form>
                    <div className="mt-5 text-center text-sm text-[#5C5C5C]">
                        Already have an account? <Link to="/business/login" data-testid="goto-login" className="text-[#1E3F20] font-semibold hover:underline">Sign in</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

const INPUT = "w-full px-4 py-3 rounded-xl border border-[#E8E4DB] outline-none focus:border-[#1E3F20]";
const Field = ({ label, children }) => (
    <div>
        <label className="block text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold mb-2">{label}</label>
        {children}
    </div>
);
