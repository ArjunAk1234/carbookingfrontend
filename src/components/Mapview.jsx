// import { useEffect, useRef, useState } from "react";

// /**
//  * MapView — renders a Google Map with:
//  *  - Pickup marker (green)
//  *  - Dropoff marker (red)
//  *  - Directions route drawn between them
//  *
//  * Props:
//  *   apiKey       – your Google Maps API key
//  *   pickupAddr   – pickup address string  (optional)
//  *   dropoffAddr  – dropoff address string (optional)
//  *   onPickupChange(addr, lat, lng)  – called when user pins pickup on map
//  *   onDropoffChange(addr, lat, lng) – called when user pins dropoff on map
//  */
// export default function MapView({ apiKey, pickupAddr, dropoffAddr }) {
//     const mapRef = useRef(null);
//     const mapObj = useRef(null);   // google.maps.Map
//     const dirRenderer = useRef(null);  // DirectionsRenderer
//     const pickupMarker = useRef(null);
//     const dropoffMarker = useRef(null);
//     const [status, setStatus] = useState("loading"); // loading | ready | error

//     // ── 1. Load the Maps JS SDK once ──────────────────────────────────────────
//     useEffect(() => {
//         if (!apiKey) { setStatus("no_key"); return; }
//         if (window.google?.maps) { initMap(); return; }

//         const existing = document.getElementById("gmaps-script");
//         if (existing) { existing.addEventListener("load", initMap); return; }

//         const script = document.createElement("script");
//         script.id = "gmaps-script";
//         script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,directions`;
//         script.async = true;
//         script.defer = true;
//         script.onload = initMap;
//         script.onerror = () => setStatus("error");
//         document.head.appendChild(script);
//     }, [apiKey]);

//     // ── 2. Init the map ────────────────────────────────────────────────────────
//     const initMap = () => {
//         if (!mapRef.current || mapObj.current) return;
//         try {
//             mapObj.current = new window.google.maps.Map(mapRef.current, {
//                 center: { lat: 20.5937, lng: 78.9629 }, // India center
//                 zoom: 5,
//                 disableDefaultUI: false,
//                 zoomControl: true,
//                 mapTypeControl: false,
//                 streetViewControl: false,
//                 fullscreenControl: true,
//                 styles: darkMapStyles,
//             });

//             dirRenderer.current = new window.google.maps.DirectionsRenderer({
//                 suppressMarkers: true, // we draw our own markers
//                 polylineOptions: { strokeColor: "#fbbf24", strokeWeight: 5, strokeOpacity: 0.9 },
//             });
//             dirRenderer.current.setMap(mapObj.current);

//             setStatus("ready");
//         } catch (e) {
//             console.error("Map init failed:", e);
//             setStatus("error");
//         }
//     };

//     // ── 3. Draw route whenever addresses change ────────────────────────────────
//     useEffect(() => {
//         if (status !== "ready" || !pickupAddr || !dropoffAddr) return;
//         if (!window.google?.maps) return;

//         const geocoder = new window.google.maps.Geocoder();
//         const dirService = new window.google.maps.DirectionsService();

//         // Geocode both addresses then draw route
//         Promise.all([
//             geocodeAddress(geocoder, pickupAddr),
//             geocodeAddress(geocoder, dropoffAddr),
//         ]).then(([origin, destination]) => {
//             if (!origin || !destination) return;

//             // Place markers
//             placeMarker(pickupMarker, origin, mapObj.current, "pickup");
//             placeMarker(dropoffMarker, destination, mapObj.current, "dropoff");

//             // Draw directions
//             dirService.route(
//                 { origin, destination, travelMode: window.google.maps.TravelMode.DRIVING },
//                 (result, dirStatus) => {
//                     if (dirStatus === "OK") {
//                         dirRenderer.current.setDirections(result);
//                         // Fit map to route bounds
//                         const bounds = new window.google.maps.LatLngBounds();
//                         bounds.extend(origin);
//                         bounds.extend(destination);
//                         mapObj.current.fitBounds(bounds, { top: 60, right: 40, bottom: 40, left: 40 });
//                     }
//                 }
//             );
//         });
//     }, [status, pickupAddr, dropoffAddr]);

//     // ── 4. Clear route if addresses cleared ───────────────────────────────────
//     useEffect(() => {
//         if (!pickupAddr && pickupMarker.current) { pickupMarker.current.setMap(null); pickupMarker.current = null; }
//         if (!dropoffAddr && dropoffMarker.current) { dropoffMarker.current.setMap(null); dropoffMarker.current = null; }
//         if (!pickupAddr && !dropoffAddr && dirRenderer.current) dirRenderer.current.setDirections({ routes: [] });
//     }, [pickupAddr, dropoffAddr]);

