import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { SearchBar } from "@/components/SearchBar";
import { ListingCard } from "@/components/ListingCard";
import { ArrowRight, Sparkles, MapPin } from "lucide-react";

const HERO_IMG = "https://images.unsplash.com/photo-1568241360857-e23e825c4e08?auto=format&fit=crop&w=2200&q=80";

const FOOD_CHIPS = ["Biryani", "Mandi", "Shawarma", "Karak Tea", "Dosa", "Cake", "Burger", "Falafel"];

export default function Home() {
    const [categories, setCategories] = useState([]);
    const [featured, setFeatured] = useState([]);
    const [places, setPlaces] = useState([]);
    const [restaurants, setRestaurants] = useState([]);
    const [realEstate, setRealEstate] = useState([]);
    const [recent, setRecent] = useState([]);

    useEffect(() => {
        Promise.all([
            api.get("/categories"),
            api.get("/listings/featured", { params: { limit: 8 } }),
            api.get("/listings", { params: { category: "places", limit: 6 } }),
            api.get("/listings", { params: { category: "restaurants", limit: 6 } }),
            api.get("/listings", { params: { category: "real-estate", limit: 4 } }),
            api.get("/listings/recent", { params: { limit: 4 } }),
        ]).then(([c, f, p, r, re, rc]) => {
            setCategories(c.data);
            setFeatured(f.data);
            setPlaces(p.data);
            setRestaurants(r.data);
            setRealEstate(re.data);
            setRecent(rc.data);
        });
    }, []);

    return (
        <div data-testid="home-page">
            {/* Hero */}
            <section className="relative min-h-[88vh] flex items-center pt-24 md:pt-28 pb-16 grain overflow-hidden">
                <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${HERO_IMG})` }}
                />
                <div className="absolute inset-0 hero-overlay" />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                    <div className="max-w-3xl">
                        <div className="fade-up inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/90 backdrop-blur-md">
                            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span className="text-xs uppercase tracking-[0.18em]">The Oasis City Guide</span>
                        </div>
                        <h1 className="fade-up delay-100 mt-5 font-heading font-bold text-white text-4xl sm:text-5xl lg:text-7xl leading-[1.05]">
                            Discover Al Ain<br />
                            <span className="text-[#D4AF37]">Like Never Before</span>
                        </h1>
                        <p className="fade-up delay-200 mt-5 text-base sm:text-lg text-white/85 max-w-2xl">
                            Find places, services, shops, restaurants, products, properties, and local businesses in one beautiful visual directory.
                        </p>
                        <div className="fade-up delay-300 mt-8 max-w-3xl">
                            <SearchBar />
                        </div>
                    </div>
                </div>
            </section>

            {/* Categories */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24" data-testid="categories-section">
                <div className="flex items-end justify-between mb-10">
                    <div>
                        <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">Explore</span>
                        <h2 className="font-heading text-3xl md:text-5xl font-bold text-[#1A1A1A] mt-2">Popular categories</h2>
                    </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
                    {categories.map((c, i) => {
                        const featured = i === 0 || i === 5;
                        return (
                            <Link
                                key={c.slug}
                                to={`/category/${c.slug}`}
                                data-testid={`category-${c.slug}`}
                                className={`group relative overflow-hidden rounded-2xl bg-[#F3F0EA] border border-[#E8E4DB] transition-all hover:-translate-y-1 hover:shadow-lg ${featured ? "md:col-span-2 md:row-span-2 aspect-square" : "aspect-[5/4]"}`}
                            >
                                {c.image && (
                                    <img src={c.image} alt={c.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-700" />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2510]/85 via-[#0F2510]/30 to-transparent" />
                                <div className="relative h-full flex flex-col justify-end p-4 md:p-5">
                                    <div className="text-white font-heading font-semibold text-base md:text-lg leading-tight">{c.name}</div>
                                    {featured && c.description && (
                                        <div className="text-white/80 text-xs md:text-sm mt-1.5 line-clamp-2">{c.description}</div>
                                    )}
                                    <div className="mt-2 text-[#D4AF37] text-xs flex items-center gap-1 font-medium">
                                        Browse <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* Featured */}
            {featured.length > 0 && (
                <section className="bg-[#F3F0EA]/60 py-16 md:py-24" data-testid="featured-section">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex items-end justify-between mb-10">
                            <div>
                                <span className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] font-semibold flex items-center gap-2">
                                    <Sparkles className="w-3.5 h-3.5" /> Featured
                                </span>
                                <h2 className="font-heading text-3xl md:text-5xl font-bold text-[#1A1A1A] mt-2">Premium businesses</h2>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {featured.slice(0, 8).map((l) => <ListingCard key={l.id} listing={l} />)}
                        </div>
                    </div>
                </section>
            )}

            {/* Top Places */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24" data-testid="places-section">
                <div className="flex items-end justify-between mb-10">
                    <div>
                        <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">Travel</span>
                        <h2 className="font-heading text-3xl md:text-5xl font-bold text-[#1A1A1A] mt-2">Top places to visit</h2>
                    </div>
                    <Link to="/category/places" className="hidden sm:inline-flex text-sm font-medium text-[#1E3F20] hover:text-[#152e17] items-center gap-1">
                        See all <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {places.slice(0, 6).map((l) => <ListingCard key={l.id} listing={l} />)}
                </div>
            </section>

            {/* Popular Food */}
            <section className="bg-gradient-to-b from-white to-[#F3F0EA]/40 py-16 md:py-24" data-testid="food-section">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-end justify-between mb-8">
                        <div>
                            <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">Foodie's pick</span>
                            <h2 className="font-heading text-3xl md:text-5xl font-bold text-[#1A1A1A] mt-2">Popular food searches</h2>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-10">
                        {FOOD_CHIPS.map((f) => (
                            <Link
                                key={f}
                                to={`/search?q=${encodeURIComponent(f)}`}
                                data-testid={`food-chip-${f.toLowerCase()}`}
                                className="px-4 py-2 rounded-full bg-white border border-[#E8E4DB] hover:border-[#1E3F20] hover:bg-[#1E3F20] hover:text-white text-sm font-medium text-[#1A1A1A] transition-colors"
                            >
                                {f}
                            </Link>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {restaurants.slice(0, 6).map((l) => <ListingCard key={l.id} listing={l} />)}
                    </div>
                </div>
            </section>

            {/* Real Estate */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24" data-testid="realestate-section">
                <div className="flex items-end justify-between mb-10">
                    <div>
                        <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">Property</span>
                        <h2 className="font-heading text-3xl md:text-5xl font-bold text-[#1A1A1A] mt-2">Real estate highlights</h2>
                    </div>
                    <Link to="/category/real-estate" className="hidden sm:inline-flex text-sm font-medium text-[#1E3F20] items-center gap-1">
                        See all <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {realEstate.map((l) => <ListingCard key={l.id} listing={l} />)}
                </div>
            </section>

            {/* Recently Added + List your business CTA */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20" data-testid="recent-section">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        <h2 className="font-heading text-2xl md:text-3xl font-bold text-[#1A1A1A] mb-6">Recently added</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            {recent.slice(0, 4).map((l) => <ListingCard key={l.id} listing={l} />)}
                        </div>
                    </div>
                    <div className="rounded-3xl bg-[#1E3F20] text-white p-8 md:p-10 flex flex-col justify-between min-h-[400px] relative overflow-hidden">
                        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-[#D4AF37]/15 blur-3xl" />
                        <div className="relative">
                            <span className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">For Business Owners</span>
                            <h3 className="font-heading text-3xl md:text-4xl font-bold mt-3 leading-tight">
                                Get your business found across Al Ain
                            </h3>
                            <p className="mt-4 text-white/80 text-sm">
                                Join hundreds of Al Ain businesses already discovered through our directory. Free listing available — premium plans for top visibility.
                            </p>
                        </div>
                        <div className="relative flex flex-col sm:flex-row gap-3 mt-8">
                            <Link to="/submit" data-testid="cta-list-business">
                                <button className="bg-white text-[#1E3F20] hover:bg-white/90 rounded-full px-6 py-3 text-sm font-semibold flex items-center gap-2">
                                    <MapPin className="w-4 h-4" />
                                    List your business
                                </button>
                            </Link>
                            <Link to="/pricing" data-testid="cta-pricing">
                                <button className="bg-transparent text-white border border-white/30 hover:bg-white/10 rounded-full px-6 py-3 text-sm font-medium">
                                    View pricing
                                </button>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
