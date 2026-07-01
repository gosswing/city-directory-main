import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBusinessAuth } from "@/context/BusinessAuthContext";
import { api, formatError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { ImageUpload } from "@/components/ImageUpload";
import {
    Crown, Sparkles, LogOut, MapPin, Plus, Pencil, Star, ExternalLink,
    Clock, CheckCircle2, XCircle
} from "lucide-react";
import { toast } from "sonner";

const INPUT = "w-full px-3 py-2 rounded-lg border border-[#E8E4DB] outline-none focus:border-[#1E3F20] text-sm";

export default function BusinessDashboard() {
    const { owner, loading, logout, ownerApi } = useBusinessAuth();
    const navigate = useNavigate();
    const [listings, setListings] = useState([]);
    const [plans, setPlans] = useState([]);
    const [upgradeTarget, setUpgradeTarget] = useState(null);
    const [editTarget, setEditTarget] = useState(null);
    const [busy, setBusy] = useState({});

    useEffect(() => {
        if (!loading && !owner) navigate("/business/login");
    }, [owner, loading, navigate]);

    const refresh = async () => {
        const [l, p] = await Promise.all([
            ownerApi.get("/business/listings"),
            api.get("/payments/plans"),
        ]);
        setListings(l.data);
        setPlans(p.data);
    };

    useEffect(() => { if (owner) refresh(); }, [owner]);

    if (loading || !owner) return <div className="p-20 text-center text-[#5C5C5C]">Loading…</div>;

    const startUpgrade = async (listing, planId) => {
        setBusy({ [listing.id + planId]: true });
        try {
            const origin = window.location.origin;
            const r = await ownerApi.post("/payments/checkout/session", {
                listing_id: listing.id, plan: planId, origin_url: origin,
            });
            window.location.href = r.data.url;
        } catch (e) {
            toast.error(formatError(e));
            setBusy({});
        }
    };

    return (
        <div data-testid="business-dashboard" className="bg-[#FCFBF8] min-h-screen">
            <div className="bg-[#1E3F20] text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between flex-wrap gap-3">
                    <div>
                        <span className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">Business</span>
                        <h1 className="font-heading text-2xl md:text-3xl font-bold mt-1">Welcome, {owner.name}</h1>
                        {owner.business_name && <p className="text-sm text-white/70 mt-0.5">{owner.business_name}</p>}
                    </div>
                    <div className="flex gap-2">
                        <Link to="/submit"><Button className="rounded-full bg-[#D4AF37] hover:bg-[#bf9a2b] text-white"><Plus className="w-4 h-4 mr-1.5" />Add new listing</Button></Link>
                        <Button data-testid="biz-logout" onClick={() => { logout(); navigate("/"); }} variant="outline" className="rounded-full bg-transparent border-white/30 text-white hover:bg-white/10">
                            <LogOut className="w-4 h-4 mr-1.5" />Logout
                        </Button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <h2 className="font-heading text-2xl font-bold text-[#1A1A1A] mb-6">My listings ({listings.length})</h2>
                {listings.length === 0 ? (
                    <div className="text-center bg-white rounded-3xl border border-[#E8E4DB] p-12">
                        <MapPin className="w-12 h-12 text-[#C5A880] mx-auto" />
                        <h3 className="font-heading text-xl font-semibold text-[#1A1A1A] mt-4">No listings yet</h3>
                        <p className="text-sm text-[#5C5C5C] mt-2">Add your first business to start being discovered.</p>
                        <Link to="/submit" className="inline-block mt-6">
                            <Button data-testid="biz-add-first" className="rounded-full bg-[#1E3F20] hover:bg-[#152e17]">Add a listing</Button>
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {listings.map((l) => (
                            <div key={l.id} className="bg-white rounded-2xl border border-[#E8E4DB] overflow-hidden" data-testid={`biz-listing-${l.id}`}>
                                <div className="aspect-[16/8] bg-[#F3F0EA]">
                                    {l.cover_photo && <img src={l.cover_photo} alt={l.name} className="w-full h-full object-cover" />}
                                </div>
                                <div className="p-5">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <h3 className="font-heading font-semibold text-lg text-[#1A1A1A] truncate">{l.name}</h3>
                                        <StatusChip status={l.status} />
                                    </div>
                                    <div className="text-xs text-[#5C5C5C] capitalize mb-3">{l.category?.replace("-", " ")} {l.area && `· ${l.area}`}</div>

                                    <div className="flex items-center gap-3 text-xs text-[#5C5C5C] mb-4">
                                        <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-[#D4AF37] text-[#D4AF37]" /> {l.rating || 0}</span>
                                        <span>{l.review_count || 0} reviews</span>
                                        <PlanChip plan={l.plan} />
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {l.status === "approved" && (
                                            <Link to={`/listing/${l.id}`}>
                                                <Button variant="outline" size="sm" className="rounded-full"><ExternalLink className="w-3.5 h-3.5 mr-1" />View</Button>
                                            </Link>
                                        )}
                                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => setEditTarget(l)} data-testid={`biz-edit-${l.id}`}>
                                            <Pencil className="w-3.5 h-3.5 mr-1" />Edit
                                        </Button>
                                        {l.plan !== "featured" && (
                                            <Button size="sm" className="rounded-full bg-[#D4AF37] hover:bg-[#bf9a2b] text-white" onClick={() => setUpgradeTarget(l)} data-testid={`biz-upgrade-${l.id}`}>
                                                <Sparkles className="w-3.5 h-3.5 mr-1" />Upgrade
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {upgradeTarget && (
                <UpgradeDialog
                    listing={upgradeTarget}
                    plans={plans}
                    onClose={() => setUpgradeTarget(null)}
                    onSelect={(planId) => startUpgrade(upgradeTarget, planId)}
                    busy={busy}
                />
            )}

            {editTarget && (
                <EditOwnListing
                    listing={editTarget}
                    onClose={() => setEditTarget(null)}
                    onSaved={() => { refresh(); setEditTarget(null); }}
                    ownerApi={ownerApi}
                />
            )}
        </div>
    );
}

const StatusChip = ({ status }) => {
    const cfg = {
        approved: { Icon: CheckCircle2, cls: "bg-[#1E3F20]/10 text-[#1E3F20]" },
        pending: { Icon: Clock, cls: "bg-[#D4AF37]/15 text-[#9C8055]" },
        rejected: { Icon: XCircle, cls: "bg-red-50 text-red-700" },
    }[status] || { Icon: Clock, cls: "bg-gray-100 text-gray-700" };
    return <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.15em] ${cfg.cls}`}><cfg.Icon className="w-3 h-3" />{status}</span>;
};

const PlanChip = ({ plan }) => {
    if (plan === "featured") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AF37]/15 text-[#9C8055] text-[10px] font-semibold uppercase tracking-[0.15em]"><Sparkles className="w-3 h-3" />Featured</span>;
    if (plan === "premium") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1E3F20]/10 text-[#1E3F20] text-[10px] font-semibold uppercase tracking-[0.15em]"><Crown className="w-3 h-3" />Premium</span>;
    return <span className="text-[10px] uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">Free</span>;
};

const UpgradeDialog = ({ listing, plans, onClose, onSelect, busy }) => {
    const planMeta = {
        premium: { icon: Crown, color: "bg-[#1E3F20]", text: "text-white", features: ["Premium badge", "Appears above free listings", "WhatsApp button", "Up to 12 photos", "Special offers"] },
        featured: { icon: Sparkles, color: "bg-[#D4AF37]", text: "text-white", features: ["Everything in Premium", "Top of search results", "Homepage featured spot", "Banner placement", "Priority support"] },
    };
    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader><DialogTitle>Upgrade "{listing.name}"</DialogTitle></DialogHeader>
                <p className="text-sm text-[#5C5C5C] mb-4">Choose a plan. Activation is for 30 days from successful payment.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {plans.map((p) => {
                        const meta = planMeta[p.id] || {};
                        const Icon = meta.icon;
                        return (
                            <div key={p.id} className={`rounded-2xl border-2 border-[#E8E4DB] p-5 ${listing.plan === p.id ? "opacity-50" : ""}`} data-testid={`upgrade-plan-${p.id}`}>
                                <div className="flex items-center gap-2 mb-2">
                                    {Icon && <div className={`w-8 h-8 rounded-lg ${meta.color} flex items-center justify-center`}><Icon className={`w-4 h-4 ${meta.text}`} /></div>}
                                    <h4 className="font-heading font-bold text-lg capitalize text-[#1A1A1A]">{p.id}</h4>
                                </div>
                                <div className="font-heading text-3xl font-bold text-[#1A1A1A]">AED {p.amount}<span className="text-sm text-[#5C5C5C] font-medium">/30 days</span></div>
                                <ul className="mt-4 space-y-1.5">
                                    {(meta.features || []).map((f) => (<li key={f} className="text-sm text-[#1A1A1A] flex items-start gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 mt-0.5 text-[#1E3F20] shrink-0" />{f}</li>))}
                                </ul>
                                <Button
                                    data-testid={`upgrade-pay-${p.id}`}
                                    onClick={() => onSelect(p.id)}
                                    disabled={busy[listing.id + p.id] || listing.plan === p.id}
                                    className="w-full rounded-full bg-[#1E3F20] hover:bg-[#152e17] mt-5"
                                >
                                    {listing.plan === p.id ? "Already on this plan" : busy[listing.id + p.id] ? "Redirecting…" : `Pay AED ${p.amount}`}
                                </Button>
                            </div>
                        );
                    })}
                </div>
                <p className="text-xs text-[#5C5C5C] mt-3">Payments processed securely by Stripe.</p>
            </DialogContent>
        </Dialog>
    );
};

const EditOwnListing = ({ listing, onClose, onSaved, ownerApi }) => {
    const [form, setForm] = useState({ ...listing });
    const [saving, setSaving] = useState(false);
    const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });
    const arrToStr = (a) => Array.isArray(a) ? a.join(", ") : (a || "");
    const split = (s) => typeof s === "string" ? s.split(",").map((x) => x.trim()).filter(Boolean) : s;

    const save = async () => {
        setSaving(true);
        try {
            const data = { ...form };
            ["tags", "services", "products", "dishes"].forEach((k) => data[k] = split(data[k]));
            // remove fields owner can't edit
            ["id", "status", "plan", "owner_id", "rating", "review_count", "created_at", "category", "type", "_id"].forEach((k) => delete data[k]);
            await ownerApi.patch(`/business/listings/${listing.id}`, data);
            toast.success("Listing updated");
            onSaved();
        } catch (e) { toast.error(formatError(e)); } finally { setSaving(false); }
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Edit listing</DialogTitle></DialogHeader>
                <div className="space-y-3">
                    <input placeholder="Name" value={form.name || ""} onChange={upd("name")} className={INPUT} data-testid="biz-edit-name" />
                    <textarea placeholder="Short description" value={form.short_description || ""} onChange={upd("short_description")} rows={2} className={INPUT} />
                    <textarea placeholder="Full description" value={form.description || ""} onChange={upd("description")} rows={4} className={INPUT} />
                    <div className="grid grid-cols-2 gap-3">
                        <input placeholder="Area" value={form.area || ""} onChange={upd("area")} className={INPUT} />
                        <input placeholder="Address" value={form.address || ""} onChange={upd("address")} className={INPUT} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input placeholder="Phone" value={form.phone || ""} onChange={upd("phone")} className={INPUT} />
                        <input placeholder="WhatsApp" value={form.whatsapp || ""} onChange={upd("whatsapp")} className={INPUT} />
                    </div>
                    <input placeholder="Opening hours" value={form.opening_hours || ""} onChange={upd("opening_hours")} className={INPUT} />
                    <input placeholder="Tags (comma separated)" value={arrToStr(form.tags)} onChange={upd("tags")} className={INPUT} />
                    <input placeholder="Services (comma separated)" value={arrToStr(form.services)} onChange={upd("services")} className={INPUT} />
                    <input placeholder="Dishes (comma separated)" value={arrToStr(form.dishes)} onChange={upd("dishes")} className={INPUT} />

                    <ImageUpload label="Cover photo" value={form.cover_photo || ""} onChange={(v) => setForm({ ...form, cover_photo: v })} testid="biz-edit-cover-upload" />
                    <ImageUpload label="Logo" value={form.logo || ""} onChange={(v) => setForm({ ...form, logo: v })} testid="biz-edit-logo-upload" />
                    <ImageUpload label="Gallery" value={form.gallery || []} onChange={(v) => setForm({ ...form, gallery: v })} multi testid="biz-edit-gallery-upload" />
                </div>
                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button data-testid="biz-edit-save" onClick={save} disabled={saving} className="bg-[#1E3F20] hover:bg-[#152e17]">{saving ? "Saving…" : "Save changes"}</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
