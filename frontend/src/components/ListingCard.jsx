import React from "react";
import { Link } from "react-router-dom";
import { Star, MapPin, Phone, MessageCircle, Navigation, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const planBadge = (plan) => {
    if (plan === "featured") return { label: "Featured", icon: Sparkles, classes: "bg-[#D4AF37] text-white" };
    if (plan === "premium") return { label: "Premium", icon: Crown, classes: "bg-[#1E3F20] text-white" };
    return null;
};

export const ListingCard = ({ listing }) => {
    const badge = planBadge(listing.plan);
    const phone = listing.phone?.replace(/\D/g, "");
    const wa = listing.whatsapp?.replace(/\D/g, "");
    const mapsUrl = listing.maps_url || (listing.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.address + " Al Ain")}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.name + " Al Ain")}`);

    const ring = listing.plan === "featured" ? "ring-1 ring-[#D4AF37]/40" : "";

    return (
        <article
            data-testid={`listing-card-${listing.id}`}
            className={`group bg-white rounded-2xl border border-[#E8E4DB] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${ring}`}
        >
            <Link to={`/listing/${listing.id}`} className="block relative">
                <div className="aspect-[16/10] bg-[#F3F0EA] overflow-hidden">
                    {listing.cover_photo ? (
                        <img
                            src={listing.cover_photo}
                            alt={listing.name}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#C5A880]">
                            <MapPin className="w-12 h-12" />
                        </div>
                    )}
                </div>
                {badge && (
                    <div className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.15em] ${badge.classes}`}>
                        <badge.icon className="w-3 h-3" />
                        {badge.label}
                    </div>
                )}
                {listing.rating > 0 && (
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#1A1A1A] text-xs font-semibold shadow-sm">
                        <Star className="w-3.5 h-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                        {listing.rating}
                    </div>
                )}
            </Link>

            <div className="p-5">
                <Link to={`/listing/${listing.id}`}>
                    <h3 className="font-heading font-semibold text-base text-[#1A1A1A] line-clamp-1 group-hover:text-[#1E3F20]">
                        {listing.name}
                    </h3>
                </Link>
                <div className="mt-1 text-xs text-[#5C5C5C] flex items-center gap-1.5">
                    <span className="capitalize">{listing.subcategory || listing.category?.replace("-", " ")}</span>
                    {listing.area && (<><span className="text-[#C5A880]">·</span><MapPin className="w-3 h-3" />{listing.area}</>)}
                </div>

                <p className="mt-2.5 text-sm text-[#5C5C5C] line-clamp-2 min-h-[2.5rem]">
                    {listing.short_description || listing.description}
                </p>

                {listing.tags?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {listing.tags.slice(0, 3).map((t) => (
                            <span key={t} className="px-2 py-0.5 text-[11px] rounded-full bg-[#F3F0EA] text-[#1E3F20]">
                                {t}
                            </span>
                        ))}
                    </div>
                )}

                <div className="mt-4 flex items-center gap-2">
                    {phone && (
                        <a href={`tel:${phone}`} data-testid={`call-${listing.id}`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full rounded-full border-[#E8E4DB] hover:bg-[#1E3F20] hover:text-white hover:border-[#1E3F20]">
                                <Phone className="w-3.5 h-3.5 mr-1" />Call
                            </Button>
                        </a>
                    )}
                    {wa && (
                        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" data-testid={`wa-${listing.id}`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full rounded-full border-[#E8E4DB] hover:bg-[#25D366] hover:text-white hover:border-[#25D366]">
                                <MessageCircle className="w-3.5 h-3.5 mr-1" />WhatsApp
                            </Button>
                        </a>
                    )}
                    <a href={mapsUrl} target="_blank" rel="noreferrer" data-testid={`directions-${listing.id}`}>
                        <Button size="sm" className="rounded-full bg-[#1E3F20] text-white hover:bg-[#152e17]">
                            <Navigation className="w-3.5 h-3.5" />
                        </Button>
                    </a>
                </div>
            </div>
        </article>
    );
};
