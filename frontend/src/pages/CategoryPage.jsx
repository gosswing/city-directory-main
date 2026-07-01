import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { ListingCard } from "@/components/ListingCard";
import { ChevronLeft, MapPin } from "lucide-react";

export default function CategoryPage() {
    const { slug } = useParams();
    const [category, setCategory] = useState(null);
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        Promise.all([
            api.get("/categories"),
            api.get(`/listings/by-category/${slug}`, { params: { limit: 48 } }),
        ]).then(([c, l]) => {
            setCategory(c.data.find((x) => x.slug === slug) || { slug, name: slug });
            setListings(l.data);
        }).finally(() => setLoading(false));
    }, [slug]);

    const featured = listings.filter((l) => l.plan === "featured");
    const others = listings.filter((l) => l.plan !== "featured");

    return (
        <div data-testid="category-page">
            {/* Header */}
            <section className="relative h-72 md:h-96 overflow-hidden">
                {category?.image && (
                    <img src={category.image} alt={category.name} className="absolute inset-0 w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-[#0F2510]/40 via-[#0F2510]/55 to-[#0F2510]/85" />
                <div className="absolute inset-0 flex items-end">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pb-10">
                        <Link to="/" className="inline-flex items-center gap-1 text-white/80 hover:text-white text-sm mb-4">
                            <ChevronLeft className="w-4 h-4" /> Back to home
                        </Link>
                        <span className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">Category</span>
                        <h1 className="font-heading text-4xl md:text-6xl font-bold text-white mt-2">{category?.name}</h1>
                        {category?.description && (
                            <p className="mt-3 text-white/85 max-w-2xl">{category.description}</p>
                        )}
                    </div>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="bg-white rounded-2xl border border-[#E8E4DB] h-80 animate-pulse" />
                        ))}
                    </div>
                ) : listings.length === 0 ? (
                    <div className="text-center py-20">
                        <MapPin className="w-12 h-12 text-[#C5A880] mx-auto" />
                        <h3 className="font-heading text-2xl font-semibold text-[#1A1A1A] mt-4">No listings yet</h3>
                        <p className="text-[#5C5C5C] mt-2">Be the first to add a business in this category.</p>
                        <Link to="/submit" className="inline-block mt-6">
                            <button className="bg-[#1E3F20] hover:bg-[#152e17] text-white rounded-full px-6 py-3">List your business</button>
                        </Link>
                    </div>
                ) : (
                    <>
                        {featured.length > 0 && (
                            <section className="mb-12">
                                <h2 className="font-heading text-2xl font-bold text-[#1A1A1A] mb-6">Featured</h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {featured.map((l) => <ListingCard key={l.id} listing={l} />)}
                                </div>
                            </section>
                        )}
                        {others.length > 0 && (
                            <section>
                                <h2 className="font-heading text-2xl font-bold text-[#1A1A1A] mb-6">All listings</h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {others.map((l) => <ListingCard key={l.id} listing={l} />)}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