//     // ── Render ─────────────────────────────────────────────────────────────────
//     return (
//         <div className="relative w-full h-full rounded-2xl overflow-hidden">
//             {/* Actual map canvas */}
//             <div ref={mapRef} className="w-full h-full" />

//             {/* Loading overlay */}
//             {status === "loading" && (
//                 <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-3">
//                     <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
//                     <p className="text-zinc-400 text-sm">Loading map…</p>
//                 </div>
//             )}

//             {/* No key */}
//             {status === "no_key" && (
//                 <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-2 p-6 text-center">
//                     <span className="text-4xl">🗺️</span>
//                     <p className="text-zinc-300 font-semibold">Google Maps API key missing</p>
//                     <p className="text-zinc-500 text-xs">Add <code className="bg-zinc-800 px-1 py-0.5 rounded text-amber-400">VITE_GOOGLE_MAPS_KEY</code> to your <code className="bg-zinc-800 px-1 py-0.5 rounded text-amber-400">.env</code> file</p>
//                 </div>
//             )}

//             {/* Error */}
//             {status === "error" && (
//                 <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-2 p-6 text-center">
//                     <span className="text-4xl">⚠️</span>
//                     <p className="text-zinc-300 font-semibold">Map failed to load</p>
//                     <p className="text-zinc-500 text-xs">Check your API key and make sure Maps JavaScript API + Directions API are enabled in Google Cloud Console</p>
//                 </div>
//             )}

//             {/* Route info badge */}
//             {status === "ready" && pickupAddr && dropoffAddr && (
//                 <div className="absolute bottom-3 left-3 right-3 bg-zinc-900/90 backdrop-blur border border-zinc-700 rounded-xl px-4 py-2.5 flex items-center gap-2">
//                     <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
//                     <p className="text-zinc-300 text-xs truncate">
//                         <span className="text-amber-400 font-semibold">{pickupAddr}</span>
//                         <span className="text-zinc-500 mx-1">→</span>
//                         <span>{dropoffAddr}</span>
//                     </p>
//                 </div>
//             )}
//         </div>
//     );
// }

// // ── Helpers ───────────────────────────────────────────────────────────────────
// function geocodeAddress(geocoder, address) {
//     return new Promise((resolve) => {
//         geocoder.geocode({ address }, (results, status) => {
//             if (status === "OK" && results[0]) resolve(results[0].geometry.location);
//             else resolve(null);
//         });
//     });
// }

// function placeMarker(markerRef, position, map, type) {
//     if (markerRef.current) markerRef.current.setMap(null);
//     markerRef.current = new window.google.maps.Marker({
//         position,
//         map,
//         icon: {
//             path: window.google.maps.SymbolPath.CIRCLE,
//             scale: type === "pickup" ? 10 : 9,
//             fillColor: type === "pickup" ? "#fbbf24" : "#ef4444",
//             fillOpacity: 1,
//             strokeColor: "#fff",
//             strokeWeight: 2.5,
//         },
//         title: type === "pickup" ? "Pickup" : "Dropoff",
//     });
// }

// // ── Dark map theme ─────────────────────────────────────────────────────────────
// const darkMapStyles = [
//     { elementType: "geometry", stylers: [{ color: "#1a1a2e" }] },
//     { elementType: "labels.text.fill", stylers: [{ color: "#8a8a9a" }] },
//     { elementType: "labels.text.stroke", stylers: [{ color: "#1a1a2e" }] },
//     { featureType: "road", elementType: "geometry", stylers: [{ color: "#2d2d44" }] },
//     { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1a1a2e" }] },
//     { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3d3d5c" }] },
//     { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1a1a2e" }] },
//     { featureType: "water", elementType: "geometry", stylers: [{ color: "#0d1117" }] },
//     { featureType: "poi", elementType: "geometry", stylers: [{ color: "#1e1e30" }] },
//     { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1a2e1a" }] },
//     { featureType: "transit", elementType: "geometry", stylers: [{ color: "#1e1e30" }] },
//     { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#333355" }] },
//     { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#1a1a2e" }] },
// ];


import { useEffect, useRef, useState, useCallback } from "react";

/**
 * MapView
 * Props:
 *   apiKey        – Google Maps API key
 *   pickupAddr    – pickup address string
 *   dropoffAddr   – dropoff address string
 *   animateCar    – boolean: when true, animates a car icon along the route over 20 seconds
 *   onAnimationEnd – called when car reaches destination
 */
