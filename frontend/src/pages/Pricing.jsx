import React from "react";
import { Link } from "react-router-dom";
import { Check, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBusinessAuth } from "@/context/BusinessAuthContext";

const TIERS = [
    {
        id: "free",
        name: "Free",
        price: "AED 0",
        period: "",
        tagline: "Get started on Al Ain Directory",
        cta: "Submit free listing",
        highlight: false,
        features: [
            "Basic business listing",
            "Business name & contact",
            "Address & category",
            "Up to 5 search tags",
            "Standard search ranking",
            "Reviews & ratings",
        ],
    },
    {
        id: "premium",
        name: "Premium",
        price: "AED 99",
        period: "/30 days",
        tagline: "Stand out above free listings",
        cta: "Go Premium",
        icon: Crown,
        highlight: true,
        features: [
            "Everything in Free",
            "Premium badge on listing",
            "Appears above free listings",
            "WhatsApp click-to-chat button",
            "Up to 12 gallery photos",
            "Unlimited search tags",
            "Special offers section",
            "Priority in category pages",
        ],
    },
    {
        id: "featured",
        name: "Featured",
        price: "AED 249",
        period: "/30 days",
        tagline: "Top of search across Al Ain",
        cta: "Get Featured",
        icon: Sparkles,
        highlight: false,
        gold: true,
        features: [
            "Everything in Premium",
            "Top placement in search",
            "Homepage featured spot",
            "Category page featured spot",
            "Banner placement",
            "Priority across all areas",
            "Featured label & gold badge",
            "Account manager support",
        ],
    },
];

export default function Pricing() {
    const { owner } = useBusinessAuth();
    const ctaPath = (tierId) => {
        if (tierId === "free") return "/submit";
        return owner ? "/business/dashboard" : "/business/register";
    };
    return (
        <div data-testid="pricing-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
            <div className="text-center max-w-2xl mx-auto mb-16">
                <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] font-semibold">Pricing</span>
                <h1 className="font-heading text-4xl md:text-6xl font-bold text-[#1A1A1A] mt-3">Simple, fair pricing</h1>
                <p className="text-[#5C5C5C] mt-4 text-base md:text-lg">Choose a plan that matches your goals. Free always, upgrade for visibility.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {TIERS.map((t) => {
                    const Icon = t.icon;
                    return (
                        <div
                            key={t.id}
                            data-testid={`tier-${t.id}`}
                            className={`relative rounded-3xl p-8 border-2 ${
                                t.highlight ? "border-[#1E3F20] bg-[#1E3F20] text-white" : t.gold ? "border-[#D4AF37] bg-white" : "border-[#E8E4DB] bg-white"
                            }`}
                        >
                            {t.highlight && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#D4AF37] text-white text-[10px] font-semibold uppercase tracking-[0.18em]">
                                    Most popular
                                </div>
                            )}
                            <div className="flex items-center gap-2 mb-3">
                                {Icon && <Icon className={`w-5 h-5 ${t.highlight ? "text-[#D4AF37]" : "text-[#D4AF37]"}`} />}
                                <h3 className={`font-heading font-bold text-2xl ${t.highlight ? "text-white" : "text-[#1A1A1A]"}`}>{t.name}</h3>
                            </div>
                            <p className={`text-sm ${t.highlight ? "text-white/80" : "text-[#5C5C5C]"}`}>{t.tagline}</p>
                            <div className="mt-6 flex items-baseline">
                                <span className={`font-heading text-5xl font-bold ${t.highlight ? "text-white" : "text-[#1A1A1A]"}`}>{t.price}</span>
                                <span className={`ml-1 text-sm ${t.highlight ? "text-white/70" : "text-[#5C5C5C]"}`}>{t.period}</span>
                            </div>
                            <ul className="mt-8 space-y-3">
                                {t.features.map((f) => (
                                    <li key={f} className="flex items-start gap-2.5">
                                        <Check className={`w-4 h-4 mt-0.5 shrink-0 ${t.highlight ? "text-[#D4AF37]" : t.gold ? "text-[#D4AF37]" : "text-[#1E3F20]"}`} />
                                        <span className={`text-sm ${t.highlight ? "text-white/90" : "text-[#1A1A1A]"}`}>{f}</span>
                                    </li>
                                ))}
                            </ul>
                            <Link to={ctaPath(t.id)} className="block mt-10">
                                <Button
                                    data-testid={`tier-cta-${t.id}`}
                                    className={`w-full rounded-full py-6 ${
                                        t.highlight
                                            ? "bg-[#D4AF37] hover:bg-[#bf9a2b] text-white"
                                            : t.gold
                                                ? "bg-[#D4AF37] hover:bg-[#bf9a2b] text-white"
                                                : "bg-[#1E3F20] hover:bg-[#152e17] text-white"
                                    }`}
                                >
                                    {t.cta}
                                </Button>
                            </Link>
                        </div>
                    );
                })}
            </div>

            <div className="mt-20 bg-[#F3F0EA]/60 rounded-3xl p-10 text-center">
                <h2 className="font-heading text-2xl md:text-3xl font-bold text-[#1A1A1A]">Have questions?</h2>
                <p className="text-[#5C5C5C] mt-2">We're happy to help you choose the right plan for your business.</p>
                <a href="mailto:hello@alain-directory.ae" className="inline-block mt-6">
                    <Button variant="outline" className="rounded-full border-[#1E3F20] text-[#1E3F20] hover:bg-[#1E3F20] hover:text-white">
                        Contact us
                    </Button>
                </a>
            </div>
        </div>
    );
}
