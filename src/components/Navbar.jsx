// export default function Navbar({ user, page, setPage, onLogout }) {
//     const navItems = [
//         { id: "home", label: "Book", icon: "🚗" },
//         { id: "history", label: "Rides", icon: "📋" },
//         { id: "profile", label: "Profile", icon: "👤" },
//     ];

//     return (
//         <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-900/95 backdrop-blur border-b border-zinc-800">
//             <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
//                 {/* Logo */}
//                 <button
//                     onClick={() => setPage("home")}
//                     className="flex items-center gap-2 group"
//                 >
//                     <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center">
//                         <span className="text-zinc-900 font-black text-sm">U</span>
//                     </div>
//                     <span className="font-bold text-white tracking-tight text-lg">
//                         UberClone
//                     </span>
//                 </button>

//                 {/* Nav Links */}
//                 <div className="flex items-center gap-1">
//                     {navItems.map((item) => (
//                         <button
//                             key={item.id}
//                             onClick={() => setPage(item.id)}
//                             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5
//                 ${page === item.id
//                                     ? "bg-amber-400 text-zinc-900"
//                                     : "text-zinc-400 hover:text-white hover:bg-zinc-800"
//                                 }`}
//                         >
//                             <span>{item.icon}</span>
//                             <span className="hidden sm:inline">{item.label}</span>
//                         </button>
//                     ))}
//                     <button
//                         onClick={onLogout}
//                         className="ml-2 px-3 py-2 rounded-lg text-sm text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-all"
//                     >
//                         Sign out
//                     </button>
//                 </div>
//             </div>
//         </nav>
//     );
// }

export default function Navbar({ user, page, setPage, onLogout, isDriver }) {
    const navItems = isDriver
        ? [
            { id: "home", label: "Dashboard", icon: "🚗" },
            { id: "history", label: "My Rides", icon: "📋" },
            { id: "profile", label: "Profile", icon: "👤" },
        ]
        : [
            { id: "home", label: "Book", icon: "🚗" },
            { id: "tracking", label: "Track", icon: "📍" },
            { id: "history", label: "Rides", icon: "📋" },
            { id: "profile", label: "Profile", icon: "👤" },
        ];

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-900/95 backdrop-blur border-b border-zinc-800">
            <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
                <button onClick={() => setPage("home")} className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center">
                        <span className="text-zinc-900 font-black text-sm">U</span>
                    </div>
                    <span className="font-bold text-white tracking-tight text-lg">UberClone</span>
                    {isDriver && (
                        <span className="ml-1 text-xs bg-green-400/20 text-green-400 border border-green-400/30 px-2 py-0.5 rounded-full font-semibold">
                            Driver
                        </span>
                    )}
                </button>

                <div className="flex items-center gap-1">
                    {navItems.map(item => (
                        <button
                            key={item.id}
                            onClick={() => setPage(item.id)}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5
                ${page === item.id
                                    ? "bg-amber-400 text-zinc-900"
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                                }`}
                        >
                            <span>{item.icon}</span>
                            <span className="hidden sm:inline">{item.label}</span>
                        </button>
                    ))}
                    <button
                        onClick={onLogout}
                        className="ml-2 px-3 py-2 rounded-lg text-sm text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-all"
                    >
                        Sign out
                    </button>
                </div>
            </div>
        </nav>
    );
}