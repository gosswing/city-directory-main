import React from "react";
import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { BusinessAuthProvider } from "@/context/BusinessAuthContext";
import { Layout } from "@/components/Layout";
import Home from "@/pages/Home";
import SearchResults from "@/pages/SearchResults";
import CategoryPage from "@/pages/CategoryPage";
import ListingDetails from "@/pages/ListingDetails";
import SubmitListing from "@/pages/SubmitListing";
import Pricing from "@/pages/Pricing";
import AdminLogin from "@/pages/AdminLogin";
import AdminDashboard from "@/pages/AdminDashboard";
import BusinessLogin from "@/pages/BusinessLogin";
import BusinessRegister from "@/pages/BusinessRegister";
import BusinessDashboard from "@/pages/BusinessDashboard";
import PaymentSuccess from "@/pages/PaymentSuccess";

function App() {
    return (
        <AuthProvider>
            <BusinessAuthProvider>
                <BrowserRouter>
                    <Toaster position="top-center" richColors />
                    <Routes>
                        <Route element={<Layout />}>
                            <Route path="/" element={<Home />} />
                            <Route path="/search" element={<SearchResults />} />
                            <Route path="/category/:slug" element={<CategoryPage />} />
                            <Route path="/listing/:id" element={<ListingDetails />} />
                            <Route path="/submit" element={<SubmitListing />} />
                            <Route path="/pricing" element={<Pricing />} />
                            <Route path="/admin/login" element={<AdminLogin />} />
                            <Route path="/admin" element={<AdminDashboard />} />
                            <Route path="/business/login" element={<BusinessLogin />} />
                            <Route path="/business/register" element={<BusinessRegister />} />
                            <Route path="/business/dashboard" element={<BusinessDashboard />} />
                            <Route path="/payment/success" element={<PaymentSuccess />} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </BusinessAuthProvider>
        </AuthProvider>
    );
}

export default App;
