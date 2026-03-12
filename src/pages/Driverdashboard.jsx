import { useState, useEffect, useRef } from "react";
import MapView from "../components/Mapview";

const API = import.meta.env.VITE_API_URL || "http://localhost:5002/api";
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || "";

export default function DriverDashboard({ token, user }) {
    const [isOnline, setIsOnline] = useState(false);
    const [rides, setRides] = useState([]);
    const [activeRide, setActiveRide] = useState(null); // accepted ride
    const [rideStatus, setRideStatus] = useState(null); // accepted | in_progress | completed
    const [animateCar, setAnimateCar] = useState(false);
    const [togglingOnline, setToggling] = useState(false);
    const [accepting, setAccepting] = useState(null); // rideId being accepted
    const [earnings, setEarnings] = useState({ today: 0, total: 0, count: 0 });
    const pollRef = useRef(null);

    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

    // ── Fetch available rides every 5s when online ─────────────────────────────
    useEffect(() => {
        if (!isOnline || activeRide) { clearInterval(pollRef.current); return; }
        const fetchRides = async () => {
            try {
                const res = await fetch(`${API}/drivers/available-rides`, { headers });
                const data = await res.json();
                if (res.ok) setRides(data.rides || []);
            } catch { }
        };
        fetchRides();
        pollRef.current = setInterval(fetchRides, 5000);
        return () => clearInterval(pollRef.current);
    }, [isOnline, activeRide]);

    // ── Poll active ride status ────────────────────────────────────────────────
    useEffect(() => {
        if (!activeRide?.id) return;
        const poll = setInterval(async () => {
            try {
                const res = await fetch(`${API}/rides/${activeRide.id}`, { headers });
                const data = await res.json();
                if (res.ok && data.ride) setRideStatus(data.ride.status);
            } catch { }
        }, 4000);
        return () => clearInterval(poll);
    }, [activeRide?.id]);

    // ── Fetch dashboard stats on mount ────────────────────────────────────────
    useEffect(() => {
        fetch(`${API}/drivers/dashboard`, { headers })
            .then(r => r.json())
            .then(d => {
                if (d.stats) setEarnings({
                    today: d.stats.todayEarnings,
                    total: d.stats.totalEarnings,
                    count: d.stats.totalRides,
                });
            }).catch(() => { });
    }, []);

    const toggleOnline = async () => {
        setToggling(true);
        try {
            const next = !isOnline;
            await fetch(`${API}/drivers/availability`, {
                method: "PUT", headers, body: JSON.stringify({ is_available: next }),
            });
            setIsOnline(next);
            if (!next) setRides([]);
        } catch { }
        setToggling(false);
    };

    const acceptRide = async (rideId) => {
        setAccepting(rideId);
        try {
            const res = await fetch(`${API}/drivers/rides/${rideId}/accept`, { method: "POST", headers });
            const data = await res.json();
            if (res.ok) {
                const ride = rides.find(r => r.id === rideId) || data.ride;
                setActiveRide(ride);
                setRideStatus("accepted");
                setRides([]);
                clearInterval(pollRef.current);
            }
        } catch { }
        setAccepting(null);
    };

    const startRide = async () => {
        await fetch(`${API}/drivers/rides/${activeRide.id}/start`, { method: "POST", headers });
        setRideStatus("in_progress");
        setAnimateCar(true);
    };

    const completeRide = async () => {
        await fetch(`${API}/drivers/rides/${activeRide.id}/complete`, { method: "POST", headers });
        setRideStatus("completed");
        setAnimateCar(false);
    };

    const handleAnimationEnd = () => {
        // Car reached destination — prompt driver to complete
        setAnimateCar(false);
    };

    const resetAfterRide = () => {
        setActiveRide(null);
        setRideStatus(null);
        setAnimateCar(false);
        setIsOnline(true);
    };

    const fareKm = activeRide
        ? ((activeRide.dropoff_lat && activeRide.pickup_lat)
            ? haversineKm(activeRide.pickup_lat, activeRide.pickup_lng, activeRide.dropoff_lat, activeRide.dropoff_lng).toFixed(1)
            : "—")
        : null;

    return (
        <div className="max-w-5xl mx-auto px-4 py-8">

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-white">Driver Dashboard</h2>
                    <p className="text-zinc-500 text-sm">Welcome back, {user?.name?.split(" ")[0] || "Driver"}</p>
                </div>
                {/* Online toggle */}
                <button
                    onClick={toggleOnline}
                    disabled={togglingOnline || !!activeRide}
                    className={`relative flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm transition-all
            ${isOnline
                            ? "bg-green-400/20 text-green-400 border border-green-400/40"
                            : "bg-zinc-800 text-zinc-400 border border-zinc-700 hover:border-zinc-500"
                        } disabled:opacity-60`}
                >
                    <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-400 animate-pulse" : "bg-zinc-600"}`} />
                    {togglingOnline ? "Updating…" : isOnline ? "Online" : "Go Online"}
                </button>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                    ["Today's Earnings", `₹${earnings.today}`, "💰"],
                    ["Total Earnings", `₹${earnings.total}`, "📈"],
                    ["Total Rides", earnings.count, "🚗"],
                ].map(([label, value, icon]) => (
                    <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-center">
                        <p className="text-xl mb-1">{icon}</p>
                        <p className="text-xl font-bold text-white">{value}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
                    </div>
                ))}
            </div>

            {/* ── ACTIVE RIDE VIEW ── */}
            {activeRide && (
                <div className="space-y-4">
                    {/* Map */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden h-72">
                        <MapView
                            apiKey={MAPS_KEY}
                            pickupAddr={activeRide.pickup_address}
                            dropoffAddr={activeRide.dropoff_address}
                            animateCar={animateCar}
                            onAnimationEnd={handleAnimationEnd}
                        />
                    </div>

                    {/* Ride info */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-white">Current Ride</h3>
                            <StatusBadge status={rideStatus} />
                        </div>

                        <div className="space-y-2 mb-4">
                            <div className="flex items-start gap-3">
                                <div className="w-2.5 h-2.5 rounded-full bg-amber-400 mt-1 flex-shrink-0" />
                                <div><p className="text-xs text-zinc-500">PICKUP</p><p className="text-sm text-white">{activeRide.pickup_address}</p></div>
                            </div>
                            <div className="border-l border-dashed border-zinc-700 ml-1 h-3" />
                            <div className="flex items-start gap-3">
                                <div className="w-2.5 h-2.5 rounded-sm bg-zinc-400 mt-1 flex-shrink-0" />
                                <div><p className="text-xs text-zinc-500">DROPOFF</p><p className="text-sm text-white">{activeRide.dropoff_address}</p></div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 mb-5">
                            <StatBox label="Distance" value={fareKm ? `${fareKm} km` : "—"} />
                            <StatBox label="Fare" value={`₹${activeRide.fare || "—"}`} highlight />
                            <StatBox label="Type" value={activeRide.ride_type || "Standard"} capitalize />
                        </div>

                        {/* Action buttons based on status */}
                        {rideStatus === "accepted" && (
                            <button onClick={startRide}
                                className="w-full bg-green-400 hover:bg-green-300 text-zinc-900 font-bold py-3 rounded-xl transition-all">
                                🚗 Passenger Picked Up — Start Ride
                            </button>
                        )}
                        {rideStatus === "in_progress" && !animateCar && (
                            <button onClick={completeRide}
                                className="w-full bg-amber-400 hover:bg-amber-300 text-zinc-900 font-bold py-3 rounded-xl transition-all">
                                🏁 Complete Ride
                            </button>
                        )}
                        {rideStatus === "in_progress" && animateCar && (
                            <div className="w-full bg-zinc-800 rounded-xl py-3 text-center text-zinc-400 text-sm flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                                Ride in progress — car animating on map…
                            </div>
                        )}
                        {rideStatus === "completed" && (
                            <div className="space-y-3">
                                <div className="bg-green-400/10 border border-green-400/30 rounded-xl p-4 text-center">
                                    <p className="text-green-400 text-lg font-bold">✅ Ride Complete!</p>
                                    <p className="text-zinc-400 text-sm mt-1">Fare: <span className="text-amber-400 font-bold">₹{activeRide.fare}</span> added to your earnings</p>
                                </div>
                                <button onClick={resetAfterRide}
                                    className="w-full bg-amber-400 hover:bg-amber-300 text-zinc-900 font-bold py-3 rounded-xl transition-all">
                                    Find Next Ride →
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── AVAILABLE RIDES FEED ── */}
            {!activeRide && (
                <div>
                    {!isOnline ? (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center">
                            <div className="text-5xl mb-3">🔴</div>
                            <p className="text-zinc-300 font-semibold text-lg">You are offline</p>
                            <p className="text-zinc-500 text-sm mt-1">Go online to see available ride requests</p>
                            <button onClick={toggleOnline} disabled={togglingOnline}
                                className="mt-5 bg-green-400 hover:bg-green-300 text-zinc-900 font-bold px-8 py-3 rounded-xl transition-all">
                                Go Online
                            </button>
                        </div>
                    ) : rides.length === 0 ? (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center">
                            <div className="text-5xl mb-3 animate-bounce">🔍</div>
                            <p className="text-zinc-300 font-semibold">Looking for rides…</p>
                            <p className="text-zinc-500 text-sm mt-1">New requests will appear here automatically</p>
                            <div className="flex justify-center gap-1 mt-4">
                                {[0, 1, 2].map(i => (
                                    <div key={i} className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                                        style={{ animationDelay: `${i * 200}ms` }} />
                                ))}
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-base font-bold text-white">Available Rides</h3>
                                <span className="text-xs text-zinc-500 bg-zinc-800 px-3 py-1 rounded-full">
                                    {rides.length} request{rides.length !== 1 ? "s" : ""}
                                </span>
                            </div>
                            <div className="space-y-3">
                                {rides.map(ride => (
                                    <RideCard
                                        key={ride.id}
                                        ride={ride}
                                        onAccept={() => acceptRide(ride.id)}
                                        accepting={accepting === ride.id}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Ride Card ──────────────────────────────────────────────────────────────────
function RideCard({ ride, onAccept, accepting }) {
    const dist = (ride.pickup_lat && ride.dropoff_lat)
        ? haversineKm(ride.pickup_lat, ride.pickup_lng, ride.dropoff_lat, ride.dropoff_lng).toFixed(1)
        : null;

    const ago = (() => {
        const secs = Math.floor((Date.now() - new Date(ride.created_at)) / 1000);
        if (secs < 60) return `${secs}s ago`;
        return `${Math.floor(secs / 60)}m ago`;
    })();

    return (
        <div className="bg-zinc-900 border border-zinc-800 hover:border-amber-400/40 rounded-2xl p-5 transition-all">
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize
            ${ride.ride_type === "premium" ? "bg-amber-400/20 text-amber-400"
                            : ride.ride_type === "xl" ? "bg-blue-400/20 text-blue-400"
                                : "bg-zinc-700 text-zinc-300"}`}>
                        {ride.ride_type || "Standard"}
                    </span>
                    <span className="text-zinc-600 text-xs">{ago}</span>
                </div>
                <span className="text-amber-400 font-bold text-lg">₹{ride.fare || "—"}</span>
            </div>

            <div className="space-y-2 mb-4">
                <div className="flex items-start gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                    <p className="text-sm text-zinc-300 leading-tight">{ride.pickup_address}</p>
                </div>
                <div className="border-l border-dashed border-zinc-700 ml-1 h-2.5" />
                <div className="flex items-start gap-2">
                    <div className="w-2 h-2 rounded-sm bg-zinc-400 mt-1.5 flex-shrink-0" />
                    <p className="text-sm text-zinc-300 leading-tight">{ride.dropoff_address}</p>
                </div>
            </div>

            <div className="flex items-center justify-between">
                {dist && (
                    <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-1 rounded-lg">📍 {dist} km</span>
                )}
                <button
                    onClick={onAccept}
                    disabled={accepting}
                    className="ml-auto bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-zinc-900 font-bold px-6 py-2 rounded-xl text-sm transition-all flex items-center gap-2"
                >
                    {accepting
                        ? <><div className="w-3.5 h-3.5 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin" /> Accepting…</>
                        : "✓ Accept Ride"}
                </button>
            </div>
        </div>
    );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
    const map = {
        accepted: ["bg-blue-400/10 text-blue-400 border-blue-400/30", "Driver assigned"],
        in_progress: ["bg-amber-400/10 text-amber-400 border-amber-400/30", "In progress"],
        completed: ["bg-green-400/10 text-green-400 border-green-400/30", "Completed"],
    };
    const [cls, label] = map[status] || ["bg-zinc-800 text-zinc-400", status];
    return (
        <span className={`text-xs font-semibold px-3 py-1 rounded-full border capitalize ${cls}`}>{label}</span>
    );
}

function StatBox({ label, value, highlight, capitalize }) {
    return (
        <div className={`rounded-xl p-3 text-center ${highlight ? "bg-amber-400/10 border border-amber-400/30" : "bg-zinc-800"}`}>
            <p className="text-xs text-zinc-500 mb-0.5">{label}</p>
            <p className={`text-sm font-bold ${highlight ? "text-amber-400" : "text-white"} ${capitalize ? "capitalize" : ""}`}>{value}</p>
        </div>
    );
}

function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}