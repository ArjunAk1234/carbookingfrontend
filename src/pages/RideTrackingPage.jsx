


import { useState, useEffect } from "react";
import MapView from "../components/Mapview";

const STATUS_STEPS = [
    { key: "searching", label: "Finding driver", icon: "🔍", desc: "Looking for nearby drivers…" },
    { key: "accepted", label: "Driver assigned", icon: "✅", desc: "Your driver is on the way!" },
    { key: "in_progress", label: "Ride in progress", icon: "🚗", desc: "Enjoy your ride!" },
    { key: "completed", label: "Arrived", icon: "🏁", desc: "You've reached your destination." },
];

// Reads port from .env — set VITE_API_URL=http://localhost:5002/api in your .env file
const API = import.meta.env.VITE_API_URL || "http://localhost:5002/api";
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || "";

export default function RideTrackingPage({ ride, token, setPage }) {
    const [rideData, setRideData] = useState(ride || {});
    const [status, setStatus] = useState(ride?.status || "searching");
    const [elapsed, setElapsed] = useState(0);

    // ── Poll ride status every 4 seconds ──────────────────────────────────────
    useEffect(() => {
        if (!ride?.id) return;

        const poll = setInterval(async () => {
            try {
                const res = await fetch(`${API}/rides/${ride.id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) return; // silently skip on error, don't spam console
                const data = await res.json();
                if (data.ride) {
                    setRideData(data.ride);
                    setStatus(data.ride.status);
                    if (data.ride.status === "completed") clearInterval(poll);
                }
            } catch {
                // network hiccup — just wait for next tick
            }
        }, 4000);

        return () => clearInterval(poll);
    }, [ride?.id, token]);

    // ── Elapsed timer ──────────────────────────────────────────────────────────
    useEffect(() => {
        const t = setInterval(() => setElapsed((e) => e + 1), 1000);
        return () => clearInterval(t);
    }, []);

    const currentStepIdx = STATUS_STEPS.findIndex((s) => s.key === status);
    const currentStep = STATUS_STEPS[Math.max(currentStepIdx, 0)];
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

    // Driver info — from mock fields or real driver object
    const driverName = rideData.driver?.name || rideData.mock_driver_name || null;
    const driverPhone = rideData.driver?.phone || rideData.mock_driver_phone || null;
    const driverVehicle = rideData.mock_driver_vehicle || "Swift Dzire · TN 01 AB 1234";
    const driverRating = rideData.driver?.rating || rideData.mock_driver_rating || 4.9;

    const cancelRide = async () => {
        if (!confirm("Cancel this ride?")) return;
        try {
            await fetch(`${API}/rides/${ride?.id}/cancel`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
            });
            setPage("home");
        } catch { }
    };

    const triggerSOS = async () => {
        if (!confirm("Send emergency SOS alert?")) return;
        try {
            await fetch(`${API}/sos/trigger`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ rideId: ride?.id, lat: 13.0827, lng: 80.2707 }),
            });
            alert("SOS triggered. Emergency contacts notified.");
        } catch { alert("SOS failed. Please call 112."); }
    };

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">

            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <div>
                    <h2 className="text-2xl font-bold text-white">Live Tracking</h2>
                    <p className="text-zinc-500 text-sm font-mono">
                        #{(rideData.id || ride?.id || "").slice(0, 8).toUpperCase()}
                    </p>
                </div>
                <div className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-center">
                    <p className="text-xs text-zinc-500">Elapsed</p>
                    <p className="text-lg font-mono font-bold text-amber-400">{fmt(elapsed)}</p>
                </div>
            </div>

            {/* Map */}
            <div className="rounded-2xl h-56 overflow-hidden mb-5 relative border border-zinc-800">
                <MapView
                    apiKey={MAPS_KEY}
                    pickupAddr={rideData.pickup_address || ride?.pickup_address}
                    dropoffAddr={rideData.dropoff_address || ride?.dropoff_address}
                    animateCar={status === "in_progress"}
                />
                {status !== "completed" && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 z-10 shadow-lg">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE
                    </div>
                )}
                <div className="absolute top-3 left-3 bg-zinc-900/90 backdrop-blur border border-zinc-700 text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 z-10">
                    <span>{currentStep.icon}</span>
                    <span>{currentStep.label}</span>
                </div>
            </div>

            {/* Status stepper */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-4">
                <div className="flex justify-between items-start">
                    {STATUS_STEPS.map((step, idx) => (
                        <div key={step.key} className="flex flex-col items-center flex-1 relative">
                            {idx < STATUS_STEPS.length - 1 && (
                                <div className={`absolute top-4 h-0.5 -translate-y-1/2 z-0 ${idx < currentStepIdx ? "bg-amber-400" : "bg-zinc-700"}`}
                                    style={{ left: "50%", width: "100%" }} />
                            )}
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm z-10 transition-all
                ${idx < currentStepIdx ? "bg-amber-400 text-zinc-900"
                                    : idx === currentStepIdx ? "bg-amber-400 text-zinc-900 ring-4 ring-amber-400/30"
                                        : "bg-zinc-800 text-zinc-600"}`}>
                                {idx < currentStepIdx ? "✓" : step.icon}
                            </div>
                            <p className={`text-xs mt-1.5 text-center leading-tight ${idx === currentStepIdx ? "text-amber-400 font-semibold" : "text-zinc-500"}`}>
                                {step.label}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Driver card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-zinc-700 rounded-full flex items-center justify-center text-2xl flex-shrink-0">
                        {status === "searching" ? "🔍" : "👨‍✈️"}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold">
                            {status === "searching"
                                ? "Finding your driver…"
                                : driverName || "Ravi Kumar"}
                        </p>
                        <p className="text-zinc-500 text-sm truncate">
                            {status === "searching"
                                ? "Usually takes under 30 seconds"
                                : driverVehicle}
                        </p>
                        {driverPhone && status !== "searching" && (
                            <p className="text-zinc-600 text-xs mt-0.5">{driverPhone}</p>
                        )}
                    </div>
                    {status !== "searching" && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                            <span className="text-amber-400 text-sm">★</span>
                            <span className="text-white font-semibold text-sm">{driverRating}</span>
                        </div>
                    )}
                </div>

                {/* Searching animation */}
                {status === "searching" && (
                    <div className="mt-4 pt-4 border-t border-zinc-800">
                        <div className="flex items-center gap-3">
                            <div className="flex gap-1">
                                {[0, 1, 2].map(i => (
                                    <div key={i} className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                                        style={{ animationDelay: `${i * 150}ms` }} />
                                ))}
                            </div>
                            <p className="text-zinc-500 text-sm">Connecting you to a nearby driver</p>
                        </div>
                    </div>
                )}

                {status !== "searching" && (
                    <div className="mt-4 pt-4 border-t border-zinc-800 grid grid-cols-3 gap-3 text-center">
                        <div>
                            <p className="text-xs text-zinc-500">ETA</p>
                            <p className="text-white font-bold">{status === "in_progress" ? "—" : "3 min"}</p>
                        </div>
                        <div>
                            <p className="text-xs text-zinc-500">Fare</p>
                            <p className="text-amber-400 font-bold">₹{rideData.fare || ride?.fare}</p>
                        </div>
                        <div>
                            <p className="text-xs text-zinc-500">Type</p>
                            <p className="text-white font-bold capitalize">{rideData.ride_type || ride?.ride_type || "Standard"}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Route */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mb-4">
                <div className="flex items-start gap-3 mb-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 mt-1 flex-shrink-0" />
                    <p className="text-sm text-zinc-300">{rideData.pickup_address || ride?.pickup_address}</p>
                </div>
                <div className="border-l border-dashed border-zinc-700 ml-1 h-3" />
                <div className="flex items-start gap-3">
                    <div className="w-2.5 h-2.5 rounded-sm bg-zinc-400 mt-1 flex-shrink-0" />
                    <p className="text-sm text-zinc-300">{rideData.dropoff_address || ride?.dropoff_address}</p>
                </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
                {status === "completed" ? (
                    <button onClick={() => setPage("home")}
                        className="flex-1 bg-amber-400 hover:bg-amber-300 text-zinc-900 font-bold py-3 rounded-xl transition-all">
                        Book Another Ride
                    </button>
                ) : (
                    <>
                        <button onClick={cancelRide}
                            className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-3 rounded-xl transition-all border border-zinc-700">
                            Cancel Ride
                        </button>
                        <button onClick={triggerSOS}
                            className="bg-red-500 hover:bg-red-400 text-white font-bold py-3 px-6 rounded-xl transition-all flex items-center gap-2">
                            🚨 SOS
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}