import { useState } from "react";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/HomePage";
import RideTrackingPage from "./pages/RideTrackingPage";
import RideHistoryPage from "./pages/RideHistoryPage";
import ProfilePage from "./pages/ProfilePage";
import DriverDashboard from "./pages/Driverdashboard";
import Navbar from "./components/Navbar";

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [page, setPage] = useState("home");
  const [activeRide, setActiveRide] = useState(null);

  const handleLogin = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("token", authToken);
    setPage("home");
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("token");
    setPage("home");
  };

  const handleRideBooked = (ride) => {
    setActiveRide(ride);
    setPage("tracking");
  };

  if (!token) return <AuthPage onLogin={handleLogin} />;

  const isDriver = user?.role === "driver";

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans">
      <Navbar user={user} page={page} setPage={setPage} onLogout={handleLogout} isDriver={isDriver} />
      <main className="pt-16">

        {/* ── DRIVER VIEWS ── */}
        {isDriver && page === "home" && <DriverDashboard token={token} user={user} />}
        {isDriver && page === "history" && <RideHistoryPage token={token} />}
        {isDriver && page === "profile" && <ProfilePage token={token} user={user} setUser={setUser} />}

        {/* ── RIDER VIEWS ── */}
        {!isDriver && page === "home" && <HomePage token={token} user={user} onRideBooked={handleRideBooked} />}
        {!isDriver && page === "tracking" && <RideTrackingPage ride={activeRide} token={token} setPage={setPage} />}
        {!isDriver && page === "history" && <RideHistoryPage token={token} />}
        {!isDriver && page === "profile" && <ProfilePage token={token} user={user} setUser={setUser} />}

      </main>
    </div>
  );
}