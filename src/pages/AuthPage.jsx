import { useState } from "react";

const API = "http://localhost:5002/api";

export default function AuthPage({ onLogin }) {
    const [mode, setMode] = useState("login"); // login | register
    const [role, setRole] = useState("rider");
    const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) =>
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
            const body =
                mode === "login"
                    ? { email: form.email, password: form.password }
                    : { ...form, role };

            const res = await fetch(`${API}${endpoint}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Something went wrong");
            onLogin(data.user, data.token);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-950 flex">
            {/* Left panel */}
            <div className="hidden lg:flex flex-col justify-between w-1/2 bg-amber-400 p-12">
                <div className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-zinc-900 rounded-lg flex items-center justify-center">
                        <span className="text-amber-400 font-black">U</span>
                    </div>
                    <span className="font-bold text-zinc-900 text-xl">UberClone</span>
                </div>
                <div>
                    <h1 className="text-zinc-900 text-5xl font-black leading-tight mb-4">
                        Your ride,<br />on demand.
                    </h1>
                    <p className="text-zinc-800 text-lg">
                        Fast, safe, and affordable rides at your fingertips.
                    </p>
                </div>
                <div className="flex gap-4">
                    {["🚗 Fast Pickup", "💳 Easy Pay", "⭐ Rated Drivers"].map((t) => (
                        <div key={t} className="bg-amber-300 rounded-xl px-3 py-2 text-sm font-semibold text-zinc-900">
                            {t}
                        </div>
                    ))}
                </div>
            </div>

            {/* Right panel */}
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-md">
                    {/* Mobile logo */}
                    <div className="flex items-center gap-2 mb-8 lg:hidden">
                        <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center">
                            <span className="text-zinc-900 font-black text-sm">U</span>
                        </div>
                        <span className="font-bold text-white text-lg">UberClone</span>
                    </div>

                    <h2 className="text-2xl font-bold text-white mb-1">
                        {mode === "login" ? "Welcome back" : "Create account"}
                    </h2>
                    <p className="text-zinc-500 text-sm mb-8">
                        {mode === "login"
                            ? "Sign in to continue riding"
                            : "Join thousands of riders today"}
                    </p>

                    {/* Role toggle (register only) */}
                    {mode === "register" && (
                        <div className="flex gap-2 mb-6 bg-zinc-900 p-1 rounded-xl">
                            {["rider", "driver"].map((r) => (
                                <button
                                    key={r}
                                    onClick={() => setRole(r)}
                                    className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition-all
                    ${role === r ? "bg-amber-400 text-zinc-900" : "text-zinc-400 hover:text-white"}`}
                                >
                                    {r === "rider" ? "🧍 Rider" : "🚗 Driver"}
                                </button>
                            ))}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === "register" && (
                            <InputField
                                label="Full Name"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="John Doe"
                            />
                        )}
                        <InputField
                            label="Email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                        />
                        <InputField
                            label="Password"
                            name="password"
                            type="password"
                            value={form.password}
                            onChange={handleChange}
                            placeholder="••••••••"
                        />
                        {mode === "register" && (
                            <InputField
                                label="Phone (optional)"
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                placeholder="+1 555 000 0000"
                            />
                        )}

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-900 font-bold py-3 rounded-xl transition-all"
                        >
                            {loading ? "Please wait…" : mode === "login" ? "Sign In" : "Create Account"}
                        </button>
                    </form>

                    <p className="text-center text-zinc-500 text-sm mt-6">
                        {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                        <button
                            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                            className="text-amber-400 hover:text-amber-300 font-semibold"
                        >
                            {mode === "login" ? "Sign up" : "Sign in"}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}

function InputField({ label, name, type = "text", value, onChange, placeholder }) {
    return (
        <div>
            <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
                {label}
            </label>
            <input
                type={type}
                name={name}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required
                className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl px-4 py-3 text-sm
          placeholder-zinc-600 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30 transition-all"
            />
        </div>
    );
}