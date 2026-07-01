import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, Menu, X, MapPin, Plus, Store, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBusinessAuth } from "@/context/BusinessAuthContext";

export const Navbar = ({ transparent = false }) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const navigate = useNavigate();
    const location = useLocation();
    const { owner } = useBusinessAuth();

    const submit = (e) => {
        e.preventDefault();
        if (query.trim()) {
            navigate(`/search?q=${encodeURIComponent(query.trim())}`);
            setOpen(false);
        }
    };

    const links = [
        { to: "/category/places", label: "Places" },
        { to: "/category/restaurants", label: "Restaurants" },
        { to: "/category/real-estate", label: "Real Estate" },
        { to: "/pricing", label: "Pricing" },
    ];

    const isHero = transparent && location.pathname === "/";

    return (
        <header
            data-testid="navbar"
            className={`sticky top-0 z-40 ${
                isHero ? "bg-transparent" : "bg-white/85 backdrop-blur-xl border-b border-[#E8E4DB]"
            }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 md:h-20">
                    <Link to="/" data-testid="logo-link" className="flex items-center gap-2 group">
                        <div className="w-9 h-9 rounded-xl bg-[#1E3F20] flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-[#D4AF37]" strokeWidth={2.5} />
                        </div>
                        <div className="leading-tight">
                            <div className={`font-heading font-bold text-base sm:text-lg ${isHero ? "text-white" : "text-[#1E3F20]"}`}>
                                Al Ain Directory
                            </div>
                            <div className={`text-[10px] tracking-[0.18em] uppercase ${isHero ? "text-white/80" : "text-[#5C5C5C]"}`}>
                                Discover the Oasis City
                            </div>
                        </div>
                    </Link>

                    <nav className="hidden md:flex items-center gap-7">
                        {links.map((l) => (
                            <Link
                                key={l.to}
                                to={l.to}
                                data-testid={`nav-${l.label.toLowerCase().replace(" ", "-")}`}
                                className={`text-sm font-medium transition-colors ${
                                    isHero ? "text-white/90 hover:text-white" : "text-[#1A1A1A] hover:text-[#1E3F20]"
                                }`}
                            >
                                {l.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="hidden md:flex items-center gap-3">
                        <form onSubmit={submit} className="relative">
                            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isHero ? "text-white/70" : "text-[#5C5C5C]"}`} />
                            <input
                                data-testid="navbar-search-input"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search…"
                                className={`pl-9 pr-3 py-2 text-sm rounded-full w-44 outline-none ${
                                    isHero
                                        ? "bg-white/15 text-white placeholder-white/60 border border-white/25 focus:bg-white/25"
                                        : "bg-[#F3F0EA] text-[#1A1A1A] placeholder-[#5C5C5C] focus:bg-white border border-transparent focus:border-[#1E3F20]"
                                }`}
                            />
                        </form>
                        {owner ? (
                            <Link to="/business/dashboard" data-testid="navbar-biz-dashboard">
                                <Button variant="outline" className={`rounded-full px-4 ${isHero ? "bg-white/10 border-white/30 text-white hover:bg-white/20" : "border-[#1E3F20] text-[#1E3F20] hover:bg-[#1E3F20] hover:text-white"}`}>
                                    <Store className="w-4 h-4 mr-1.5" />Dashboard
                                </Button>
                            </Link>
                        ) : (
                            <Link to="/business/login" data-testid="navbar-biz-login">
                                <Button variant="outline" className={`rounded-full px-4 ${isHero ? "bg-transparent border-white/30 text-white hover:bg-white/10" : "border-[#E8E4DB] text-[#1A1A1A] hover:bg-[#F3F0EA]"}`}>
                                    <LogIn className="w-4 h-4 mr-1.5" />Business sign in
                                </Button>
                            </Link>
                        )}
                        <Link to="/submit" data-testid="add-business-cta">
                            <Button
                                className={`rounded-full px-5 ${
                                    isHero
                                        ? "bg-white text-[#1E3F20] hover:bg-white/90"
                                        : "bg-[#1E3F20] text-white hover:bg-[#152e17]"
                                }`}
                            >
                                <Plus className="w-4 h-4 mr-1.5" />
                                Add Business
                            </Button>
                        </Link>
                    </div>

                    <button
                        data-testid="mobile-menu-toggle"
                        className={`md:hidden p-2 rounded-lg ${isHero ? "text-white" : "text-[#1A1A1A]"}`}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>

                {open && (
                    <div className="md:hidden pb-5 pt-2 space-y-3 border-t border-[#E8E4DB] mt-1">
                        <form onSubmit={submit} className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5C5C5C]" />
                            <input
                                data-testid="mobile-search-input"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search places, dishes, shops…"
                                className="pl-9 pr-3 py-3 text-sm rounded-full w-full bg-[#F3F0EA] outline-none border border-transparent focus:bg-white focus:border-[#1E3F20]"
                            />
                        </form>
                        {links.map((l) => (
                            <Link
                                key={l.to}
                                to={l.to}
                                onClick={() => setOpen(false)}
                                data-testid={`mobile-nav-${l.label.toLowerCase().replace(" ", "-")}`}
                                className="block py-2 text-base font-medium text-[#1A1A1A]"
                            >
                                {l.label}
                            </Link>
                        ))}
                        <Link to="/submit" onClick={() => setOpen(false)} data-testid="mobile-add-business-cta">
                            <Button className="w-full rounded-full bg-[#1E3F20] text-white hover:bg-[#152e17]">
                                <Plus className="w-4 h-4 mr-1.5" /> Add Business
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </header>
    );
};
