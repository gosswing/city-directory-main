import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, formatError } from "@/lib/api";
import { ListingCard } from "@/components/ListingCard";
import {
    Phone, MessageCircle, Navigation, Mail, Globe, Clock, MapPin, Star,
    Crown, Sparkles, Tag, Utensils, Package, Wrench, BedDouble, Home as HomeIcon, ChevronLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const planChip = (plan) => {
    if (plan === "featured") return { label: "Featured", icon: Sparkles, cls: "bg-[#D4AF37] text-white" };
    if (plan === "premium") return { label: "Premium", icon: Crown, cls: "bg-[#1E3F20] text-white" };
    return null;
};

export default function ListingDetails() {
    const { id } = useParams();
    const [listing, setListing] = useState(null);
    const [nearby, setNearby] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [lightbox, setLightbox] = useState(null);
    const [reviewForm, setReviewForm] = useState({ author: "", rating: 5, comment: "" });
    const [isFav, setIsFav] = useState(false);

    useEffect(() => {
        Promise.all([
            api.get(`/listings/${id}`),
            api.get(`/listings/${id}/nearby`, { params: { limit: 4 } }),
            api.get("/reviews", { params: { listing_id: id } }),
        ]).then(([l, n, r]) => {
            setListing(l.data);
            setNearby(n.data);
            setReviews(r.data);
        });
        const favs = JSON.parse(localStorage.getItem("alain_favs") || "[]");
        setIsFav(favs.includes(id));
    }, [id]);

    const toggleFav = () => {
        const favs = JSON.parse(localStorage.getItem("alain_favs") || "[]");
        const next = isFav ? favs.filter((x) => x !== id) : [...favs, id];
        localStorage.setItem("alain_favs", JSON.stringify(next));
        setIsFav(!isFav);
        toast.success(isFav ? "Removed from favourites" : "Saved to favourites");
    };

    const submitReview = async (e) => {
        e.preventDefault();
        try {
            await api.post("/reviews", { listing_id: id, ...reviewForm, rating: Number(reviewForm.rating) });
            const r = await api.get("/reviews", { params: { listing_id: id } });
            setReviews(r.data);
            const l = await api.get(`/listings/${id}`);
            setListing(l.data);
            setReviewForm({ author: "", rating: 5, comment: "" });
            toast.success("Thanks for your review!");
        } catch (err) { toast.error(formatError(err)); }
    };

    if (!listing) return <div className="max-w-7xl mx-auto px-6 py-24 text-center text-[#5C5C5C]">Loading…</div>;

    const badge = planChip(listing.plan);
    const phone = listing.phone?.replace(/\D/g, "");
    const wa = listing.whatsapp?.replace(/\D/g, "");
    const mapsUrl = listing.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((listing.address || listing.name) + " Al Ain")}`;
    const gallery = [listing.cover_photo, ...(listing.gallery || [])].filter(Boolean);

    return (
        <div data-testid="listing-details-page" className="bg-[#FCFBF8]">
            {/* Cover */}
            <section className="relative h-72 md:h-[440px] overflow-hidden">
                {listing.cover_photo && (
                    <img src={listing.cover_photo} alt={listing.name} className="absolute inset-0 w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/20 to-black/70" />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end pb-10">
                    <Link to={`/category/${listing.category}`} className="inline-flex items-center gap-1 text-white/80 hover:text-white text-sm mb-3">
                        <ChevronLeft className="w-4 h-4" /> Back to {listing.category}
                    </Link>
                    <div className="flex items-center gap-2 mb-3">
                        {badge && (
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] ${badge.cls}`}>
                                <badge.icon className="w-3 h-3" /> {badge.label}
                            </span>
                        )}
                        <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs capitalize">
                            {listing.subcategory || listing.category?.replace("-", " ")}
                        </span>
                    </div>
                    <h1 className="font-heading text-4xl md:text-6xl font-bold text-white">{listing.name}</h1>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-white/90">
                        {listing.rating > 0 && (
                            <div className="flex items-center gap-1.5"><Star className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" /> {listing.rating} <span className="text-white/60 text-sm">({listing.review_count})</span></div>
                        )}
                        {listing.area && <div className="flex items-center gap-1.5 text-sm"><MapPin className="w-4 h-4" /> {listing.area}</div>}
                        {listing.price_range && <div className="text-sm">{listing.price_range}</div>}
                    </div>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10">
                <div>
                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 mb-8">
                        {phone && (
                            <a href={`tel:${phone}`} data-testid="details-call-btn">
                                <Button className="rounded-full bg-[#1E3F20] text-white hover:bg-[#152e17]"><Phone className="w-4 h-4 mr-2" />Call</Button>
                            </a>
                        )}
                        {wa && (
                            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" data-testid="details-whatsapp-btn">
                                <Button variant="outline" className="rounded-full border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white"><MessageCircle className="w-4 h-4 mr-2" />WhatsApp</Button>
                            </a>
                        )}
                        <a href={mapsUrl} target="_blank" rel="noreferrer" data-testid="details-directions-btn">
                            <Button variant="outline" className="rounded-full border-[#E8E4DB]"><Navigation className="w-4 h-4 mr-2" />Directions</Button>
                        </a>
                        {listing.website && (
                            <a href={listing.website} target="_blank" rel="noreferrer">
                                <Button variant="outline" className="rounded-full border-[#E8E4DB]"><Globe className="w-4 h-4 mr-2" />Website</Button>
                            </a>
                        )}
                        <Button onClick={toggleFav} data-testid="fav-btn" variant="outline" className={`rounded-full border-[#E8E4DB] ${isFav ? "bg-[#D4AF37] text-white border-[#D4AF37]" : ""}`}>
                            {isFav ? "★ Saved" : "☆ Save"}
                        </Button>
                    </div>

                    <Tabs defaultValue="about" className="w-full">
                        <TabsList className="bg-[#F3F0EA] rounded-full p-1 mb-6">
                            <TabsTrigger value="about" data-testid="tab-about" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm">About</TabsTrigger>
                            {gallery.length > 1 && <TabsTrigger value="gallery" data-testid="tab-gallery" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm">Gallery</TabsTrigger>}
                            <TabsTrigger value="reviews" data-testid="tab-reviews" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm">Reviews ({reviews.length})</TabsTrigger>
                        </TabsList>

                        <TabsContent value="about">
                            <div className="space-y-8">
                                <p className="text-[#1A1A1A] leading-relaxed whitespace-pre-line">{listing.description}</p>

                                {listing.tags?.length > 0 && (
                                    <div>
                                        <h3 className="font-heading font-semibold text-[#1A1A1A] mb-3 flex items-center gap-2"><Tag className="w-4 h-4 text-[#1E3F20]" />Tags</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {listing.tags.map((t) => (
                                                <Link key={t} to={`/search?q=${encodeURIComponent(t)}`} className="px-3 py-1.5 text-sm rounded-full bg-[#F3F0EA] text-[#1E3F20] hover:bg-[#1E3F20] hover:text-white transition-colors">
                                                    {t}
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {listing.dishes?.length > 0 && (
                                    <div>
                                        <h3 className="font-heading font-semibold text-[#1A1A1A] mb-3 flex items-center gap-2"><Utensils className="w-4 h-4 text-[#1E3F20]" />Popular dishes</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                            {listing.dishes.map((d) => (
                                                <div key={d} className="bg-white border border-[#E8E4DB] rounded-xl px-4 py-3 text-sm font-medium text-[#1A1A1A]">{d}</div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {listing.services?.length > 0 && (
                                    <div>
                                        <h3 className="font-heading font-semibold text-[#1A1A1A] mb-3 flex items-center gap-2"><Wrench className="w-4 h-4 text-[#1E3F20]" />Services</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                            {listing.services.map((d) => (
                                                <div key={d} className="bg-white border border-[#E8E4DB] rounded-xl px-4 py-3 text-sm font-medium text-[#1A1A1A]">{d}</div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {listing.products?.length > 0 && (
                                    <div>
                                        <h3 className="font-heading font-semibold text-[#1A1A1A] mb-3 flex items-center gap-2"><Package className="w-4 h-4 text-[#1E3F20]" />Products</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                            {listing.products.map((d) => (
                                                <div key={d} className="bg-white border border-[#E8E4DB] rounded-xl px-4 py-3 text-sm font-medium text-[#1A1A1A]">{d}</div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {(listing.bedrooms != null || listing.property_type) && (
                                    <div>
                                        <h3 className="font-heading font-semibold text-[#1A1A1A] mb-3 flex items-center gap-2"><HomeIcon className="w-4 h-4 text-[#1E3F20]" />Property details</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            {listing.property_type && <Stat label="Type" value={listing.property_type} />}
                                            {listing.bedrooms != null && <Stat label="Bedrooms" value={listing.bedrooms === 0 ? "Studio" : listing.bedrooms} />}
                                            {listing.bathrooms != null && <Stat label="Bathrooms" value={listing.bathrooms} />}
                                            {listing.price_range && <Stat label="Price" value={listing.price_range} />}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </TabsContent>

                        <TabsContent value="gallery">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {gallery.map((g, i) => (
                                    <button
                                        key={i}
                                        data-testid={`gallery-img-${i}`}
                                        onClick={() => setLightbox(g)}
                                        className="aspect-square rounded-2xl overflow-hidden bg-[#F3F0EA] group"
                                    >
                                        <img src={g} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                    </button>
                                ))}
                            </div>
                        </TabsContent>

                        <TabsContent value="reviews">
                            <div className="space-y-5">
                                <form onSubmit={submitReview} className="bg-white border border-[#E8E4DB] rounded-2xl p-6">
                                    <h3 className="font-heading font-semibold text-[#1A1A1A] mb-4">Leave a review</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                                        <input
                                            data-testid="review-name"
                                            required
                                            placeholder="Your name"
                                            value={reviewForm.author}
                                            onChange={(e) => setReviewForm({ ...reviewForm, author: e.target.value })}
                                            className="px-4 py-3 rounded-xl border border-[#E8E4DB] outline-none focus:border-[#1E3F20]"
                                        />
                                        <select
                                            data-testid="review-rating"
                                            value={reviewForm.rating}
                                            onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                                            className="px-4 py-3 rounded-xl border border-[#E8E4DB] outline-none focus:border-[#1E3F20]"
                                        >
                                            {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} stars</option>)}
                                        </select>
                                    </div>
                                    <textarea
                                        data-testid="review-comment"
                                        required
                                        placeholder="Share your experience…"
                                        value={reviewForm.comment}
                                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                                        rows={3}
                                        className="w-full px-4 py-3 rounded-xl border border-[#E8E4DB] outline-none focus:border-[#1E3F20]"
                                    />
                                    <Button data-testid="submit-review-btn" type="submit" className="mt-3 rounded-full bg-[#1E3F20] hover:bg-[#152e17]">Post review</Button>
                                </form>
                                {reviews.length === 0 ? (
                                    <div className="text-center py-10 text-[#5C5C5C]">No reviews yet. Be the first!</div>
                                ) : reviews.map((r) => (
                                    <div key={r.id} className="bg-white border border-[#E8E4DB] rounded-2xl p-5">
                                        <div className="flex items-center justify-between">
                                            <div className="font-semibold text-[#1A1A1A]">{r.author}</div>
                                            <div className="flex items-center gap-1 text-[#D4AF37] text-sm font-semibold">
                                                <Star className="w-4 h-4 fill-[#D4AF37]" /> {r.rating}
                                            </div>
                                        </div>
                                        <p className="mt-2 text-sm text-[#5C5C5C]">{r.comment}</p>
                                    </div>
                                ))}
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>

                {/* Sidebar */}
                <aside className="space-y-4">
                    <div className="bg-white border border-[#E8E4DB] rounded-2xl p-6 sticky top-24 space-y-4">
                        <h3 className="font-heading font-semibold text-[#1A1A1A]">Contact & details</h3>
                        {listing.address && (
                            <Detail icon={MapPin} label="Address" value={listing.address} />
                        )}
                        {listing.phone && <Detail icon={Phone} label="Phone" value={listing.phone} href={`tel:${listing.phone}`} />}
                        {listing.email && <Detail icon={Mail} label="Email" value={listing.email} href={`mailto:${listing.email}`} />}
                        {listing.opening_hours && <Detail icon={Clock} label="Hours" value={listing.opening_hours} />}
                        {listing.entry_fee && <Detail icon={Tag} label="Entry fee" value={listing.entry_fee} />}
                        {listing.best_time && <Detail icon={Clock} label="Best time" value={listing.best_time} />}
                        {listing.cuisine && <Detail icon={Utensils} label="Cuisine" value={listing.cuisine} />}
                    </div>
                </aside>
            </div>

            {nearby.length > 0 && (
                <section className="bg-[#F3F0EA]/40 py-16">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <h2 className="font-heading text-2xl md:text-3xl font-bold text-[#1A1A1A] mb-6">Nearby in {listing.area || "Al Ain"}</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {nearby.map((l) => <ListingCard key={l.id} listing={l} />)}
                        </div>
                    </div>
                </section>
            )}

            {lightbox && (
                <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-pointer" onClick={() => setLightbox(null)}>
                    <img src={lightbox} alt="" className="max-h-[90vh] max-w-full rounded-2xl" />
                </div>
            )}
        </div>
    );
}

const Stat = ({ label, value }) => (
    <div className="bg-white border border-[#E8E4DB] rounded-xl p-4">
        <div className="text-[10px] uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">{label}</div>
        <div className="mt-1 font-heading font-semibold text-[#1A1A1A]">{value}</div>
    </div>
);

const Detail = ({ icon: Icon, label, value, href }) => (
    <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#F3F0EA] flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-[#1E3F20]" />
        </div>
        <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">{label}</div>
            {href ? (
                <a href={href} className="text-sm text-[#1A1A1A] hover:text-[#1E3F20] break-words">{value}</a>
            ) : (
                <div className="text-sm text-[#1A1A1A] break-words">{value}</div>
            )}
        </div>
    </div>
);
