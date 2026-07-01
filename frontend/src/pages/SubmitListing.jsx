import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, formatError } from "@/lib/api";
import { useBusinessAuth } from "@/context/BusinessAuthContext";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Sparkles, Crown, Store } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImageUpload } from "@/components/ImageUpload";
import { toast } from "sonner";

const PLANS = [
    { v: "free", l: "Free", icon: null, desc: "Basic listing — visible to all", color: "bg-white" },
    { v: "premium", l: "Premium", icon: Crown, desc: "Above free listings + WhatsApp button + more photos", color: "bg-[#1E3F20]/5" },
    { v: "featured", l: "Featured", icon: Sparkles, desc: "Top placement + homepage spot + banner", color: "bg-[#D4AF37]/10" },
];

const FIELD = "w-full px-4 py-3 rounded-xl border border-[#E8E4DB] bg-white outline-none focus:border-[#1E3F20] text-sm";
const LABEL = "block text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold mb-2";

export default function SubmitListing() {
    const { owner, getToken } = useBusinessAuth();
    const [categories, setCategories] = useState([]);
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        name: "", category: "", subcategory: "", phone: "", whatsapp: "", email: "",
        address: "", area: "", maps_url: "", description: "", tags: "",
        services: "", products: "", dishes: "", opening_hours: "",
        cover_photo: "", logo: "", gallery: [], plan: "free", type: "business",
    });

    useEffect(() => {
        api.get("/categories").then((r) => setCategories(r.data));
    }, []);

    const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });
    const splitList = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

    const submit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const cfg = owner ? { headers: { Authorization: `Bearer ${getToken()}` } } : {};
            await api.post("/listings/submit", {
                ...form,
                tags: splitList(form.tags),
                services: splitList(form.services),
                products: splitList(form.products),
                dishes: splitList(form.dishes),
                gallery: Array.isArray(form.gallery) ? form.gallery : splitList(form.gallery),
            }, cfg);
            setSubmitted(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            toast.error(formatError(err));
        } finally {
            setSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-32 text-center">
                <div className="w-20 h-20 rounded-full bg-[#1E3F20] mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-[#D4AF37]" />
                </div>
                <h1 data-testid="submit-success" className="font-heading text-3xl md:text-4xl font-bold text-[#1A1A1A] mt-6">Submission received</h1>
                <p className="text-[#5C5C5C] mt-3">Your listing has been submitted for review. Our team will contact you soon.</p>
                <Button onClick={() => { setSubmitted(false); setForm({ ...form, name: "", description: "", tags: "" }); }} className="mt-8 rounded-full bg-[#1E3F20] hover:bg-[#152e17]">
                    Submit another listing
                </Button>
            </div>
        );
    }

    return (
        <div data-testid="submit-page" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <div className="text-center mb-12">
                <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">For business owners</span>
                <h1 className="font-heading text-4xl md:text-5xl font-bold text-[#1A1A1A] mt-3">List your business</h1>
                <p className="text-[#5C5C5C] mt-4 max-w-xl mx-auto">Reach thousands of Al Ain residents and visitors. Submit your details and we'll review your listing.</p>
                {!owner && (
                    <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E3F20]/5 border border-[#1E3F20]/15 text-sm text-[#1A1A1A]">
                        <Store className="w-4 h-4 text-[#1E3F20]" />
                        Want to manage and upgrade your listing later?
                        <Link to="/business/register" className="font-semibold text-[#1E3F20] hover:underline" data-testid="submit-create-account-link">Create a business account →</Link>
                    </div>
                )}
                {owner && (
                    <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-sm text-[#1A1A1A]">
                        <Store className="w-4 h-4 text-[#D4AF37]" />
                        Signed in as <strong>{owner.name}</strong> — this listing will be saved to your account
                    </div>
                )}
            </div>

            <form onSubmit={submit} className="space-y-10">
                {/* Plan selection */}
                <div>
                    <h2 className="font-heading text-xl font-bold text-[#1A1A1A] mb-4">Choose your plan</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {PLANS.map((p) => {
                            const active = form.plan === p.v;
                            const Icon = p.icon;
                            return (
                                <button
                                    type="button"
                                    key={p.v}
                                    data-testid={`plan-${p.v}`}
                                    onClick={() => setForm({ ...form, plan: p.v })}
                                    className={`text-left rounded-2xl border-2 p-5 transition-all ${active ? "border-[#1E3F20] " + p.color : "border-[#E8E4DB] bg-white hover:border-[#C5A880]"}`}
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        {Icon && <Icon className="w-4 h-4 text-[#D4AF37]" />}
                                        <span className="font-heading font-semibold text-[#1A1A1A]">{p.l}</span>
                                    </div>
                                    <p className="text-xs text-[#5C5C5C]">{p.desc}</p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Business Info */}
                <Section title="Business info">
                    <Row>
                        <Field label="Business name *">
                            <input data-testid="form-name" required value={form.name} onChange={upd("name")} className={FIELD} />
                        </Field>
                        <Field label="Type">
                            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                                <SelectTrigger data-testid="form-type" className={FIELD}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="business">Business</SelectItem>
                                    <SelectItem value="restaurant">Restaurant</SelectItem>
                                    <SelectItem value="place">Place</SelectItem>
                                    <SelectItem value="real_estate">Real Estate</SelectItem>
                                </SelectContent>
                            </Select>
                        </Field>
                    </Row>
                    <Row>
                        <Field label="Category *">
                            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                                <SelectTrigger data-testid="form-category" className={FIELD}><SelectValue placeholder="Select a category" /></SelectTrigger>
                                <SelectContent>
                                    {categories.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field label="Subcategory">
                            <input data-testid="form-subcategory" value={form.subcategory} onChange={upd("subcategory")} className={FIELD} placeholder="e.g. Indian, Salon, Garage…" />
                        </Field>
                    </Row>
                    <Field label="Short description *">
                        <textarea data-testid="form-description" required rows={4} value={form.description} onChange={upd("description")} className={FIELD} placeholder="Tell visitors what makes your business special…" />
                    </Field>
                </Section>

                {/* Contact */}
                <Section title="Contact details">
                    <Row>
                        <Field label="Mobile number *">
                            <input data-testid="form-phone" required value={form.phone} onChange={upd("phone")} className={FIELD} placeholder="+9715XXXXXXXX" />
                        </Field>
                        <Field label="WhatsApp number">
                            <input data-testid="form-whatsapp" value={form.whatsapp} onChange={upd("whatsapp")} className={FIELD} placeholder="+9715XXXXXXXX" />
                        </Field>
                    </Row>
                    <Row>
                        <Field label="Email">
                            <input data-testid="form-email" type="email" value={form.email} onChange={upd("email")} className={FIELD} />
                        </Field>
                        <Field label="Area / Neighbourhood">
                            <input data-testid="form-area" value={form.area} onChange={upd("area")} className={FIELD} placeholder="e.g. Al Jimi, Town Centre" />
                        </Field>
                    </Row>
                    <Field label="Address">
                        <input data-testid="form-address" value={form.address} onChange={upd("address")} className={FIELD} />
                    </Field>
                    <Row>
                        <Field label="Google Maps link">
                            <input data-testid="form-maps" value={form.maps_url} onChange={upd("maps_url")} className={FIELD} placeholder="https://maps.google.com/…" />
                        </Field>
                        <Field label="Opening hours">
                            <input data-testid="form-hours" value={form.opening_hours} onChange={upd("opening_hours")} className={FIELD} placeholder="9:00 AM - 11:00 PM" />
                        </Field>
                    </Row>
                </Section>

                {/* Offerings */}
                <Section title="What do you offer? (comma separated)">
                    <Field label="Search tags / keywords *">
                        <input data-testid="form-tags" required value={form.tags} onChange={upd("tags")} className={FIELD} placeholder="biryani, mandi, family restaurant" />
                    </Field>
                    <Field label="Services">
                        <input data-testid="form-services" value={form.services} onChange={upd("services")} className={FIELD} placeholder="Engine repair, AC service" />
                    </Field>
                    <Field label="Products">
                        <input data-testid="form-products" value={form.products} onChange={upd("products")} className={FIELD} placeholder="iPhone 15, AirPods" />
                    </Field>
                    <Field label="Dishes (for restaurants)">
                        <input data-testid="form-dishes" value={form.dishes} onChange={upd("dishes")} className={FIELD} placeholder="Mutton Biryani, Shawarma" />
                    </Field>
                </Section>

                {/* Photos */}
                <Section title="Photos">
                    <ImageUpload label="Cover photo" value={form.cover_photo} onChange={(v) => setForm({ ...form, cover_photo: v })} testid="upload-cover" />
                    <Field label="…or paste a cover photo URL">
                        <input data-testid="form-cover" value={form.cover_photo} onChange={upd("cover_photo")} className={FIELD} placeholder="https://…" />
                    </Field>
                    <ImageUpload label="Logo" value={form.logo} onChange={(v) => setForm({ ...form, logo: v })} testid="upload-logo" />
                    <Field label="…or paste a logo URL">
                        <input data-testid="form-logo" value={form.logo} onChange={upd("logo")} className={FIELD} placeholder="https://…" />
                    </Field>
                    <ImageUpload label="Gallery photos" value={form.gallery} onChange={(v) => setForm({ ...form, gallery: v })} multi testid="upload-gallery" />
                </Section>

                <Button data-testid="form-submit" type="submit" disabled={submitting} className="w-full md:w-auto rounded-full bg-[#1E3F20] hover:bg-[#152e17] px-10 py-6 text-base">
                    {submitting ? "Submitting…" : "Submit for review"}
                </Button>
            </form>
        </div>
    );
}

const Section = ({ title, children }) => (
    <div className="bg-white border border-[#E8E4DB] rounded-3xl p-6 md:p-8">
        <h2 className="font-heading text-xl font-bold text-[#1A1A1A] mb-6">{title}</h2>
        <div className="space-y-5">{children}</div>
    </div>
);
const Row = ({ children }) => <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{children}</div>;
const Field = ({ label, children }) => (
    <div><label className={LABEL}>{label}</label>{children}</div>
);
