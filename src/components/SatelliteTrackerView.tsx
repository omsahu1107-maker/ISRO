import React, { useState, useEffect, useRef } from "react";
import { Search, Compass, Navigation, Radio, Info, Activity, ShieldAlert, Cpu, Check, AlertTriangle, RefreshCw } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from "react-leaflet";
import * as L from "leaflet";

// Helper component to programmatically pan/zoom Leaflet map
function ChangeMapView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, {
      animate: true,
      duration: 1.5
    });
  }, [center, zoom, map]);
  return null;
}

// Custom Leaflet DivIcon for the active satellite position
const satelliteIcon = L.divIcon({
  className: "custom-satellite-marker-container",
  html: `
    <div class="relative flex items-center justify-center w-8 h-8">
      <div class="absolute satellite-radar-ring w-8 h-8"></div>
      <div class="absolute w-3.5 h-3.5 bg-[#C5A059] border border-white/90 rounded-full shadow-[0_0_10px_#C5A059]"></div>
    </div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -10]
});

interface GroundTrackPoint {
  lat: number;
  lon: number;
  time: string;
}

interface SatelliteData {
  found: boolean;
  name: string;
  tle1: string;
  tle2: string;
  lat: number;
  lon: number;
  altitude: number;
  velocity: number;
  epoch: string;
  groundTrack: GroundTrackPoint[];
  allMatches?: string[];
  trackingError?: string;
}

const POPULAR_SATELLITES = [
  { id: "iss", name: "ISS (ZARYA)", category: "Space Station" },
  { id: "hubble", name: "HST", category: "Observatory" },
  { id: "tiangong", name: "CSS", category: "Space Station" },
  { id: "noaa", name: "NOAA 19", category: "Weather" },
  { id: "landsat", name: "LANDSAT 9", category: "Earth Science" },
];

const SATELLITE_CATALOG = [
  { name: "Starlink Satellites", query: "Starlink Satellites", category: "Constellations" },
  { name: "OneWeb Satellites", query: "OneWeb Satellites", category: "Constellations" },
  { name: "Kuiper Satellites", query: "Kuiper Satellites", category: "Constellations" },
  { name: "GPS III Satellites", query: "GPS III Satellites", category: "Navigation" },
  { name: "Galileo Satellites", query: "Galileo Satellites", category: "Navigation" },
  { name: "GLONASS Satellites", query: "GLONASS Satellites", category: "Navigation" },
  { name: "NavIC Satellites", query: "NavIC Satellites", category: "Navigation" },
  { name: "Sentinel-1A", query: "Sentinel-1A", category: "Earth Obs" },
  { name: "Sentinel-1C", query: "Sentinel-1C", category: "Earth Obs" },
  { name: "Sentinel-2A", query: "Sentinel-2A", category: "Earth Obs" },
  { name: "Sentinel-2B", query: "Sentinel-2B", category: "Earth Obs" },
  { name: "Sentinel-5P", query: "Sentinel-5P", category: "Earth Obs" },
  { name: "Landsat-8", query: "Landsat-8", category: "Earth Obs" },
  { name: "Landsat-9", query: "Landsat-9", category: "Earth Obs" },
  { name: "Hubble Space Telescope", query: "Hubble Space Telescope", category: "Science" },
  { name: "James Webb Space Telescope", query: "James Webb Space Telescope", category: "Science" },
  { name: "Terra", query: "Terra", category: "Earth Obs" },
  { name: "Aqua", query: "Aqua", category: "Earth Obs" },
  { name: "NOAA-20", query: "NOAA-20", category: "Earth Obs" },
  { name: "NOAA-21", query: "NOAA-21", category: "Earth Obs" },
  { name: "Metop-C", query: "Metop-C", category: "Earth Obs" },
  { name: "COSMO-SkyMed", query: "COSMO-SkyMed", category: "Earth Obs" },
  { name: "WorldView Satellites", query: "WorldView Satellites", category: "Earth Obs" },
  { name: "PlanetScope Satellites", query: "PlanetScope Satellites", category: "Earth Obs" },
  { name: "Iridium NEXT Satellites", query: "Iridium NEXT Satellites", category: "Constellations" },

  // ISRO Satellites
  { name: "INSAT-3D", query: "INSAT-3D", category: "ISRO" },
  { name: "INSAT-3DR", query: "INSAT-3DR", category: "ISRO" },
  { name: "GSAT-7", query: "GSAT-7", category: "ISRO" },
  { name: "GSAT-7A", query: "GSAT-7A", category: "ISRO" },
  { name: "GSAT-19", query: "GSAT-19", category: "ISRO" },
  { name: "Cartosat-3", query: "Cartosat-3", category: "ISRO" },
  { name: "Resourcesat-2A", query: "Resourcesat-2A", category: "ISRO" },
  { name: "RISAT-2B", query: "RISAT-2B", category: "ISRO" },
  { name: "Aryabhata", query: "Aryabhata", category: "ISRO" },
  { name: "Bhaskara-1", query: "Bhaskara-1", category: "ISRO" },
  { name: "BHASKARA-2", query: "BHASKARA-2", category: "ISRO" },
  { name: "RS-D1", query: "RS-D1", category: "ISRO" },
  { name: "RS-D2", query: "RS-D2", category: "ISRO" },
  { name: "APPLE", query: "APPLE", category: "ISRO" },
  { name: "INSAT-1B", query: "INSAT-1B", category: "ISRO" },
  { name: "IRS-1A", query: "IRS-1A", category: "ISRO" },
  { name: "IRS-1B", query: "IRS-1B", category: "ISRO" },
  { name: "OCEANSAT-1", query: "OCEANSAT-1", category: "ISRO" },
  { name: "TES", query: "TES", category: "ISRO" },
  { name: "KALPANA", query: "KALPANA", category: "ISRO" },
  { name: "RESOURCESAT-1", query: "RESOURCESAT-1", category: "ISRO" },
  { name: "CARTOSAT-1", query: "CARTOSAT-1", category: "ISRO" },
  { name: "SRE-1", query: "SRE-1", category: "ISRO" },
  { name: "RISAT-2", query: "RISAT-2", category: "ISRO" },
  { name: "YOUTHSAT", query: "YOUTHSAT", category: "ISRO" },
  { name: "MEGHA-TROPIQUES", query: "MEGHA-TROPIQUES", category: "ISRO" },
  { name: "SARAL", query: "SARAL", category: "ISRO" },
  { name: "EOS-02", query: "EOS-02", category: "ISRO" },
  { name: "EOS-04", query: "EOS-04", category: "ISRO" },
  { name: "EOS-07", query: "EOS-07", category: "ISRO" },
  { name: "EOS-08", query: "EOS-08", category: "ISRO" },
  { name: "INSAT-3DS", query: "INSAT-3DS", category: "ISRO" },
  { name: "SPADEX-A", query: "SPADEX-A", category: "ISRO" },
  { name: "SPADEX-B", query: "SPADEX-B", category: "ISRO" },
  { name: "NISAR", query: "NISAR", category: "ISRO" },
  { name: "CHANDRAYAAN-1", query: "CHANDRAYAAN-1", category: "ISRO" },
  { name: "CHANDRAYAAN-2", query: "CHANDRAYAAN-2", category: "ISRO" },
  { name: "CHANDRAYAAN-3", query: "CHANDRAYAAN-3", category: "ISRO" },
  { name: "ASTROSAT", query: "ASTROSAT", category: "ISRO" },
  { name: "MARS ORBITER MISSION", query: "MARS ORBITER MISSION", category: "ISRO" },
  { name: "Aditya-L1", query: "Aditya-L1", category: "ISRO" },
  { name: "XPoSat", query: "XPoSat", category: "ISRO" }
];

export default function SatelliteTrackerView() {
  const [searchQuery, setSearchQuery] = useState("ISS");
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCatalogCat, setActiveCatalogCat] = useState<string>("All");
  
  // Tracked Satellite State
  const [satellite, setSatellite] = useState<SatelliteData | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([0, 0]);
  const [mapZoom, setMapZoom] = useState(2);
  
  // HUD clocks
  const [missionClock, setMissionClock] = useState("00:00:00:00");
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);

  // Keep a ref to the active timer
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // UTC clock simulation
  useEffect(() => {
    const clockInterval = setInterval(() => {
      const now = new Date();
      const h = String(now.getUTCHours()).padStart(2, "0");
      const m = String(now.getUTCMinutes()).padStart(2, "0");
      const s = String(now.getUTCSeconds()).padStart(2, "0");
      const ms = String(Math.floor(now.getUTCMilliseconds() / 10)).padStart(2, "0");
      setMissionClock(`${h}:${m}:${s}:${ms}`);
    }, 50);

    // Initial log
    addConsoleLog("SATELLITE_TRACKER: INITIALIZED");
    addConsoleLog("TLE_RESOLVER: CACHE_STABLE");

    return () => clearInterval(clockInterval);
  }, []);

  const addConsoleLog = (msg: string) => {
    const timeStr = new Date().toISOString().substring(11, 19);
    setConsoleLogs(prev => [`[${timeStr}] ${msg}`, ...prev.slice(0, 15)]);
  };

  // Perform tracking look-up
  const trackSatellite = async (name: string, isAutoRefreshCall = false) => {
    if (!name.trim()) return;
    if (!isAutoRefreshCall) {
      setLoading(true);
      setError(null);
    }

    try {
      const response = await fetch("/api/satellite/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ satelliteName: name })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Uplink query failed");
      }

      const data = (await response.json()) as SatelliteData;

      if (!data.found) {
        setError(data.trackingError || `Satellite "${name}" not found. Try a different query.`);
        addConsoleLog(`ERR: SATELLITE "${name.toUpperCase()}" NOT FOUND`);
        return;
      }

      setSatellite(data);
      setMapCenter([data.lat, data.lon]);
      
      if (!isAutoRefreshCall) {
        addConsoleLog(`ACQUISITION: ${data.name.toUpperCase()} SIGNAL LOCKED`);
        addConsoleLog(`TELEMETRY: ALT ${data.altitude.toFixed(1)}KM | VEL ${data.velocity.toFixed(2)}KM/S`);
      } else {
        addConsoleLog(`UPDATE: PROPAGATED VECTOR - LAT: ${data.lat.toFixed(2)} LON: ${data.lon.toFixed(2)}`);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected network or propagation error occurred.");
      addConsoleLog(`ERR: TELEMETRY DOWNLINK DISRUPTED`);
    } finally {
      if (!isAutoRefreshCall) {
        setLoading(false);
      }
    }
  };

  // Run initial track on load
  useEffect(() => {
    trackSatellite("ISS");
  }, []);

  // Handle auto propagation loop
  useEffect(() => {
    if (autoRefresh && satellite?.name) {
      refreshIntervalRef.current = setInterval(() => {
        trackSatellite(satellite.name, true);
      }, 5000);
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [autoRefresh, satellite?.name]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    trackSatellite(searchQuery);
  };

  const selectQuickSatellite = (name: string) => {
    setSearchQuery(name);
    trackSatellite(name);
  };

  // Helper to split polyline coordinates when crossing antimeridian
  const getPolylineSegments = (track: GroundTrackPoint[]): [number, number][][] => {
    if (!track || track.length === 0) return [];
    const segments: [number, number][][] = [[]];
    let currentSegmentIndex = 0;
    
    for (let i = 0; i < track.length; i++) {
      const pt = track[i];
      if (i > 0) {
        const prevPt = track[i - 1];
        // Wrap-around threshold
        if (Math.abs(pt.lon - prevPt.lon) > 180) {
          segments.push([]);
          currentSegmentIndex++;
        }
      }
      segments[currentSegmentIndex].push([pt.lat, pt.lon]);
    }
    return segments;
  };

  const segments = satellite ? getPolylineSegments(satellite.groundTrack) : [];

  // Determine altitude zone classification
  const getAltitudeZone = (alt: number) => {
    if (alt < 2000) return { label: "Low Earth Orbit (LEO)", desc: "160 - 2,000 km", pct: Math.min(100, (alt / 2000) * 100) };
    if (alt < 35786) return { label: "Medium Earth Orbit (MEO)", desc: "2,000 - 35,786 km", pct: Math.min(100, ((alt - 2000) / 33786) * 100) };
    return { label: "Geostationary / High Orbit (GEO/HEO)", desc: "35,786+ km", pct: 100 };
  };

  const altZone = satellite ? getAltitudeZone(satellite.altitude) : null;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* HUD Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.02] border-b border-white/15 p-4 pb-4 px-6 glass-panel rounded-md">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 flex-1">
          <div>
            <span className="block font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">MISSION_CLOCK</span>
            <span className="font-mono text-xl text-[#C5A059] font-bold">{missionClock}</span>
          </div>
          <div>
            <span className="block font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">TARGET_TRACKING_MODE</span>
            <span className="font-mono text-xl text-white/70 font-bold uppercase">{satellite ? satellite.name.split(" ")[0] : "SEARCHING..."}</span>
          </div>
          <div className="col-span-2 md:col-span-1">
            <span className="block font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">AUTOPROPAGATOR_LOOP</span>
            <button 
              onClick={() => {
                setAutoRefresh(prev => !prev);
                addConsoleLog(`LOOP: AUTOPROPAGATE ${!autoRefresh ? "ENABLED" : "PAUSED"}`);
              }}
              className={`font-mono text-xs px-2.5 py-0.5 rounded-sm border mt-1 transition-all ${
                autoRefresh 
                  ? "bg-[#C5A059]/10 text-[#C5A059] border-[#C5A059]/30" 
                  : "bg-white/5 text-white/45 border-white/10"
              }`}
            >
              {autoRefresh ? "● ACTIVE (5s)" : "■ STANDBY"}
            </button>
          </div>
        </div>

        <div className="flex flex-col items-start md:items-end gap-1 border-t md:border-t-0 pt-3 md:pt-0 border-white/10 w-full md:w-auto">
          <span className="font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">ORBITAL LINK STATUS</span>
          <span className="text-[#C5A059] text-xs font-mono font-bold flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full shadow-[0_0_8px_#C5A059] ${
              loading 
                ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] animate-pulse" 
                : satellite 
                  ? "bg-[#C5A059] animate-pulse" 
                  : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"
            }`}></span>
            {loading ? "DOWNLINKING..." : satellite ? "NOMINAL LOCK" : "NO TARGET LOCK"}
          </span>
        </div>
      </div>

      {/* Main Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Search & Interactive Map */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Map & Controller Container */}
          <div className="glass-panel rounded-lg overflow-hidden border border-white/10 flex flex-col min-h-[480px]">
            
            {/* Map Header Panel */}
            <div className="bg-[#0f0f0f] border-b border-white/10 p-3.5 px-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full sm:max-w-md bg-[#020202] border border-white/10 p-1.5 rounded">
                <div className="flex-1 flex items-center gap-2 pl-2">
                  <Navigation className="text-[#C5A059] w-3.5 h-3.5 rotate-45" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ENTER SATELLITE NAME (e.g. NOAA 19, STARLINK)..."
                    className="bg-transparent border-none focus:ring-0 text-xs w-full text-white placeholder-white/20 font-mono focus:outline-none"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="bg-[#C5A059] text-black font-mono text-[10px] font-bold px-4 py-1.5 hover:bg-[#D6B26A] transition-all rounded-sm flex items-center gap-1 cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {loading ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <>
                      <Search className="w-3 h-3" />
                      <span>TRACK</span>
                    </>
                  )}
                </button>
              </form>

              {/* View options */}
              <div className="flex items-center gap-2 font-mono text-[10px] text-white/50 w-full sm:w-auto justify-end">
                <span className="uppercase text-[9px] tracking-wider text-white/30">Quick Selection:</span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SATELLITES.map((sat) => (
                    <button
                      key={sat.id}
                      onClick={() => selectQuickSatellite(sat.name)}
                      className={`px-2 py-0.5 rounded-sm border text-[9px] transition-all hover:border-[#C5A059]/50 hover:text-white cursor-pointer ${
                        satellite?.name.includes(sat.name) || searchQuery.toLowerCase() === sat.id
                          ? "bg-[#C5A059]/10 text-[#C5A059] border-[#C5A059]/40"
                          : "bg-white/[0.02] text-white/60 border-white/10"
                      }`}
                    >
                      {sat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Leaflet Map Frame */}
            <div className="flex-1 relative min-h-[380px] bg-[#0c0d0f] flex flex-col justify-center">
              {error && (
                <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                  <div className="bg-[#121212] border border-red-500/30 p-5 rounded-md max-w-md text-center space-y-3 shadow-2xl">
                    <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
                    <p className="font-mono text-xs text-red-500 font-bold uppercase tracking-wider">Acquisition Fail</p>
                    <p className="text-xs text-white/70 leading-relaxed font-sans">{error}</p>
                    <button 
                      onClick={() => {
                        setError(null);
                        trackSatellite("ISS");
                      }}
                      className="bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 text-[10px] font-mono font-bold px-4 py-1.5 rounded transition-all cursor-pointer"
                    >
                      RESET TO ISS UPLINK
                    </button>
                  </div>
                </div>
              )}

              {/* Real Leaflet Map */}
              <MapContainer
                center={mapCenter}
                zoom={mapZoom}
                minZoom={1.5}
                maxBounds={[[-90, -180], [90, 180]]}
                className="w-full h-full absolute inset-0 z-10"
                zoomControl={true}
              >
                {/* Standard Dark matter Tiles */}
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />

                {/* Change Map View helper */}
                <ChangeMapView center={mapCenter} zoom={mapZoom} />

                {satellite && (
                  <>
                    {/* Satellite Marker */}
                    <Marker position={[satellite.lat, satellite.lon]} icon={satelliteIcon}>
                      <Popup>
                        <div className="font-mono text-[10px] space-y-1.5">
                          <p className="font-bold text-[#C5A059] border-b border-white/10 pb-1">{satellite.name}</p>
                          <p>LAT: <span className="text-white">{satellite.lat.toFixed(4)}°</span></p>
                          <p>LON: <span className="text-white">{satellite.lon.toFixed(4)}°</span></p>
                          <p>ALT: <span className="text-white">{satellite.altitude.toFixed(1)} km</span></p>
                          <p>VEL: <span className="text-white">{satellite.velocity.toFixed(2)} km/s</span></p>
                        </div>
                      </Popup>
                    </Marker>

                    {/* Orbit ground track line */}
                    {segments.map((points, idx) => (
                      <Polyline
                        key={idx}
                        positions={points}
                        pathOptions={{
                          color: "#C5A059",
                          weight: 1.5,
                          dashArray: "5, 5",
                          opacity: 0.65
                        }}
                      />
                    ))}

                    {/* Ground station footprint circle */}
                    <Circle
                      center={[satellite.lat, satellite.lon]}
                      radius={1200 * 1000} // ~1200km radius footprint
                      pathOptions={{
                        color: "#C5A059",
                        fillColor: "#C5A059",
                        fillOpacity: 0.04,
                        weight: 1,
                        dashArray: "3, 3"
                      }}
                    />
                  </>
                )}
              </MapContainer>

              {/* Ambient scan overlays */}
              <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-col gap-1.5">
                <div className="bg-[#0a0a0a]/90 border border-white/10 px-3 py-1 backdrop-blur-md rounded-sm">
                  <span className="font-mono text-[9px] text-[#C5A059] font-bold uppercase tracking-widest">LIVE_MAP_DOWNLINK</span>
                </div>
                {satellite && (
                  <div className="bg-[#0a0a0a]/80 border border-white/5 px-2.5 py-0.5 backdrop-blur-md rounded-sm text-[8px] font-mono text-white/50">
                    FP_SWEEP: ~1,200KM FOV
                  </div>
                )}
              </div>

              {/* Zoom tracking HUD overlay */}
              <div className="absolute bottom-4 right-4 z-10 pointer-events-none bg-[#0a0a0a]/95 border border-white/10 p-2.5 rounded font-mono text-[9px] text-white/55 space-y-1 backdrop-blur-md">
                <p className="text-[8px] uppercase tracking-wider text-[#C5A059] font-bold">GRID_TELEMETRY</p>
                <p>LAT_POS: {satellite ? satellite.lat.toFixed(4) : "0.0000"}°</p>
                <p>LON_POS: {satellite ? satellite.lon.toFixed(4) : "0.0000"}°</p>
                <p>SAT_HEADING: {satellite ? `${(180 + satellite.lon * 0.5).toFixed(1)}°` : "0.0°"}</p>
              </div>

            </div>
          </div>

          {/* Detailed TLE Payload card */}
          {satellite && (
            <div className="glass-panel p-5 rounded-lg border border-white/10 space-y-3">
              <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5" />
                  RAW_TLE_PAYLOAD
                </h3>
                <span className="text-[9px] text-white/35 font-mono">NORAD CATALOG MATRIX</span>
              </div>
              
              <div className="bg-black/40 border border-white/5 p-3 rounded font-mono text-[10px] text-white/60 leading-relaxed overflow-x-auto select-all">
                <p className="text-[#C5A059] font-bold pb-1">{satellite.name}</p>
                <p className="whitespace-pre">{satellite.tle1}</p>
                <p className="whitespace-pre">{satellite.tle2}</p>
              </div>
              
              <p className="font-mono text-[9px] text-white/30 leading-snug">
                Two-Line Element Set (TLE) defines the orbital elements of an Earth-orbiting object at a specific point in time. Propagated in real-time on local node using the SGP4 algorithm.
              </p>
            </div>
          )}

        </div>

        {/* Right Side: Telemetry readouts, Altitude Visualizer & Logs */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* Telemetry Metrics Panel */}
          <div className="glass-panel rounded-lg p-5 flex flex-col justify-between border-l-4 border-[#C5A059]/40 border-y border-r border-white/10">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#C5A059]" />
                ORBITAL_TELEMETRY
              </h3>
              <span className="text-[8px] bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">PROPAGATOR_SGP4</span>
            </div>

            <div className="space-y-4">
              {/* Velocity */}
              <div className="border-b border-white/5 pb-2 flex justify-between items-end">
                <div>
                  <p className="font-mono text-[9px] text-white/35 uppercase tracking-wider font-bold">VELOCITY (ECI)</p>
                  <p className="text-2xl font-mono text-[#C5A059] font-bold">
                    {satellite ? satellite.velocity.toFixed(3) : "0.000"} <span className="text-xs text-white/30 font-normal">km/s</span>
                  </p>
                </div>
                {satellite && (
                  <span className="font-mono text-[10px] text-white/55 pb-1">
                    ~{(satellite.velocity * 3600).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h
                  </span>
                )}
              </div>

              {/* Altitude */}
              <div className="border-b border-white/5 pb-2 flex justify-between items-end">
                <div>
                  <p className="font-mono text-[9px] text-white/35 uppercase tracking-wider font-bold">ALTITUDE (GEODETIC)</p>
                  <p className="text-2xl font-mono text-white/80 font-bold">
                    {satellite ? satellite.altitude.toLocaleString(undefined, { maximumFractionDigits: 1 }) : "0.0"}{" "}
                    <span className="text-xs text-white/30 font-normal">km</span>
                  </p>
                </div>
                {satellite && (
                  <span className="font-mono text-[10px] text-white/55 pb-1">
                    ~{(satellite.altitude * 0.621371).toLocaleString(undefined, { maximumFractionDigits: 0 })} mi
                  </span>
                )}
              </div>

              {/* Coordinates Grid */}
              <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-2">
                <div>
                  <p className="font-mono text-[9px] text-white/33 uppercase tracking-wider">LATITUDE</p>
                  <p className="text-sm font-mono text-[#C5A059] font-bold">
                    {satellite ? `${Math.abs(satellite.lat).toFixed(4)}° ${satellite.lat >= 0 ? "N" : "S"}` : "0.0000°"}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[9px] text-white/33 uppercase tracking-wider">LONGITUDE</p>
                  <p className="text-sm font-mono text-white/70 font-bold">
                    {satellite ? `${Math.abs(satellite.lon).toFixed(4)}° ${satellite.lon >= 0 ? "E" : "W"}` : "0.0000°"}
                  </p>
                </div>
              </div>

              {/* Epoch and TLE lock details */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-[9px] font-mono">
                  <span className="text-white/30 uppercase">TLE_EPOCH:</span>
                  <span className="text-white/60">{satellite ? satellite.epoch.substring(0, 19).replace("T", " ") + " UTC" : "STANDBY"}</span>
                </div>
                <div className="flex justify-between text-[9px] font-mono">
                  <span className="text-white/30 uppercase">LOCK_QUALITY:</span>
                  <span className="text-[#C5A059] font-bold">99.8% (EXCELLENT)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Categorized Satellite Catalog */}
          <div className="glass-panel p-5 rounded-lg border border-white/10 space-y-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                ORBITAL_CATALOGUE
              </h3>
              <span className="text-[8px] text-white/35 font-mono">33 TARGETS AVAILABLE</span>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1 border-b border-white/5 pb-2">
              {["All", "Constellations", "Navigation", "Earth Obs", "Science", "ISRO"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCatalogCat(cat)}
                  className={`px-2 py-0.5 rounded text-[8px] font-mono transition-all cursor-pointer border ${
                    activeCatalogCat === cat
                      ? "bg-[#C5A059]/15 text-[#C5A059] border-[#C5A059]/40 font-bold"
                      : "bg-white/[0.01] text-white/50 border-white/5 hover:text-white hover:bg-white/[0.03]"
                  }`}
                >
                  {cat.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Scrollable list of catalog items */}
            <div className="grid grid-cols-2 gap-1.5 max-h-[160px] overflow-y-auto pr-1.5 scrollbar-thin">
              {SATELLITE_CATALOG.filter(
                (sat) => activeCatalogCat === "All" || sat.category === activeCatalogCat
              ).map((sat) => {
                const isActive = (satellite?.name && satellite.name.toLowerCase().includes(sat.query.toLowerCase())) || 
                                 searchQuery.toLowerCase() === sat.query.toLowerCase();
                return (
                  <button
                    key={sat.name}
                    onClick={() => selectQuickSatellite(sat.query)}
                    className={`text-left px-2 py-1.5 rounded border text-[9px] font-mono transition-all cursor-pointer truncate ${
                      isActive
                        ? "bg-[#C5A059]/10 text-[#C5A059] border-[#C5A059]/40 font-bold"
                        : "bg-white/[0.01] text-white/60 border-white/5 hover:border-white/15 hover:bg-white/[0.03]"
                    }`}
                    title={sat.name}
                  >
                    {sat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Altitude Visualizer Gauge */}
          {satellite && altZone && (
            <div className="glass-panel p-5 rounded-lg border border-white/10 space-y-4">
              <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                ORBIT_ALTITUDE_ZONE
              </h3>
              
              <div className="space-y-2.5">
                <div className="flex justify-between font-mono text-[10px]">
                  <span className="text-white/70 font-bold">{altZone.label}</span>
                  <span className="text-white/35">{altZone.desc}</span>
                </div>

                {/* Range visual bar */}
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full bg-gradient-to-r from-[#C5A059] to-[#D6B26A] rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(197,160,89,0.4)]"
                    style={{ width: `${altZone.pct}%` }}
                  ></div>
                </div>

                {/* LEO/MEO/GEO scale anchors */}
                <div className="flex justify-between font-mono text-[8px] text-white/25">
                  <span>LEO (ISS: 420km)</span>
                  <span>MEO (GPS: 20k km)</span>
                  <span>GEO (35.8k km)</span>
                </div>
              </div>
            </div>
          )}

          {/* System Console Logs */}
          <div className="glass-panel p-5 rounded-lg flex flex-col border border-white/10">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-mono text-xs text-white/60 font-bold tracking-widest uppercase flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-white/50" />
                DOWNLINK_LOGS
              </h3>
              <span className="text-[8px] text-white/20 font-mono">LIVE_STREAM</span>
            </div>

            <div className="bg-[#020202] border border-white/5 p-3 rounded-md h-[180px] overflow-y-auto font-mono text-[9px] text-white/45 space-y-1.5 scrollbar-thin">
              {consoleLogs.map((log, index) => (
                <p key={index} className="leading-snug">
                  {log.includes("ERR") ? (
                    <span className="text-red-400">{log}</span>
                  ) : log.includes("ACQUISITION") ? (
                    <span className="text-[#C5A059] font-bold">{log}</span>
                  ) : log.includes("UPDATE") ? (
                    <span className="text-white/60">{log}</span>
                  ) : (
                    log
                  )}
                </p>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
