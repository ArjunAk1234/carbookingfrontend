
import { useState } from "react";
import MapView from "../components/Mapview";

const API = import.meta.env.VITE_API_URL || "http://localhost:5002/api";
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || "";

const RIDE_TYPES = [
    { id: "standard", label: "Standard", icon: "🚗" },
    { id: "premium", label: "Premium", icon: "🏎️" },
    { id: "xl", label: "XL", icon: "🚐" },
];

const TEST_CARDS = [
    { number: "4111 1111 1111 1111", label: "Visa — Success", color: "text-green-400" },
    { number: "5500 0000 0000 0004", label: "Mastercard — Success", color: "text-green-400" },
    { number: "4000 0000 0000 0002", label: "Visa — Declined", color: "text-red-400" },
    { number: "4000 0000 0000 9995", label: "Visa — Insufficient Funds", color: "text-red-400" },
];

// ── Coords lookup ─────────────────────────────────────────────────────────────
const KNOWN_PLACES = {
    // Tamil Nadu
    "coimbatore": { lat: 11.0168, lng: 76.9558 },
    "chennai": { lat: 13.0827, lng: 80.2707 },
    "madurai": { lat: 9.9252, lng: 78.1198 },
    "trichy": { lat: 10.7905, lng: 78.7047 },
    "tiruchirappalli": { lat: 10.7905, lng: 78.7047 },
    "salem": { lat: 11.6643, lng: 78.1460 },
    "tirunelveli": { lat: 8.7139, lng: 77.7567 },
    "erode": { lat: 11.3410, lng: 77.7172 },
    "vellore": { lat: 12.9165, lng: 79.1325 },
    "thanjavur": { lat: 10.7870, lng: 79.1378 },
    "tambaram": { lat: 12.9249, lng: 80.1000 },
    "t nagar": { lat: 13.0418, lng: 80.2341 },
    "anna nagar": { lat: 13.0850, lng: 80.2101 },
    "adyar": { lat: 13.0012, lng: 80.2565 },
    "velachery": { lat: 12.9815, lng: 80.2180 },
    "marina beach": { lat: 13.0500, lng: 80.2824 },
    "rs puram": { lat: 11.0050, lng: 76.9520 },
    "gandhipuram": { lat: 11.0183, lng: 76.9725 },
    "peelamedu": { lat: 11.0270, lng: 77.0276 },
    "singanallur": { lat: 10.9985, lng: 77.0354 },
    "saibaba colony": { lat: 11.0245, lng: 76.9530 },
    "race course": { lat: 11.0110, lng: 76.9629 },
    "ukkadam": { lat: 10.9893, lng: 76.9658 },
    "ganapathy": { lat: 11.0430, lng: 76.9850 },
    "airport": { lat: 11.0308, lng: 77.0437 },  // Coimbatore airport
    // Major Indian cities
    "mumbai": { lat: 19.0760, lng: 72.8777 },
    "delhi": { lat: 28.6139, lng: 77.2090 },
    "bangalore": { lat: 12.9716, lng: 77.5946 },
    "bengaluru": { lat: 12.9716, lng: 77.5946 },
    "hyderabad": { lat: 17.3850, lng: 78.4867 },
    "kolkata": { lat: 22.5726, lng: 88.3639 },
    "pune": { lat: 18.5204, lng: 73.8567 },
    "ahmedabad": { lat: 23.0225, lng: 72.5714 },
    "jaipur": { lat: 26.9124, lng: 75.7873 },
    "kochi": { lat: 9.9312, lng: 76.2673 },
    "surat": { lat: 21.1702, lng: 72.8311 },
    "lucknow": { lat: 26.8467, lng: 80.9462 },
    "nagpur": { lat: 21.1458, lng: 79.0882 },
    // Global
    "times square": { lat: 40.7580, lng: -73.9855 },
    "jfk airport": { lat: 40.6413, lng: -73.7781 },
    "central park": { lat: 40.7851, lng: -73.9683 },
    "brooklyn bridge": { lat: 40.7061, lng: -73.9969 },
    "london": { lat: 51.5074, lng: -0.1278 },
    "dubai": { lat: 25.2048, lng: 55.2708 },
};

