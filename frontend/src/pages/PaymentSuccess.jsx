import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { CheckCircle2, XCircle, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX_POLLS = 8;
const POLL_INTERVAL = 2000;

export default function PaymentSuccess() {
    const [params] = useSearchParams();
    const sessionId = params.get("session_id");
    const navigate = useNavigate();
    const [state, setState] = useState({ phase: "polling", attempts: 0 });
    const stopped = useRef(false);

    useEffect(() => {
        if (!sessionId) {
            setState({ phase: "error", message: "Missing session id" });
            return;
        }
        const poll = async (attempt) => {
            if (stopped.current) return;
            try {
                const r = await api.get(`/payments/checkout/status/${sessionId}`);
                if (r.data.payment_status === "paid") {
                    setState({ phase: "success", data: r.data });
                    return;
                }
                if (r.data.status === "expired") {
                    setState({ phase: "expired" });
                    return;
                }
                if (attempt >= MAX_POLLS) {
                    setState({ phase: "timeout" });
                    return;
                }
                setState((s) => ({ ...s, attempts: attempt + 1 }));
                setTimeout(() => poll(attempt + 1), POLL_INTERVAL);
            } catch {
                if (attempt < MAX_POLLS) setTimeout(() => poll(attempt + 1), POLL_INTERVAL);
                else setState({ phase: "error", message: "Could not verify payment" });
            }
        };
        poll(0);
        return () => { stopped.current = true; };
    }, [sessionId]);

    const goDash = () => navigate("/business/dashboard");

    return (
        <div data-testid="payment-success-page" className="min-h-[80vh] flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md text-center">
                {state.phase === "polling" && (
                    <>
                        <Loader2 className="w-16 h-16 text-[#1E3F20] animate-spin mx-auto" />
                        <h1 className="font-heading text-3xl font-bold text-[#1A1A1A] mt-6">Confirming payment…</h1>
                        <p className="text-[#5C5C5C] mt-2 text-sm">Please don't close this page. Attempt {state.attempts + 1} of {MAX_POLLS + 1}.</p>
                    </>
                )}
                {state.phase === "success" && (
                    <>
                        <div className="w-20 h-20 rounded-full bg-[#1E3F20] mx-auto flex items-center justify-center">
                            <Sparkles className="w-10 h-10 text-[#D4AF37]" />
                        </div>
                        <h1 data-testid="payment-success-message" className="font-heading text-3xl md:text-4xl font-bold text-[#1A1A1A] mt-6">Upgrade successful!</h1>
                        <p className="text-[#5C5C5C] mt-3">
                            Your listing is now {state.data?.metadata?.plan === "featured" ? <strong className="text-[#D4AF37]">Featured</strong> : <strong className="text-[#1E3F20]">Premium</strong>} for 30 days.
                            It will appear with priority across the directory.
                        </p>
                        <Button data-testid="back-to-dashboard" onClick={goDash} className="mt-8 rounded-full bg-[#1E3F20] hover:bg-[#152e17] px-8 py-6">
                            Back to dashboard
                        </Button>
                    </>
                )}
                {state.phase === "expired" && (
                    <>
                        <XCircle className="w-16 h-16 text-red-500 mx-auto" />
                        <h1 className="font-heading text-3xl font-bold mt-6">Session expired</h1>
                        <p className="text-[#5C5C5C] mt-2">Please try again from your dashboard.</p>
                        <Button onClick={goDash} className="mt-6 rounded-full bg-[#1E3F20]">Back to dashboard</Button>
                    </>
                )}
                {state.phase === "timeout" && (
                    <>
                        <CheckCircle2 className="w-16 h-16 text-[#D4AF37] mx-auto" />
                        <h1 className="font-heading text-3xl font-bold mt-6">Still processing</h1>
                        <p className="text-[#5C5C5C] mt-2">Your payment is taking longer than usual. Check your dashboard in a minute.</p>
                        <Button onClick={goDash} className="mt-6 rounded-full bg-[#1E3F20]">Back to dashboard</Button>
                    </>
                )}
                {state.phase === "error" && (
                    <>
                        <XCircle className="w-16 h-16 text-red-500 mx-auto" />
                        <h1 className="font-heading text-3xl font-bold mt-6">Could not verify</h1>
                        <p className="text-[#5C5C5C] mt-2">{state.message}</p>
                        <Link to="/business/dashboard"><Button className="mt-6 rounded-full bg-[#1E3F20]">Back to dashboard</Button></Link>
                    </>
                )}
            </div>
        </div>
    );
}
