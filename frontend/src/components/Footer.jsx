import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Mail, Phone, Instagram, Facebook } from "lucide-react";

export const Footer = () => {
    return (
        <footer data-testid="footer" className="bg-[#0F2510] text-white/85 mt-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-[#D4AF37]" />
                        </div>
                        <span className="font-heading font-bold text-xl text-white">Al Ain Directory</span>
                    </div>
                    <p className="text-sm leading-relaxed text-white/70">
                        The visual directory for the Oasis City — discover places, restaurants, services and businesses in Al Ain.
                    </p>
                </div>

                <div>
                    <h4 className="font-heading text-white text-sm font-semibold uppercase tracking-[0.15em] mb-4">Explore</h4>
                    <ul className="space-y-2.5 text-sm">
                        <li><Link to="/category/places" className="hover:text-[#D4AF37]">Places to Visit</Link></li>
                        <li><Link to="/category/restaurants" className="hover:text-[#D4AF37]">Restaurants</Link></li>
                        <li><Link to="/category/real-estate" className="hover:text-[#D4AF37]">Real Estate</Link></li>
                        <li><Link to="/category/hotels" className="hover:text-[#D4AF37]">Hotels & Stay</Link></li>
                    </ul>
                </div>

                <div>
                    <h4 className="font-heading text-white text-sm font-semibold uppercase tracking-[0.15em] mb-4">For Business</h4>
                    <ul className="space-y-2.5 text-sm">
                        <li><Link to="/submit" className="hover:text-[#D4AF37]">List Your Business</Link></li>
                        <li><Link to="/pricing" className="hover:text-[#D4AF37]">Pricing & Plans</Link></li>
                        <li><Link to="/admin/login" className="hover:text-[#D4AF37]">Admin Login</Link></li>
                    </ul>
                </div>

                <div>
                    <h4 className="font-heading text-white text-sm font-semibold uppercase tracking-[0.15em] mb-4">Contact</h4>
                    <ul className="space-y-2.5 text-sm text-white/70">
                        <li className="flex items-start gap-2"><Mail className="w-4 h-4 mt-0.5" /> hello@alain-directory.ae</li>
                        <li className="flex items-start gap-2"><Phone className="w-4 h-4 mt-0.5" /> +971 3 765 0000</li>
                        <li className="flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5" /> Al Ain, Abu Dhabi, UAE</li>
                    </ul>
                    <div className="flex gap-3 mt-4">
                        <a href="#" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#D4AF37]/20"><Instagram className="w-4 h-4" /></a>
                        <a href="#" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#D4AF37]/20"><Facebook className="w-4 h-4" /></a>
                    </div>
                </div>
            </div>
            <div className="border-t border-white/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row justify-between gap-2 text-xs text-white/55">
                    <span>© {new Date().getFullYear()} Al Ain Visual Directory. All rights reserved.</span>
                    <span>Made with care for the Oasis City</span>
                </div>
            </div>
        </footer>
    );
};
