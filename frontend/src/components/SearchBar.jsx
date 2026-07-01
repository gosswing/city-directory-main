import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin } from "lucide-react";

const HOT = ["biryani", "mandi", "flat for rent", "mobile repair", "Jebel Hafeet", "salon", "typing center"];

export const SearchBar = ({ size = "lg" }) => {
    const [q, setQ] = useState("");
    const navigate = useNavigate();

    const go = (term) => {
        const t = (term || q).trim();
        if (t) navigate(`/search?q=${encodeURIComponent(t)}`);
    };

    return (
        <div className="w-full">
            <form
                onSubmit={(e) => { e.preventDefault(); go(); }}
                className={`glass rounded-2xl flex items-center gap-2 p-2 shadow-2xl ${size === "lg" ? "md:p-3" : ""}`}
            >
                <div className="pl-3 pr-1 text-[#1E3F20] hidden sm:block">
                    <MapPin className="w-5 h-5" />
                </div>
                <input
                    data-testid="hero-search-input"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search places, services, dishes, products, shops…"
                    className="flex-1 bg-transparent outline-none px-2 py-3 text-[#1A1A1A] placeholder-[#5C5C5C] text-base md:text-lg"
                />
                <button
                    data-testid="hero-search-submit"
                    type="submit"
                    className="bg-[#1E3F20] hover:bg-[#152e17] text-white rounded-xl px-5 md:px-7 py-3 md:py-4 text-sm md:text-base font-medium flex items-center gap-2 transition-colors"
                >
                    <Search className="w-4 h-4" />
                    <span className="hidden sm:inline">Search</span>
                </button>
            </form>
            <div className="flex items-center gap-2 flex-wrap mt-4">
                <span className="text-xs uppercase tracking-[0.18em] text-white/80 mr-1">Trending:</span>
                {HOT.map((h) => (
                    <button
                        key={h}
                        data-testid={`trending-${h.replace(/\s+/g, "-")}`}
                        onClick={() => go(h)}
                        className="text-xs px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
                    >
                        {h}
                    </button>
                ))}
            </div>
        </div>
    );
};
