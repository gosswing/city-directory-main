import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { ListingCard } from "@/components/ListingCard";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";

const AREAS = ["Al Jimi", "Town Centre", "Sanaiya", "Al Mutawaa", "Al Maqam", "Hili", "Mezyad", "Khabisi"];
const PLANS = [
    { v: "", l: "Any plan" },
    { v: "featured", l: "Featured only" },
    { v: "premium", l: "Premium only" },
];
const SORTS = [
    { v: "relevance", l: "Relevance" },
    { v: "featured", l: "Featured first" },
    { v: "rating", l: "Top rated" },
    { v: "newest", l: "Newest" },
];

export default function SearchResults() {
    const [params, setParams] = useSearchParams();
    const q = params.get("q") || "";
    const [filters, setFilters] = useState({
        category: params.get("category") || "",
        area: params.get("area") || "",
        plan: params.get("plan") || "",
        min_rating: params.get("min_rating") || "",
        sort: params.get("sort") || "relevance",
    });
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [showFilters, setShowFilters] = useState(false);

    useEffect(() => {
        api.get("/categories").then((r) => setCategories(r.data));
    }, []);

    useEffect(() => {
        setLoading(true);
        const p = { sort: filters.sort, limit: 60 };
        if (q) p.q = q;
        if (filters.category) p.category = filters.category;
        if (filters.area) p.area = filters.area;
        if (filters.plan) p.plan = filters.plan;
        if (filters.min_rating) p.min_rating = filters.min_rating;
        api.get("/listings", { params: p })
            .then((r) => setResults(r.data))
            .finally(() => setLoading(false));
    }, [q, filters]);

    const updateFilter = (k, v) => {
        setFilters((f) => ({ ...f, [k]: v }));
        const np = new URLSearchParams(params);
        if (v) np.set(k, v); else np.delete(k);
        setParams(np, { replace: true });
    };

    const clear = () => {
        setFilters({ category: "", area: "", plan: "", min_rating: "", sort: "relevance" });
        const np = new URLSearchParams();
        if (q) np.set("q", q);
        setParams(np, { replace: true });
    };

    return (
        <div data-testid="search-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="mb-8">
                <div className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">Search results</div>
                <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#1A1A1A] mt-2">
                    {q ? <>Results for <span className="text-[#1E3F20]">"{q}"</span></> : "All listings"}
                </h1>
                <p className="text-sm text-[#5C5C5C] mt-2">{loading ? "Searching…" : `${results.length} match${results.length === 1 ? "" : "es"} found`}</p>
            </div>

            <div className="flex items-center justify-between mb-6 lg:hidden">
                <Button data-testid="toggle-filters" variant="outline" onClick={() => setShowFilters(!showFilters)} className="rounded-full">
                    <Filter className="w-4 h-4 mr-2" /> Filters
                </Button>
                <Select value={filters.sort} onValueChange={(v) => updateFilter("sort", v)}>
                    <SelectTrigger className="w-44 rounded-full"><SelectValue /></SelectTrigger>
                    <SelectContent>{SORTS.map((s) => <SelectItem key={s.v} value={s.v}>{s.l}</SelectItem>)}</SelectContent>
                </Select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8">
                <aside className={`${showFilters ? "block" : "hidden"} lg:block`} data-testid="filters-sidebar">
                    <div className="bg-white border border-[#E8E4DB] rounded-2xl p-6 sticky top-24">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-heading font-semibold text-[#1A1A1A]">Filters</h3>
                            <button onClick={clear} className="text-xs text-[#1E3F20] hover:underline flex items-center gap-1">
                                <X className="w-3 h-3" /> Clear
                            </button>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">Category</label>
                                <Select value={filters.category || "__any"} onValueChange={(v) => updateFilter("category", v === "__any" ? "" : v)}>
                                    <SelectTrigger data-testid="filter-category" className="mt-2 rounded-xl"><SelectValue placeholder="Any" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__any">Any category</SelectItem>
                                        {categories.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">Area</label>
                                <Select value={filters.area || "__any"} onValueChange={(v) => updateFilter("area", v === "__any" ? "" : v)}>
                                    <SelectTrigger data-testid="filter-area" className="mt-2 rounded-xl"><SelectValue placeholder="Any" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__any">Any area</SelectItem>
                                        {AREAS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">Plan</label>
                                <Select value={filters.plan || "__any"} onValueChange={(v) => updateFilter("plan", v === "__any" ? "" : v)}>
                                    <SelectTrigger data-testid="filter-plan" className="mt-2 rounded-xl"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {PLANS.map((p) => <SelectItem key={p.v || "__any"} value={p.v || "__any"}>{p.l}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">Min Rating</label>
                                <div className="mt-2 grid grid-cols-4 gap-2">
                                    {[0, 3, 4, 4.5].map((r) => (
                                        <button
                                            key={r}
                                            data-testid={`rating-${r}`}
                                            onClick={() => updateFilter("min_rating", r ? String(r) : "")}
                                            className={`py-2 rounded-lg text-xs font-medium border ${
                                                (filters.min_rating || "") === (r ? String(r) : "")
                                                    ? "bg-[#1E3F20] text-white border-[#1E3F20]"
                                                    : "border-[#E8E4DB] text-[#1A1A1A] hover:border-[#1E3F20]"
                                            }`}
                                        >
                                            {r === 0 ? "Any" : `${r}+`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="hidden lg:block">
                                <label className="text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold">Sort By</label>
                                <Select value={filters.sort} onValueChange={(v) => updateFilter("sort", v)}>
                                    <SelectTrigger data-testid="filter-sort" className="mt-2 rounded-xl"><SelectValue /></SelectTrigger>
                                    <SelectContent>{SORTS.map((s) => <SelectItem key={s.v} value={s.v}>{s.l}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                </aside>

                <div>
                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="bg-white rounded-2xl border border-[#E8E4DB] h-80 animate-pulse" />
                            ))}
                        </div>
                    ) : results.length === 0 ? (
                        <div className="text-center py-24">
                            <div className="text-6xl mb-4">🔍</div>
                            <h3 className="font-heading text-2xl font-semibold text-[#1A1A1A]">No matches found</h3>
                            <p className="text-[#5C5C5C] mt-2">Try a different keyword or clear your filters.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5" data-testid="search-results-grid">
                            {results.map((l) => <ListingCard key={l.id} listing={l} />)}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
