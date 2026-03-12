import { useState, useEffect } from "react";

const API = "http://localhost:5002/api";

const STATUS_COLORS = {
    completed: "text-green-400 bg-green-400/10",
    cancelled: "text-red-400 bg-red-400/10",
    in_progress: "text-amber-400 bg-amber-400/10",
    searching: "text-blue-400 bg-blue-400/10",
    accepted: "text-blue-400 bg-blue-400/10",
};

export default function RideHistoryPage({ token }) {
    const [rides, setRides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [ratingRide, setRatingRide] = useState(null);
    const [rating, setRating] = useState(5);
    const [review, setReview] = useState("");
    const [ratingLoading, setRatingLoading] = useState(false);

    useEffect(() => {
        fetch(`${API}/rides/history`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then((r) => r.json())
            .then((d) => setRides(d.rides || []))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, [token]);

    const submitRating = async () => {
        setRatingLoading(true);
        try {
            await fetch(`${API}/ratings`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ ride_id: ratingRide, rating, review }),
            });
            setRatingRide(null);
            setRating(5);
            setReview("");
        } catch { }
        setRatingLoading(false);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-zinc-500 animate-pulse">Loading ride history…</div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <h2 className="text-2xl font-bold text-white mb-1">Ride History</h2>
            <p className="text-zinc-500 text-sm mb-6">{rides.length} total rides</p>

            {rides.length === 0 ? (
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center">
                    <div className="text-5xl mb-3">🚗</div>
                    <p className="text-zinc-400 font-medium">No rides yet</p>
                    <p className="text-zinc-600 text-sm mt-1">Your ride history will appear here</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {rides.map((ride) => (
                        <div
                            key={ride.id}
                            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 hover:border-zinc-700 transition-all"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <p className="text-white font-semibold text-sm">
                                        {new Date(ride.created_at).toLocaleDateString("en-US", {
                                            weekday: "short", month: "short", day: "numeric",
                                        })}
                                    </p>
                                    <p className="text-zinc-500 text-xs">
                                        {new Date(ride.created_at).toLocaleTimeString("en-US", {
                                            hour: "2-digit", minute: "2-digit",
                                        })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${STATUS_COLORS[ride.status] || "text-zinc-400 bg-zinc-800"}`}>
                                        {ride.status}
                                    </span>
                                    <span className="text-amber-400 font-bold">${ride.fare || "—"}</span>
                                </div>
                            </div>

                            <div className="space-y-2 mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                                    <p className="text-zinc-300 text-sm truncate">{ride.pickup_address}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-sm bg-zinc-500 flex-shrink-0" />
                                    <p className="text-zinc-300 text-sm truncate">{ride.dropoff_address}</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-zinc-500 capitalize bg-zinc-800 px-2 py-1 rounded-lg">
                                        {ride.ride_type || "standard"}
                                    </span>
                                    <span className={`text-xs capitalize ${ride.payment_status === "paid" ? "text-green-400" : "text-zinc-500"}`}>
                                        {ride.payment_status === "paid" ? "✓ Paid" : ride.payment_status || "pending"}
                                    </span>
                                </div>

                                {ride.status === "completed" && (
                                    <button
                                        onClick={() => setRatingRide(ride.id)}
                                        className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                                    >
                                        ★ Rate Driver
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Rating modal */}
            {ratingRide && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-full max-w-sm">
                        <h3 className="text-lg font-bold text-white mb-1">Rate your driver</h3>
                        <p className="text-zinc-500 text-sm mb-5">How was your experience?</p>

                        {/* Stars */}
                        <div className="flex gap-2 justify-center mb-5">
                            {[1, 2, 3, 4, 5].map((s) => (
                                <button
                                    key={s}
                                    onClick={() => setRating(s)}
                                    className={`text-3xl transition-transform hover:scale-110 ${s <= rating ? "text-amber-400" : "text-zinc-700"}`}
                                >
                                    ★
                                </button>
                            ))}
                        </div>

                        <textarea
                            value={review}
                            onChange={(e) => setReview(e.target.value)}
                            placeholder="Leave a comment (optional)"
                            rows={3}
                            className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-3 text-sm placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition-all mb-4 resize-none"
                        />

                        <div className="flex gap-3">
                            <button
                                onClick={() => setRatingRide(null)}
                                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-2.5 rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={submitRating}
                                disabled={ratingLoading}
                                className="flex-1 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-900 font-bold py-2.5 rounded-xl transition-all"
                            >
                                {ratingLoading ? "Submitting…" : "Submit"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}