export default function MapView({ apiKey, pickupAddr, dropoffAddr, animateCar = false, onAnimationEnd }) {
    const mapRef = useRef(null);
    const mapObj = useRef(null);
    const dirRenderer = useRef(null);
    const pickupMarker = useRef(null);
    const dropoffMarker = useRef(null);
    const carMarker = useRef(null);
    const animFrame = useRef(null);
    const routePath = useRef([]);   // array of LatLng points from directions result

    const [mapStatus, setMapStatus] = useState("loading"); // loading | ready | no_key | error

    // ── Load SDK ────────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!apiKey) { setMapStatus("no_key"); return; }

        const tryInit = () => { if (window.google?.maps) { initMap(); return true; } return false; };
        if (tryInit()) return;

        const existing = document.getElementById("gmaps-script");
        if (existing) {
            const interval = setInterval(() => { if (tryInit()) clearInterval(interval); }, 200);
            return () => clearInterval(interval);
        }

        const script = document.createElement("script");
        script.id = "gmaps-script";
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
        script.async = true;
        script.defer = true;
        script.onload = () => initMap();
        script.onerror = () => setMapStatus("error");
        document.head.appendChild(script);
    }, [apiKey]);

    // ── Init map ────────────────────────────────────────────────────────────────
    const initMap = useCallback(() => {
        if (!mapRef.current || mapObj.current) return;
        try {
            mapObj.current = new window.google.maps.Map(mapRef.current, {
                center: { lat: 20.5937, lng: 78.9629 },
                zoom: 5,
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: true,
                zoomControl: true,
                styles: darkMapStyles,
            });
            dirRenderer.current = new window.google.maps.DirectionsRenderer({
                suppressMarkers: true,
                polylineOptions: { strokeColor: "#fbbf24", strokeWeight: 5, strokeOpacity: 0.85 },
            });
            dirRenderer.current.setMap(mapObj.current);
            setMapStatus("ready");
        } catch (e) {
            console.error("Map init error:", e);
            setMapStatus("error");
        }
    }, []);

    // ── Draw route whenever addresses change ────────────────────────────────────
    useEffect(() => {
        if (mapStatus !== "ready" || !pickupAddr || !dropoffAddr) return;
        if (!window.google?.maps) return;

        const geocoder = new window.google.maps.Geocoder();
        const dirService = new window.google.maps.DirectionsService();

        Promise.all([
            geocodeAddr(geocoder, pickupAddr),
            geocodeAddr(geocoder, dropoffAddr),
        ]).then(([origin, dest]) => {
            if (!origin || !dest) return;

            placeMarker(pickupMarker, origin, mapObj.current, "pickup");
            placeMarker(dropoffMarker, dest, mapObj.current, "dropoff");

            dirService.route(
                { origin, destination: dest, travelMode: window.google.maps.TravelMode.DRIVING },
                (result, status) => {
                    if (status !== "OK") return;
                    dirRenderer.current.setDirections(result);

                    // Extract all points from the route for animation
                    const points = [];
                    result.routes[0].legs.forEach(leg =>
                        leg.steps.forEach(step =>
                            step.path.forEach(pt => points.push(pt))
                        )
                    );
                    routePath.current = points;

                    const bounds = new window.google.maps.LatLngBounds();
                    bounds.extend(origin);
                    bounds.extend(dest);
                    mapObj.current.fitBounds(bounds, { top: 60, right: 40, bottom: 60, left: 40 });
                }
            );
        });
    }, [mapStatus, pickupAddr, dropoffAddr]);

    // ── Car animation ───────────────────────────────────────────────────────────
    useEffect(() => {
        if (!animateCar || mapStatus !== "ready") return;
        if (routePath.current.length < 2) {
            // Route not loaded yet — wait then retry
            const t = setTimeout(() => {
                if (routePath.current.length >= 2) startCarAnimation();
            }, 2000);
            return () => clearTimeout(t);
        }
        startCarAnimation();
        return () => cancelAnimationFrame(animFrame.current);
    }, [animateCar, mapStatus]);

    const startCarAnimation = () => {
        const points = routePath.current;
        if (points.length < 2) return;

        const DURATION_MS = 20000; // 20 seconds total
        const startTime = performance.now();

        // Create car marker at start
        if (carMarker.current) carMarker.current.setMap(null);
        carMarker.current = new window.google.maps.Marker({
            position: points[0],
            map: mapObj.current,
            icon: {
                url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="18" fill="#fbbf24"/>
            <text x="18" y="24" text-anchor="middle" font-size="18">🚗</text>
          </svg>`),
                scaledSize: new window.google.maps.Size(36, 36),
                anchor: new window.google.maps.Point(18, 18),
            },
            zIndex: 10,
        });

        const animate = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / DURATION_MS, 1);

            // Map progress to a point index along the path
            const idx = Math.floor(progress * (points.length - 1));
            const pos = points[Math.min(idx, points.length - 1)];
            carMarker.current.setPosition(pos);

            // Smoothly pan map to follow car
            if (progress > 0.05 && progress < 0.95) {
                mapObj.current.panTo(pos);
            }

            if (progress < 1) {
                animFrame.current = requestAnimationFrame(animate);
            } else {
                // Animation complete
                carMarker.current.setPosition(points[points.length - 1]);
                if (onAnimationEnd) onAnimationEnd();
            }
        };

        animFrame.current = requestAnimationFrame(animate);
    };

    // Cleanup car on unmount
    useEffect(() => () => {
        cancelAnimationFrame(animFrame.current);
        if (carMarker.current) carMarker.current.setMap(null);
    }, []);

    return (
        <div className="relative w-full h-full rounded-2xl overflow-hidden">
            <div ref={mapRef} className="w-full h-full" />

            {mapStatus === "loading" && (
                <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-3">
                    <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                    <p className="text-zinc-400 text-sm">Loading map…</p>
                </div>
            )}

            {mapStatus === "no_key" && (
                <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-2 p-6 text-center">
                    <span className="text-4xl">🗺️</span>
                    <p className="text-zinc-300 font-semibold">Google Maps API key missing</p>
                    <p className="text-zinc-500 text-xs">Add <code className="bg-zinc-800 px-1 py-0.5 rounded text-amber-400">VITE_GOOGLE_MAPS_KEY</code> to your <code className="bg-zinc-800 px-1 py-0.5 rounded text-amber-400">.env</code> file</p>
                </div>
            )}

            {mapStatus === "error" && (
                <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-2 p-6 text-center">
                    <span className="text-4xl">⚠️</span>
                    <p className="text-zinc-300 font-semibold">Map failed to load</p>
                    <p className="text-zinc-500 text-xs">Enable Maps JavaScript API + Directions API in Google Cloud Console</p>
                </div>
            )}

            {mapStatus === "ready" && pickupAddr && dropoffAddr && !animateCar && (
                <div className="absolute bottom-3 left-3 right-3 bg-zinc-900/90 backdrop-blur border border-zinc-700 rounded-xl px-4 py-2.5 flex items-center gap-2 pointer-events-none">
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
                    <p className="text-zinc-300 text-xs truncate">
                        <span className="text-amber-400 font-semibold">{pickupAddr}</span>
                        <span className="text-zinc-500 mx-1">→</span>
                        <span>{dropoffAddr}</span>
                    </p>
                </div>
            )}

            {animateCar && (
                <div className="absolute bottom-3 left-3 right-3 bg-zinc-900/90 backdrop-blur border border-amber-400/30 rounded-xl px-4 py-2.5 flex items-center gap-2 pointer-events-none">
                    <span className="text-amber-400 text-sm animate-pulse">🚗</span>
                    <p className="text-amber-400 text-xs font-semibold">Driver en route — 20s simulation</p>
                </div>
            )}
        </div>
    );
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function geocodeAddr(geocoder, address) {
    return new Promise((resolve) => {
        geocoder.geocode({ address }, (results, status) => {
            resolve(status === "OK" && results[0] ? results[0].geometry.location : null);
        });
    });
}

function placeMarker(ref, position, map, type) {
    if (ref.current) ref.current.setMap(null);
    ref.current = new window.google.maps.Marker({
        position, map,
        icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: type === "pickup" ? 10 : 9,
            fillColor: type === "pickup" ? "#fbbf24" : "#ef4444",
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 2.5,
        },
        title: type === "pickup" ? "📍 Pickup" : "🏁 Dropoff",
    });
}

const darkMapStyles = [
    { elementType: "geometry", stylers: [{ color: "#1a1a2e" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#8a8a9a" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#1a1a2e" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#2d2d44" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1a1a2e" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3d3d5c" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1a1a2e" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#0d1117" }] },
    { featureType: "poi", elementType: "geometry", stylers: [{ color: "#1e1e30" }] },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1a2e1a" }] },
    { featureType: "transit", elementType: "geometry", stylers: [{ color: "#1e1e30" }] },
    { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#333355" }] },
    { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#1a1a2e" }] },
];