// Deterministic hash → spreads points 5–40 km apart within India
function hashCoords(str) {
    let h1 = 5381, h2 = 52711;
    for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        h1 = ((h1 << 5) + h1) ^ c;
        h2 = ((h2 << 5) + h2) ^ c;
    }
    // Spread across India: lat 8–35, lng 68–97
    const lat = 8 + (Math.abs(h1) % 2700) / 100;
    const lng = 68 + (Math.abs(h2) % 2900) / 100;
    return { lat: parseFloat(lat.toFixed(4)), lng: parseFloat(lng.toFixed(4)) };
}

function resolveCoords(addr) {
    const lower = addr.toLowerCase().trim();
    const match = Object.keys(KNOWN_PLACES).find((k) => lower.includes(k));
    return match ? KNOWN_PLACES[match] : hashCoords(lower);
}

// ─────────────────────────────────────────────────────────────────────────────
export default function HomePage({ token, user, onRideBooked }) {
    const [form, setForm] = useState({ pickup_address: "", dropoff_address: "", ride_type: "standard" });
    const [estimate, setEstimate] = useState(null);
    const [bookedRide, setBookedRide] = useState(null);
    const [card, setCard] = useState({ number: "", expiry: "", cvv: "", holder: "" });
    const [step, setStep] = useState(1);
    const [loadingEst, setLoadingEst] = useState(false);
    const [loadingBook, setLoadingBook] = useState(false);
    const [loadingPay, setLoadingPay] = useState(false);
    const [error, setError] = useState("");
    const [payResult, setPayResult] = useState(null);

    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

    const handleEstimate = async (e) => {
        e.preventDefault();
        if (!form.pickup_address || !form.dropoff_address) { setError("Please enter both locations."); return; }
        setError(""); setLoadingEst(true);
        try {
            const p = resolveCoords(form.pickup_address);
            const d = resolveCoords(form.dropoff_address);
            const res = await fetch(`${API}/rides/estimate`, {
                method: "POST", headers,
                body: JSON.stringify({ pickup_lat: p.lat, pickup_lng: p.lng, dropoff_lat: d.lat, dropoff_lng: d.lng, ride_type: form.ride_type }),
            });
            const data = await res.json();
            alert(data.estimatedFare)
            if (!res.ok) throw new Error(data.error);
            setEstimate({ ...data, pickup: p, dropoff: d });
            setStep(2);
        } catch (err) { setError(err.message || "Estimation failed"); }
        finally { setLoadingEst(false); }
    };

    const handleBook = async () => {
        setLoadingBook(true); setError("");
        try {
            const res = await fetch(`${API}/rides/book`, {
                method: "POST", headers,
                body: JSON.stringify({
                    pickup_lat: estimate.pickup.lat,
                    pickup_lng: estimate.pickup.lng,
                    pickup_address: form.pickup_address,
                    dropoff_lat: estimate.dropoff.lat,
                    dropoff_lng: estimate.dropoff.lng,
                    dropoff_address: form.dropoff_address,
                    ride_type: form.ride_type,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setBookedRide(data.ride);
            setStep(3);
        } catch (err) { setError(err.message || "Booking failed"); }
        finally { setLoadingBook(false); }
    };

    const handlePay = async (e) => {
        e.preventDefault();
        setError(""); setLoadingPay(true);
        try {
            const [expMonth, expYear] = card.expiry.replace(" ", "").split("/").map((s) => s.trim());
            const res = await fetch(`${API}/payments/pay`, {
                method: "POST", headers,
                body: JSON.stringify({
                    rideId: bookedRide.id,
                    cardNumber: card.number.replace(/\s/g, ""),
                    expiryMonth: expMonth,
                    expiryYear: `20${expYear}`,
                    cvv: card.cvv,
                    cardHolder: card.holder,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setPayResult(data);
            setStep(4);
        } catch (err) { setError(err.message || "Payment failed"); }
        finally { setLoadingPay(false); }
    };

    const fmtCard = (v) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
    const fmtExpiry = (v) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d; };
    const resetAll = () => { setStep(1); setEstimate(null); setBookedRide(null); setPayResult(null); setCard({ number: "", expiry: "", cvv: "", holder: "" }); setError(""); };

    // Quick-pick Indian locations
    const QUICK_PICKS = [
        ["Gandhipuram", "🏙️"], ["RS Puram", "🛍️"], ["Coimbatore Airport", "✈️"], ["Peelamedu", "🏥"],
    ];

    return (
        <div className="max-w-5xl mx-auto px-4 py-8">
            <div className="grid lg:grid-cols-5 gap-6">

                {/* ── Left panel ── */}
                <div className="lg:col-span-2">
                    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6">

                        {/* STEP 1 */}
                        {step === 1 && (
                            <>
                                <h2 className="text-xl font-bold text-white mb-1">Book a ride</h2>
                                <p className="text-zinc-500 text-sm mb-6">Enter your locations below</p>
                                <form onSubmit={handleEstimate} className="space-y-4">
                                    <div className="relative flex items-center">
                                        <div className="absolute left-3 w-3 h-3 rounded-full bg-amber-400" />
                                        <input value={form.pickup_address}
                                            onChange={(e) => setForm((f) => ({ ...f, pickup_address: e.target.value }))}
                                            placeholder="Pickup location (e.g. Gandhipuram)"
                                            className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl pl-8 pr-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition-all" />
                                    </div>
                                    <div className="border-l border-dashed border-zinc-700 h-3 ml-4" />
                                    <div className="relative flex items-center">
                                        <div className="absolute left-3 w-3 h-3 rounded-sm bg-zinc-400" />
                                        <input value={form.dropoff_address}
                                            onChange={(e) => setForm((f) => ({ ...f, dropoff_address: e.target.value }))}
                                            placeholder="Dropoff location (e.g. Coimbatore Airport)"
                                            className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl pl-8 pr-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition-all" />
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 pt-1">
                                        {RIDE_TYPES.map((rt) => (
                                            <button key={rt.id} type="button"
                                                onClick={() => setForm((f) => ({ ...f, ride_type: rt.id }))}
                                                className={`flex flex-col items-center p-3 rounded-xl border transition-all
                                                    ${form.ride_type === rt.id
                                                        ? "border-amber-400 bg-amber-400/10 text-amber-400"
                                                        : "border-zinc-700 text-zinc-400 hover:border-zinc-600"}`}>
                                                <span className="text-xl mb-1">{rt.icon}</span>
                                                <span className="text-xs font-semibold">{rt.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                    {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-3 py-2 rounded-lg">{error}</div>}
                                    <button type="submit" disabled={loadingEst}
                                        className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-900 font-bold py-3 rounded-xl transition-all">
                                        {loadingEst ? "Estimating…" : "Get Estimate →"}
                                    </button>
                                </form>
                            </>
                        )}

                        {/* STEP 2 */}
                        {step === 2 && estimate && (
                            <>
                                <button onClick={() => { setStep(1); setEstimate(null); }}
                                    className="text-zinc-500 hover:text-white text-sm mb-4 flex items-center gap-1">← Back</button>
                                <h2 className="text-xl font-bold text-white mb-4">Confirm ride</h2>
                                <div className="bg-zinc-800 rounded-xl p-4 mb-4 space-y-3">
                                    <div className="flex items-start gap-3">
                                        <div className="w-2.5 h-2.5 rounded-full bg-amber-400 mt-1 flex-shrink-0" />
                                        <div><p className="text-xs text-zinc-500">FROM</p><p className="text-sm text-white">{form.pickup_address}</p></div>
                                    </div>
                                    <div className="border-l border-dashed border-zinc-600 ml-1 h-3" />
                                    <div className="flex items-start gap-3">
                                        <div className="w-2.5 h-2.5 rounded-sm bg-zinc-400 mt-1 flex-shrink-0" />
                                        <div><p className="text-xs text-zinc-500">TO</p><p className="text-sm text-white">{form.dropoff_address}</p></div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-3 mb-4">
                                    {[
                                        ["Distance", `${estimate.distanceKm} km`, false],
                                        ["ETA", `${estimate.etaMinutes} min`, false],
                                        ["Fare", `₹${estimate.estimatedFare}`, true],
                                    ].map(([l, v, h]) => (
                                        <div key={l} className={`rounded-xl p-3 text-center ${h ? "bg-amber-400/10 border border-amber-400/30" : "bg-zinc-800"}`}>
                                            <p className="text-xs text-zinc-500 mb-0.5">{l}</p>
                                            <p className={`text-base font-bold ${h ? "text-amber-400" : "text-white"}`}>{v}</p>
                                        </div>
                                    ))}
                                </div>
                                {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-3 py-2 rounded-lg mb-3">{error}</div>}
                                <button onClick={handleBook} disabled={loadingBook}
                                    className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-900 font-bold py-3 rounded-xl transition-all">
                                    {loadingBook ? "Booking…" : `Confirm — ₹${estimate.estimatedFare}`}
                                </button>
                            </>
                        )}

                        {/* STEP 3 — Payment */}
                        {step === 3 && (
                            <>
                                <button onClick={() => setStep(2)} className="text-zinc-500 hover:text-white text-sm mb-4 flex items-center gap-1">← Back</button>
                                <h2 className="text-xl font-bold text-white mb-1">Pay for your ride</h2>
                                <p className="text-zinc-500 text-sm mb-5">Amount: <span className="text-amber-400 font-bold">₹{bookedRide?.fare}</span></p>

                                <div className="bg-gradient-to-br from-zinc-700 to-zinc-800 rounded-2xl p-5 mb-5 relative overflow-hidden border border-zinc-600">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
                                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
                                    <p className="text-zinc-400 text-xs mb-2">CARD NUMBER</p>
                                    <p className="text-white font-mono text-lg tracking-widest mb-4">{card.number || "•••• •••• •••• ••••"}</p>
                                    <div className="flex justify-between">
                                        <div><p className="text-zinc-500 text-xs">HOLDER</p><p className="text-white text-sm">{card.holder || "YOUR NAME"}</p></div>
                                        <div><p className="text-zinc-500 text-xs">EXPIRES</p><p className="text-white text-sm">{card.expiry || "MM / YY"}</p></div>
                                    </div>
                                </div>

                                <form onSubmit={handlePay} className="space-y-3">
                                    {[
                                        { label: "Card Number", key: "number", ph: "1234 5678 9012 3456", max: 19, fmt: fmtCard },
                                        { label: "Card Holder", key: "holder", ph: "John Doe", fmt: (v) => v.toUpperCase() },
                                    ].map(({ label, key, ph, max, fmt }) => (
                                        <div key={key}>
                                            <label className="block text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">{label}</label>
                                            <input value={card[key]} onChange={(e) => setCard((c) => ({ ...c, [key]: fmt(e.target.value) }))}
                                                placeholder={ph} maxLength={max}
                                                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm font-mono placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition-all" />
                                        </div>
                                    ))}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Expiry</label>
                                            <input value={card.expiry} onChange={(e) => setCard((c) => ({ ...c, expiry: fmtExpiry(e.target.value) }))}
                                                placeholder="MM / YY" maxLength={7}
                                                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm font-mono placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition-all" />
                                        </div>
                                        <div>
                                            <label className="block text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">CVV</label>
                                            <input type="password" value={card.cvv} onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                                                placeholder="123" maxLength={4}
                                                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm font-mono placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition-all" />
                                        </div>
                                    </div>
                                    {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-3 py-2 rounded-lg">{error}</div>}
                                    <button type="submit" disabled={loadingPay}
                                        className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-900 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2">
                                        {loadingPay
                                            ? <><div className="w-4 h-4 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin" /> Processing…</>
                                            : <>🔒 Pay ₹{bookedRide?.fare}</>}
                                    </button>
                                </form>
                            </>
                        )}

                        {/* STEP 4 — Success */}
                        {step === 4 && payResult && (
                            <div className="text-center py-4">
                                <div className="w-16 h-16 bg-green-400/20 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 border border-green-400/30">✅</div>
                                <h2 className="text-xl font-bold text-white mb-1">Payment Successful!</h2>
                                <p className="text-zinc-500 text-sm mb-5">Your ride has been booked and paid</p>
                                <div className="bg-zinc-800 rounded-xl p-4 text-left space-y-2.5 mb-5">
                                    {[
                                        ["Transaction ID", payResult.transactionId, true, false],
                                        ["Card", `${payResult.card.brand} •••• ${payResult.card.last4}`, false, false],
                                        ["Amount Paid", `₹${payResult.amount}`, false, true],
                                    ].map(([l, v, mono, highlight]) => (
                                        <div key={l} className="flex justify-between items-center">
                                            <span className="text-zinc-500 text-xs">{l}</span>
                                            <span className={`text-sm font-semibold ${highlight ? "text-amber-400" : "text-white"} ${mono ? "font-mono text-xs" : ""}`}>{v}</span>
                                        </div>
                                    ))}
                                </div>
                                <button onClick={() => onRideBooked(bookedRide)}
                                    className="w-full bg-amber-400 hover:bg-amber-300 text-zinc-900 font-bold py-3 rounded-xl transition-all mb-2">
                                    Track My Ride →
                                </button>
                                <button onClick={resetAll} className="w-full text-zinc-500 hover:text-white text-sm py-2 transition-all">
                                    Book Another Ride
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Test card cheatsheet */}
                    {step === 3 && (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mt-4">
                            <p className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-3">🧪 Test Cards (click to fill)</p>
                            <div className="space-y-2">
                                {TEST_CARDS.map((tc) => (
                                    <button key={tc.number} type="button"
                                        onClick={() => setCard((c) => ({ ...c, number: tc.number }))}
                                        className="w-full flex items-center justify-between bg-zinc-800 hover:bg-zinc-700 rounded-lg px-3 py-2 transition-all">
                                        <span className="font-mono text-xs text-zinc-300">{tc.number}</span>
                                        <span className={`text-xs font-semibold ${tc.color}`}>{tc.label.split("—")[1]?.trim()}</span>
                                    </button>
                                ))}
                            </div>
                            <p className="text-zinc-600 text-xs mt-3">Use any future expiry (e.g. 12 / 28) and any 3-digit CVV</p>
                        </div>
                    )}
                </div>

                {/* ── Right panel ── */}
                <div className="lg:col-span-3 space-y-4">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl h-72 lg:h-96 overflow-hidden">
                        <MapView
                            apiKey={MAPS_KEY}
                            pickupAddr={form.pickup_address}
                            dropoffAddr={form.dropoff_address}
                        />
                    </div>

                    {/* Quick-pick Indian locations */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">Quick pick dropoff</h3>
                        <div className="grid grid-cols-2 gap-2">
                            {QUICK_PICKS.map(([label, icon]) => (
                                <button key={label}
                                    onClick={() => setForm((f) => ({ ...f, dropoff_address: label }))}
                                    className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl px-3 py-2.5 transition-all">
                                    <span>{icon}</span>
                                    <span className="text-sm text-zinc-300">{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-2">💡 Mock Payment</h3>
                        <p className="text-zinc-500 text-sm leading-relaxed">
                            No real money is charged. For production use{" "}
                            <span className="text-amber-400 font-medium">Razorpay</span> or{" "}
                            <span className="text-amber-400 font-medium">PayU</span> — both work great in India.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}