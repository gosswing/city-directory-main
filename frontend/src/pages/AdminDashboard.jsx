import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, formatError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
    Tabs, TabsList, TabsTrigger, TabsContent
} from "@/components/ui/tabs";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import {
    Building2, Clock, CheckCircle, Crown, Sparkles, MessageSquare, LogOut,
    Pencil, Trash2, Plus
} from "lucide-react";
import { toast } from "sonner";

const FIELD = "w-full px-3 py-2 rounded-lg border border-[#E8E4DB] outline-none focus:border-[#1E3F20] text-sm";

export default function AdminDashboard() {
    const { admin, loading, logout } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [listings, setListings] = useState([]);
    const [messages, setMessages] = useState([]);
    const [categories, setCategories] = useState([]);
    const [filter, setFilter] = useState("all");
    const [editing, setEditing] = useState(null);
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        if (!loading && !admin) navigate("/admin/login");
    }, [admin, loading, navigate]);

    const refresh = async () => {
        const [s, l, m, c] = await Promise.all([
            api.get("/admin/stats"),
            api.get("/admin/listings"),
            api.get("/contact"),
            api.get("/categories"),
        ]);
        setStats(s.data);
        setListings(l.data);
        setMessages(m.data);
        setCategories(c.data);
    };

    useEffect(() => { if (admin) refresh(); }, [admin]);

    if (loading || !admin) return <div className="p-20 text-center text-[#5C5C5C]">Loading…</div>;

    const filtered = filter === "all" ? listings : listings.filter((l) => l.status === filter);

    const updateListing = async (id, patch) => {
        try {
            await api.patch(`/listings/${id}`, patch);
            toast.success("Listing updated");
            refresh();
        } catch (e) { toast.error(formatError(e)); }
    };

    const deleteListing = async (id) => {
        if (!window.confirm("Delete this listing?")) return;
        try {
            await api.delete(`/listings/${id}`);
            toast.success("Listing deleted");
            refresh();
        } catch (e) { toast.error(formatError(e)); }
    };

    return (
        <div data-testid="admin-dashboard" className="bg-[#FCFBF8] min-h-screen">
            {/* Header */}
            <div className="bg-[#1E3F20] text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
                    <div>
                        <span className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">Admin</span>
                        <h1 className="font-heading text-2xl md:text-3xl font-bold mt-1">Dashboard</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link to="/"><Button variant="outline" className="rounded-full bg-transparent border-white/30 text-white hover:bg-white/10">View site</Button></Link>
                        <Button data-testid="admin-logout" onClick={async () => { await logout(); navigate("/admin/login"); }} variant="outline" className="rounded-full bg-transparent border-white/30 text-white hover:bg-white/10">
                            <LogOut className="w-4 h-4 mr-1.5" />Logout
                        </Button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Stats */}
                {stats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8" data-testid="admin-stats">
                        <StatCard icon={Building2} label="Total listings" value={stats.total_listings} />
                        <StatCard icon={Clock} label="Pending approval" value={stats.pending} highlight={stats.pending > 0} />
                        <StatCard icon={Crown} label="Premium" value={stats.premium} />
                        <StatCard icon={Sparkles} label="Featured" value={stats.featured} />
                    </div>
                )}

                <Tabs defaultValue="listings" className="w-full">
                    <TabsList className="bg-white border border-[#E8E4DB] rounded-full p-1 mb-6">
                        <TabsTrigger value="listings" data-testid="tab-listings" className="rounded-full">Listings ({listings.length})</TabsTrigger>
                        <TabsTrigger value="messages" data-testid="tab-messages" className="rounded-full">Messages ({messages.length})</TabsTrigger>
                        <TabsTrigger value="categories" data-testid="tab-categories" className="rounded-full">Categories ({categories.length})</TabsTrigger>
                    </TabsList>

                    <TabsContent value="listings">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div className="flex gap-2 flex-wrap">
                                {["all", "pending", "approved", "rejected"].map((s) => (
                                    <button
                                        key={s}
                                        data-testid={`filter-${s}`}
                                        onClick={() => setFilter(s)}
                                        className={`px-4 py-2 rounded-full text-sm capitalize ${filter === s ? "bg-[#1E3F20] text-white" : "bg-white border border-[#E8E4DB] text-[#1A1A1A]"}`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                            <Button data-testid="admin-new-listing" onClick={() => setCreating(true)} className="rounded-full bg-[#1E3F20] hover:bg-[#152e17]">
                                <Plus className="w-4 h-4 mr-1.5" />New listing
                            </Button>
                        </div>

                        <div className="bg-white border border-[#E8E4DB] rounded-2xl overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-[#F3F0EA] text-[#5C5C5C] text-left text-xs uppercase tracking-[0.1em]">
                                        <tr>
                                            <th className="px-4 py-3">Name</th>
                                            <th className="px-4 py-3">Category</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Plan</th>
                                            <th className="px-4 py-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filtered.length === 0 && (
                                            <tr><td colSpan={5} className="px-4 py-12 text-center text-[#5C5C5C]">No listings</td></tr>
                                        )}
                                        {filtered.map((l) => (
                                            <tr key={l.id} className="border-t border-[#E8E4DB]" data-testid={`admin-row-${l.id}`}>
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-[#1A1A1A]">{l.name}</div>
                                                    <div className="text-xs text-[#5C5C5C]">{l.area}</div>
                                                </td>
                                                <td className="px-4 py-3 capitalize">{l.category}</td>
                                                <td className="px-4 py-3">
                                                    <StatusPill status={l.status} />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Select value={l.plan} onValueChange={(v) => updateListing(l.id, { plan: v })}>
                                                        <SelectTrigger data-testid={`plan-select-${l.id}`} className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="free">Free</SelectItem>
                                                            <SelectItem value="premium">Premium</SelectItem>
                                                            <SelectItem value="featured">Featured</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex justify-end gap-1.5">
                                                        {l.status === "pending" && (
                                                            <>
                                                                <Button data-testid={`approve-${l.id}`} size="sm" className="rounded-full bg-[#2D6A4F] hover:bg-[#1E3F20]" onClick={() => updateListing(l.id, { status: "approved" })}>Approve</Button>
                                                                <Button data-testid={`reject-${l.id}`} size="sm" variant="outline" className="rounded-full" onClick={() => updateListing(l.id, { status: "rejected" })}>Reject</Button>
                                                            </>
                                                        )}
                                                        <Button size="sm" variant="ghost" onClick={() => setEditing(l)} data-testid={`edit-${l.id}`}><Pencil className="w-4 h-4" /></Button>
                                                        <Button size="sm" variant="ghost" onClick={() => deleteListing(l.id)} data-testid={`delete-${l.id}`}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="messages">
                        <div className="bg-white border border-[#E8E4DB] rounded-2xl divide-y divide-[#E8E4DB]">
                            {messages.length === 0 && <div className="p-10 text-center text-[#5C5C5C]">No contact messages yet.</div>}
                            {messages.map((m) => (
                                <div key={m.id} className="p-5">
                                    <div className="flex justify-between flex-wrap gap-2">
                                        <div className="font-semibold text-[#1A1A1A]">{m.name} <span className="text-[#5C5C5C] text-sm font-normal">· {m.email}</span></div>
                                        <div className="text-xs text-[#5C5C5C]">{new Date(m.created_at).toLocaleString()}</div>
                                    </div>
                                    {m.subject && <div className="mt-1 text-sm text-[#1E3F20]">{m.subject}</div>}
                                    <p className="mt-2 text-sm text-[#5C5C5C]">{m.message}</p>
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="categories">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {categories.map((c) => (
                                <div key={c.slug} className="bg-white border border-[#E8E4DB] rounded-2xl p-5">
                                    <div className="font-heading font-semibold text-[#1A1A1A]">{c.name}</div>
                                    <div className="text-xs text-[#5C5C5C] capitalize mt-1">slug: {c.slug}</div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {(editing || creating) && (
                <ListingEditor
                    listing={editing}
                    categories={categories}
                    onClose={() => { setEditing(null); setCreating(false); }}
                    onSaved={refresh}
                />
            )}
        </div>
    );
}

const StatCard = ({ icon: Icon, label, value, highlight }) => (
    <div className={`rounded-2xl border p-5 ${highlight ? "bg-[#D4AF37]/10 border-[#D4AF37]/40" : "bg-white border-[#E8E4DB]"}`}>
        <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">{label}</div>
            <Icon className={`w-4 h-4 ${highlight ? "text-[#D4AF37]" : "text-[#1E3F20]"}`} />
        </div>
        <div className="mt-2 font-heading text-3xl font-bold text-[#1A1A1A]">{value}</div>
    </div>
);

const StatusPill = ({ status }) => {
    const cfg = {
        pending: "bg-[#D4AF37]/15 text-[#9C8055] border-[#D4AF37]/40",
        approved: "bg-[#1E3F20]/10 text-[#1E3F20] border-[#1E3F20]/30",
        rejected: "bg-red-50 text-red-700 border-red-200",
    }[status] || "bg-gray-100 text-gray-700";
    return <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${cfg}`}>{status}</span>;
};

const ListingEditor = ({ listing, categories, onClose, onSaved }) => {
    const isNew = !listing;
    const [form, setForm] = useState(listing || {
        type: "business", name: "", category: "", subcategory: "", description: "", short_description: "",
        tags: [], area: "", address: "", phone: "", whatsapp: "", email: "", maps_url: "",
        cover_photo: "", opening_hours: "", price_range: "", plan: "free", status: "approved",
        services: [], products: [], dishes: [],
    });
    const [saving, setSaving] = useState(false);
    const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const save = async () => {
        setSaving(true);
        try {
            const data = { ...form };
            ["tags", "services", "products", "dishes"].forEach((k) => {
                if (typeof data[k] === "string") data[k] = data[k].split(",").map((x) => x.trim()).filter(Boolean);
            });
            if (isNew) await api.post("/listings", data);
            else await api.patch(`/listings/${listing.id}`, data);
            toast.success(isNew ? "Listing created" : "Listing updated");
            onSaved();
            onClose();
        } catch (e) { toast.error(formatError(e)); } finally { setSaving(false); }
    };

    const arrToStr = (a) => Array.isArray(a) ? a.join(", ") : (a || "");

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{isNew ? "New listing" : "Edit listing"}</DialogTitle></DialogHeader>
                <div className="space-y-3">
                    <input data-testid="editor-name" placeholder="Name" value={form.name} onChange={upd("name")} className={FIELD} />
                    <div className="grid grid-cols-2 gap-3">
                        <select value={form.category} onChange={upd("category")} className={FIELD}>
                            <option value="">Select category</option>
                            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        </select>
                        <input placeholder="Subcategory" value={form.subcategory || ""} onChange={upd("subcategory")} className={FIELD} />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <select value={form.type} onChange={upd("type")} className={FIELD}>
                            <option value="business">Business</option>
                            <option value="restaurant">Restaurant</option>
                            <option value="place">Place</option>
                            <option value="real_estate">Real Estate</option>
                        </select>
                        <select value={form.plan} onChange={upd("plan")} className={FIELD}>
                            <option value="free">Free</option>
                            <option value="premium">Premium</option>
                            <option value="featured">Featured</option>
                        </select>
                        <select value={form.status} onChange={upd("status")} className={FIELD}>
                            <option value="approved">Approved</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                    <textarea placeholder="Short description" value={form.short_description || ""} onChange={upd("short_description")} rows={2} className={FIELD} />
                    <textarea placeholder="Full description" value={form.description || ""} onChange={upd("description")} rows={4} className={FIELD} />
                    <div className="grid grid-cols-2 gap-3">
                        <input placeholder="Area" value={form.area || ""} onChange={upd("area")} className={FIELD} />
                        <input placeholder="Address" value={form.address || ""} onChange={upd("address")} className={FIELD} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <input placeholder="Phone" value={form.phone || ""} onChange={upd("phone")} className={FIELD} />
                        <input placeholder="WhatsApp" value={form.whatsapp || ""} onChange={upd("whatsapp")} className={FIELD} />
                    </div>
                    <input placeholder="Cover photo URL" value={form.cover_photo || ""} onChange={upd("cover_photo")} className={FIELD} />
                    <input placeholder="Opening hours" value={form.opening_hours || ""} onChange={upd("opening_hours")} className={FIELD} />
                    <input placeholder="Tags (comma separated)" value={arrToStr(form.tags)} onChange={upd("tags")} className={FIELD} />
                    <input placeholder="Services (comma separated)" value={arrToStr(form.services)} onChange={upd("services")} className={FIELD} />
                    <input placeholder="Dishes (comma separated)" value={arrToStr(form.dishes)} onChange={upd("dishes")} className={FIELD} />
                </div>
                <div className="flex gap-2 justify-end mt-4">
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button data-testid="editor-save" onClick={save} disabled={saving} className="bg-[#1E3F20] hover:bg-[#152e17]">{saving ? "Saving…" : "Save"}</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
