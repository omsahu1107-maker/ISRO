import React, { useState, useEffect, useRef } from "react";
import { GroundStation } from "../types";
import { Search, MapPin, Compass, Play, AlertTriangle } from "lucide-react";

export default function TrackingView() {
  // Mission Clock states
  const [missionClock, setMissionClock] = useState("00:00:00:00");
  const [velocity, setVelocity] = useState(7.66);
  const [altitude, setAltitude] = useState(35786.4);
  const [logs, setLogs] = useState<string[]>([
    "COMMAND_RECEIVED: NADIR_ADJUST",
    "EXECUTING: THRUSTER_B1_PULSE",
    "TELEMETRY_LOCKED: BENGALURU_GS",
    "PACKET_LOSS: 0.002%",
    "STATUS_OK: MISSION_STATIONARY",
    "TEMP_SENSORS: 274K [NOMINAL]",
    "BATTERY_LVL: 98.4% [CHARGING]",
  ]);

  // Ground stations with states
  const [stations, setStations] = useState<GroundStation[]>([
    { name: "Bengaluru, IN", location: "India", type: "PRIMARY_UPLINK", signalStrength: 92, status: "nominal" },
    { name: "Mauritius, MU", location: "Mauritius Island", type: "DIVERSITY_NODE", signalStrength: 64, status: "nominal" },
    { name: "Svalbard, NO", location: "Norway Arc", type: "POLAR_GATEWAY", signalStrength: 12, status: "degraded" },
  ]);

  // Maps grounding states
  const [mapQuery, setMapQuery] = useState("");
  const [scanLatitude, setScanLatitude] = useState<any>(12.9716); // Defaults to Bengaluru
  const [scanLongitude, setScanLongitude] = useState<any>(77.5946);
  const [scanning, setScanning] = useState(false);
  const [scanReport, setScanReport] = useState<string | null>(null);
  const [scanLinks, setScanLinks] = useState<any[]>([]);
  const [scanError, setScanError] = useState<string | null>(null);

  // Update UTC clock (50ms interval for milliseconds precision)
  useEffect(() => {
    const clockInterval = setInterval(() => {
      const now = new Date();
      const h = String(now.getUTCHours()).padStart(2, "0");
      const m = String(now.getUTCMinutes()).padStart(2, "0");
      const s = String(now.getUTCSeconds()).padStart(2, "0");
      const ms = String(Math.floor(now.getUTCMilliseconds() / 10)).padStart(2, "0");
      setMissionClock(`${h}:${m}:${s}:${ms}`);
    }, 50);

    return () => clearInterval(clockInterval);
  }, []);

  // Telemetry real-time jitter simulation
  useEffect(() => {
    const jitterInterval = setInterval(() => {
      setVelocity(prev => parseFloat((7.66 + (Math.random() * 0.04 - 0.02)).toFixed(2)));
      setAltitude(prev => parseFloat((35786.4 + (Math.random() * 0.8 - 0.4)).toFixed(1)));
    }, 1000);

    return () => clearInterval(jitterInterval);
  }, []);

  // Rotates raw system logs
  useEffect(() => {
    const spaceEvents = [
      "SOLAR_ARRAY_OUTPUT: 12.4kW",
      "SIGNAL_NOISE_RATIO: 18.2dB",
      "QUATERNION_LOCK: STABLE",
      "THERMAL_SHIELD_POS: CLOSED",
      "STAR_TRACKER_SYNC: COMPLETE",
      "MOMENTUM_WHEEL_RPM: 4200",
      "DOPPLER_SHIFT_COMP: ACTIVE",
      "GYROSCOPIC_DRIFT: ZERO",
      "TRANSMITTER_GAIN: 45dB",
    ];

    const logRotationInterval = setInterval(() => {
      const now = new Date();
      const timeStr = `[${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}:${String(now.getUTCSeconds()).padStart(2, "0")}]`;
      const randomEvent = spaceEvents[Math.floor(Math.random() * spaceEvents.length)];
      
      setLogs(prev => {
        const withTimestamp = `${timeStr} ${randomEvent}`;
        return [withTimestamp, ...prev.slice(0, 10)];
      });
    }, 6000);

    return () => clearInterval(logRotationInterval);
  }, []);

  // Run Maps grounding query
  const handleMapScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapQuery.trim()) return;

    setScanning(true);
    setScanReport(null);
    setScanLinks([]);
    setScanError(null);

    try {
      const response = await fetch("/api/gemini/maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: mapQuery,
          latitude: scanLatitude,
          longitude: scanLongitude
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Geospatial search failed");
      }

      const data = await response.json();
      setScanReport(data.text);
      
      // Parse coordinates out of search response if possible to update UI positions
      setScanLinks(data.chunks || []);

      // If we got coordinate or place descriptions, try to parse coordinates
      const coordsRegex = /(-?\d+\.\d+),\s*(-?\d+\.\d+)/g;
      const match = coordsRegex.exec(data.text);
      if (match) {
        setScanLatitude(parseFloat(match[1]));
        setScanLongitude(parseFloat(match[2]));
      } else {
        // Just wiggle the latitude/long. for map tracking simulation
        setScanLatitude((prev: number) => prev + (Math.random() - 0.5) * 5);
        setScanLongitude((prev: number) => prev + (Math.random() - 0.5) * 10);
      }
    } catch (err: any) {
      console.error(err);
      setScanError(err.message || "An unexpected error occurred while querying Google Maps.");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top HUD Indicators Bar (Screen 3) */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.02] border-b border-white/15 p-4 pb-4 px-6 glass-panel rounded-md">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 flex-1">
          <div>
            <span className="block font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">MISSION_CLOCK</span>
            <span className="font-mono text-xl text-[#C5A059] font-bold" id="mission-clock-display">{missionClock}</span>
          </div>
          <div>
            <span className="block font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">T_PLUS_COUNTER</span>
            <span className="font-mono text-xl text-white/70 font-bold">04:12:35:19</span>
          </div>
          <div className="col-span-2 md:col-span-1">
            <span className="block font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest">ACTIVE_ASSET</span>
            <span className="font-mono text-xl text-[#C5A059] font-bold font-semibold">AETHER-7A_GEO</span>
          </div>
        </div>

        <div className="flex flex-col items-start md:items-end gap-1 border-t md:border-t-0 pt-3 md:pt-0 border-white/10 w-full md:w-auto">
          <span className="font-mono text-[9px] text-white/35 uppercase font-bold tracking-widest font-semibold">SYSTEM STATUS</span>
          <span className="text-[#C5A059] text-xs font-mono font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C5A059] shadow-[0_0_8px_#C5A059] animate-pulse"></span>
            NOMINAL
          </span>
        </div>
      </div>

      {/* Main Grid: Orbit Projection Map & Sidebars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Central Map Module with Google Maps grounding capabilities */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          <div className="glass-panel rounded-lg overflow-hidden relative min-h-[460px] flex flex-col justify-between group border border-white/10">
            {/* HUD Indicators on Earth map */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-none">
              <div className="bg-[#0a0a0a]/90 border border-white/10 px-3 py-1 backdrop-blur-md rounded-sm">
                <span className="font-mono text-[10px] text-[#C5A059] font-bold uppercase tracking-wider">LIVE_PROJECTION_01</span>
              </div>
            </div>

            {/* Simulated interactive orbit space map */}
            <div className="absolute inset-0 bg-[#0a0a0a]/20 select-none overflow-hidden hover:scale-105 transition-transform duration-700">
              {/* Laser scanline vertical movement */}
              <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#C5A059] to-transparent shadow-[0_0_12px_rgba(197,160,89,0.5)] opacity-40 animate-pulse pointer-events-none"></div>
              
              <img 
                className="w-full h-full object-cover opacity-50 mix-blend-screen grayscale contrast-125 select-none pointer-events-none" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDXXdnxdYyoKLycI9TiXMwan8gYo5CVeW0MfYk1VuwdSGUSmSZCU4YHerSg336u0D6tFfZV8pkTPhLGMlpFTGtAY6HwP1xars7yecnuCb1f9RkCkFIku68f5NgE-7aZR7agLFjS6-E6LdHFDGvWR39wZ1muzN0QVwa8icI4j3VCT-Jn2lsiria34O5JoUijI0HbXWuz3-Gt4vwCCf32XAwWAouXVYDXmHQkQ9XfCRf4Nh2EVyynhqJuf4HqMQvjfalbnH6s4gukECSf" 
                alt="Map Grid"
                referrerPolicy="no-referrer"
              />

              {/* Vector overlay of orbit, coordinates & scanner foot */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1000 600">
                {/* Orbital trajectory curve */}
                <path 
                  className="orbit-path stroke-[#C5A059] opacity-40 fill-none" 
                  d="M -50 300 Q 250 100 500 300 T 1050 300" 
                  strokeWidth="1.5"
                  strokeDasharray="6"
                />
                
                {/* Dynamic coordinates pin for active scans */}
                <g transform={`translate(${500 + (scanLongitude - 77.59) * 2.5}, ${300 - (scanLatitude - 12.97) * 2.5})`}>
                  {/* Outer blinking scanner lock */}
                  <circle r="36" fill="rgba(197,160,89,0.06)" className="animate-ping" stroke="rgba(197,160,89,0.2)" strokeWidth="1" />
                  <circle r="18" fill="rgba(197,160,89,0.12)" stroke="rgba(197,160,89,0.4)" strokeWidth="1" />
                  <circle r="4" fill="#ffffff" />
                  
                  {/* Dynamic target tags */}
                  <line x1="0" y1="0" x2="35" y2="-35" stroke="#C5A059" strokeWidth="1" />
                  <rect x="35" y="-55" width="130" height="24" fill="#0a0a0a" stroke="#C5A059" strokeWidth="1" rx="2" />
                  <text x="42" y="-39" fill="#ffffff" fontFamily="Space Mono" fontSize="10" fontWeight="bold">LOCK: ACTIVE_SCAN</text>
                  <text x="42" y="-23" fill="#C5A059" fontFamily="Space Mono" fontSize="8" fontWeight="bold">
                    {scanLatitude.toFixed(2)}N | {scanLongitude.toFixed(2)}E
                  </text>
                </g>
              </svg>
            </div>

            {/* Bottom floating Coordinate verification HUD */}
            <div className="relative p-4 mt-auto">
              <form onSubmit={handleMapScan} className="flex gap-2 max-w-lg bg-[#0a0a0a]/95 border border-white/10 p-2 rounded shadow-2xl backdrop-blur-md">
                <div className="flex-1 flex items-center gap-2 pl-2">
                  <MapPin className="text-[#C5A059] w-4 h-4" />
                  <input 
                    type="text" 
                    value={mapQuery}
                    onChange={(e) => setMapQuery(e.target.value)}
                    placeholder="SCANNED LOCATIONS..."
                    className="bg-transparent border-none focus:ring-0 text-xs w-full text-white placeholder-white/20 font-mono focus:outline-none"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={scanning}
                  className="bg-[#C5A059] text-black font-mono text-[10px] font-bold px-4 py-2 hover:bg-[#D6B26A] transition-all rounded-sm flex items-center gap-1 active:scale-95"
                >
                  {scanning ? (
                    <span className="animate-pulse">SCANNING...</span>
                  ) : (
                    <>
                      <Search className="w-3 h-3" />
                      <span>LOCK_TARGET</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Interactive Scan report powered by Google Maps grounding */}
          {scanning && (
            <div className="glass-panel rounded-lg p-6 border border-[#C5A059]/20 bg-[#C5A059]/5 flex items-center gap-4 animate-pulse">
              <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-[#C5A059] animate-spin"></div>
              <div>
                <p className="font-mono text-xs font-bold text-[#C5A059]">GRID_SECTOR_SWEEP_IN_PROGRESS</p>
                <p className="text-[11px] text-white/55 mt-0.5">Fetching genuine topographical mapping metadata and local details from Google Maps Grounding...</p>
              </div>
            </div>
          )}

          {scanError && (
            <div className="p-4 bg-red-950/40 border border-red-500/20 text-red-500 rounded-lg text-xs font-mono flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          {scanReport && (
            <div className="glass-panel rounded-lg p-6 border border-[#C5A059]/30 shadow-lg animate-slideUp">
              <div className="flex justify-between items-start border-b border-white/10 pb-3 mb-4">
                <span className="font-mono text-xs bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30 px-2.5 py-1 font-bold rounded-sm uppercase tracking-wider">
                  🛰️ GEOSPATIAL_ANALYSIS_REPORT
                </span>
                <span className="font-mono text-[10px] text-white/35">SOURCE: GOOGLE_MAPS_STN</span>
              </div>
              
              <div className="space-y-4">
                <p className="text-xs md:text-sm text-white/70 leading-relaxed whitespace-pre-wrap font-sans">
                  {scanReport}
                </p>

                {/* Grounding Attribution & Review Sneak peeks */}
                {scanLinks.length > 0 && (
                  <div className="border-t border-white/10 pt-4 space-y-2">
                    <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest font-bold">Spatial Reference Links:</p>
                    <div className="flex flex-wrap gap-2 text-[10px]">
                      {scanLinks.map((chunk, index) => {
                        if (chunk.maps && chunk.maps.uri) {
                          return (
                            <a 
                              key={index}
                              href={chunk.maps.uri}
                              target="_blank" 
                              rel="noreferrer"
                              className="text-[#C5A059] border border-[#C5A059]/20 bg-[#C5A059]/5 px-3 py-1 hover:bg-[#C5A059]/10 hover:border-[#C5A059] transition-all rounded-sm font-mono flex items-center gap-1"
                            >
                              <MapPin className="w-3 h-3" />
                              <span>{chunk.maps.title || "Maps Location Link"}</span>
                            </a>
                          );
                        }
                        return null;
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Right Sidebar: Telemetry readings & ground networks */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* Telemetry metrics stats block */}
          <div className="glass-panel rounded-lg p-5 flex flex-col justify-between border-l-4 border-[#C5A059]/40">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#C5A059]" />
                ORBITAL_TELEMETRY
              </h3>
              <span className="text-[8px] bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">REAL_TIME</span>
            </div>

            <div className="space-y-4">
              <div className="border-b border-white/5 pb-2">
                <p className="font-mono text-[9px] text-white/35 uppercase tracking-wider font-bold">VELOCITY</p>
                <p className="text-2xl font-mono text-[#C5A059] font-bold">{velocity} <span className="text-xs text-white/30 font-normal">km/s</span></p>
              </div>

              <div className="border-b border-white/5 pb-2">
                <p className="font-mono text-[9px] text-white/35 uppercase tracking-wider font-bold">ALTITUDE</p>
                <p className="text-2xl font-mono text-white/80 font-bold">{altitude.toLocaleString()} <span className="text-xs text-white/30 font-normal">km</span></p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-2">
                <div>
                  <p className="font-mono text-[9px] text-white/33 uppercase tracking-wider">INCLINATION</p>
                  <p className="text-sm font-mono text-[#C5A059] font-bold">14.02°</p>
                </div>
                <div>
                  <p className="font-mono text-[9px] text-white/33 uppercase tracking-wider">PERIOD</p>
                  <p className="text-sm font-mono text-white/70 font-bold">92.4 min</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-2">
                <div>
                  <p className="font-mono text-[9px] text-white/33 uppercase tracking-wider">APOGEE</p>
                  <p className="text-sm font-mono text-white/60 font-medium font-bold">35,801 km</p>
                </div>
                <div>
                  <p className="font-mono text-[9px] text-white/33 uppercase tracking-wider">PERIGEE</p>
                  <p className="text-sm font-mono text-white/60 font-medium font-bold">35,772 km</p>
                </div>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/25 p-3 rounded-md flex gap-3 text-amber-500">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <div className="text-[11px] leading-relaxed">
                  <p className="font-bold uppercase tracking-wider text-[9px]">NEXT_BURN_WINDOW</p>
                  <p className="mt-0.5">Station keeping drift correct maneuver required in T-14:00:22</p>
                </div>
              </div>
            </div>
          </div>

          {/* Ground Station Status list */}
          <div className="glass-panel rounded-lg p-5">
            <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm font-bold text-[#C5A059]">router</span>
              GROUND_STATIONS
            </h3>

            <div className="space-y-3">
              {stations.map((st, idx) => (
                <div key={idx} className="flex justify-between items-center bg-white/[0.01] border border-white/5 hover:border-[#C5A059]/35 p-2.5 rounded-sm overflow-hidden text-xs">
                  <div>
                    <span className="block font-mono text-xs font-bold text-white/80">{st.name}</span>
                    <span className="block font-mono text-[8px] text-[#C5A059] font-bold uppercase tracking-widest">{st.type}</span>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <div className="flex gap-0.5">
                      <div className={`w-1 h-3 ${st.signalStrength >= 80 ? "bg-[#C5A059]" : st.signalStrength >= 50 ? "bg-[#C5A059]/60" : "bg-red-500 animate-pulse"}`}></div>
                      <div className={`w-1 h-3 ${st.signalStrength >= 50 ? "bg-[#C5A059]/60" : "bg-white/10"}`}></div>
                      <div className={`w-1 h-3 ${st.signalStrength >= 80 ? "bg-[#C5A059]" : "bg-white/10"}`}></div>
                    </div>
                    <span className="font-mono text-[9px] text-white/40">{st.signalStrength}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* System logs console panel */}
          <div className="glass-panel p-5 rounded-lg flex flex-col border border-white/10">
            <h3 className="font-mono text-xs text-white/60 font-bold tracking-widest uppercase mb-3">SYSTEM_LOGS</h3>
            <div className="bg-white/[0.01] border border-white/10 p-3 rounded-md h-[180px] overflow-y-auto font-mono text-[9px] text-white/45 space-y-1.5 scrollbar-thin">
              {logs.map((log, index) => (
                <p key={index} className="leading-snug">
                  {log.startsWith("[") ? (
                    <>
                      <span className="text-[#C5A059]">{log.substring(0, 10)}</span>
                      {log.substring(10)}
                    </>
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
