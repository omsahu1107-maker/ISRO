import React, { useState, useEffect } from "react";
import { User, Shield, Radio, Target, Check, RefreshCw, BadgeInfo, Cpu } from "lucide-react";

interface ProfileViewProps {
  missionName: string;
  setMissionName: (name: string) => void;
  commanderName: string;
  setCommanderName: (name: string) => void;
}

const GROUND_STATIONS = [
  { id: "STN_BENGALURU_01", label: "Bengaluru, IN (ISRO HQ)" },
  { id: "STN_SVALBARD_05", label: "Svalbard, NO (Polar Hub)" },
  { id: "STN_MCMURDO_02", label: "McMurdo Station, AQ (Antarctic)" },
  { id: "STN_HARTEBEEST_04", label: "Hartebeesthoek, ZA" }
];

const OBJECTIVES = [
  { id: "SPECTRAL_SCAN", label: "High-Resolution Hyperspectral Scan" },
  { id: "DEBRIS_TRACKING", label: "Autonomous Space Debris Avoidance" },
  { id: "NDVI_FORESTRY", label: " NDV Vegetation Biomass Analysis" },
  { id: "THERMAL_EARLY_WARNING", label: "Thermal Hotspot/Volcano Early Warning" },
  { id: "SAR_OCEANOGRAPHY", label: "Synthetic Aperture Radar Wave Height Track" }
];

export default function ProfileView({
  missionName,
  setMissionName,
  commanderName,
  setCommanderName
}: ProfileViewProps) {
  // Inner local configurations
  const [groundStation, setGroundStation] = useState("STN_BENGALURU_01");
  const [clearanceLevel, setClearanceLevel] = useState("LEVEL_3_CLASSIFIED");
  const [selectedObjectives, setSelectedObjectives] = useState<string[]>([
    "SPECTRAL_SCAN",
    "NDVI_FORESTRY"
  ]);
  
  // Uplink state simulation
  const [uplinkState, setUplinkState] = useState<"IDLE" | "TRANSMITTING" | "SUCCESS">("IDLE");
  const [uplinkProgress, setUplinkProgress] = useState(0);

  const toggleObjective = (id: string) => {
    setSelectedObjectives(prev =>
      prev.includes(id) ? prev.filter(o => o !== id) : [...prev, id]
    );
  };

  const handleSyncUplink = (e: React.FormEvent) => {
    e.preventDefault();
    setUplinkState("TRANSMITTING");
    setUplinkProgress(0);

    const interval = setInterval(() => {
      setUplinkProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          setUplinkState("SUCCESS");
          setTimeout(() => {
            setUplinkState("IDLE");
          }, 3000);
          return 100;
        }
        return p + 10;
      });
    }, 15000 / 100); // 1.5 seconds total duration
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* HUD Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C5A059] shadow-[0_0_8px_#C5A059] animate-pulse"></span>
            <span className="font-mono text-[10px] tracking-wider text-white/45 uppercase">
              PROFILE_NODE: SECURE_UPLINK_STATION
            </span>
          </div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-[0.05em] text-[#C5A059] drop-shadow-[0_0_12px_rgba(197,160,89,0.15)] mt-1.5 serif-title italic">
            System_Profile_Config
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Avatar selector, Mission Badge & Dynamic Patch (4 Columns) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Immersive Mission Badge display */}
          <div className="glass-panel rounded-lg p-6 flex flex-col items-center text-center space-y-6 relative overflow-hidden">
            {/* Pulsing grid overlay background */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(197,160,89,0.04),transparent_70%)] pointer-events-none" />
            
            <h3 className="font-mono text-[10px] text-white/40 font-bold tracking-widest uppercase self-start">
              DYNAMICAL_MISSION_PATCH
            </h3>

            {/* Dynamic Interactive SVG Patch */}
            <div className="relative w-48 h-48 select-none flex items-center justify-center">
              {/* Rotating outer compass ring */}
              <svg 
                className="absolute inset-0 w-full h-full animate-[spin_60s_linear_infinite]" 
                viewBox="0 0 200 200"
              >
                <circle cx="100" cy="100" r="95" fill="none" stroke="#C5A059" strokeWidth="0.75" strokeDasharray="5, 8" opacity="0.4" />
                <circle cx="100" cy="100" r="88" fill="none" stroke="#C5A059" strokeWidth="1.5" strokeDasharray="40, 10" opacity="0.6" />
                <path d="M100 2 L100 10 M100 190 L100 198 M2 100 L10 100 M190 100 L198 100" stroke="#C5A059" strokeWidth="2" opacity="0.8" />
              </svg>
              
              {/* Pulsing inner glow ring */}
              <div className="absolute w-[150px] h-[150px] rounded-full border border-[#C5A059]/30 bg-black/60 shadow-[0_0_30px_rgba(197,160,89,0.1)] flex flex-col items-center justify-center p-3 text-center z-10">
                <div className="w-10 h-10 mb-2 border border-[#C5A059]/40 rounded-full flex items-center justify-center text-[#C5A059] bg-[#C5A059]/5">
                  <Cpu className="w-5 h-5 animate-pulse" />
                </div>
                {/* Dynamically display first word of missionName */}
                <p className="font-mono text-[9px] font-bold text-[#C5A059] tracking-widest uppercase truncate max-w-[120px]">
                  {missionName ? missionName.split(" ")[0] : "ALPHA-9"}
                </p>
                <div className="w-8 h-[1px] bg-white/10 my-1"></div>
                {/* Dynamically display commander name callsign */}
                <p className="font-sans text-[7px] text-white/60 font-semibold tracking-wider truncate max-w-[120px] uppercase">
                  {commanderName || "CMD_V_SARKAR"}
                </p>
                
                {/* Micro operational metrics wrapping the inner ring */}
                <span className="absolute bottom-2 font-mono text-[5.5px] text-[#C5A059]/60 tracking-wider">
                  ORBITAL ALT: 421KM
                </span>
              </div>
            </div>

            <p className="font-mono text-[9.5px] text-white/50 leading-relaxed max-w-xs">
              Dynamically generated orbital command badge compiled from active parameters.
            </p>
          </div>

        </div>

        {/* Right Side: Configuration Form & Checklist (8 Columns) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <form onSubmit={handleSyncUplink} className="space-y-6">
            
            {/* Primary Details Panel */}
            <div className="glass-panel rounded-lg p-6 space-y-5">
              <h3 className="font-mono text-[10px] text-white/40 font-bold tracking-widest uppercase border-b border-white/5 pb-2.5">
                PRIMARY_MISSION_CREDENTIALS
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Mission Designation Input */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 font-mono text-[8.5px] text-white/55 font-bold uppercase tracking-wider">
                    <Radio className="w-3.5 h-3.5 text-[#C5A059]" />
                    MISSION_DESIGNATION (SET NAME)
                  </label>
                  <input 
                    type="text"
                    value={missionName}
                    onChange={(e) => setMissionName(e.target.value.toUpperCase())}
                    className="w-full bg-[#050505] border border-white/10 p-2.5 text-white font-mono rounded text-xs focus:border-[#C5A059]/50 focus:outline-none tracking-widest font-bold text-[#C5A059]"
                    placeholder="E.G. ALPHA-9 // MULTI-SAT"
                    required
                  />
                  <p className="font-mono text-[8px] text-white/30 italic">
                    Affects header mission telemetry and tracking designation overlay.
                  </p>
                </div>

                {/* Commander Callsign Input */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 font-mono text-[8.5px] text-white/55 font-bold uppercase tracking-wider">
                    <User className="w-3.5 h-3.5 text-[#C5A059]" />
                    COMMANDER_CALLSIGN
                  </label>
                  <input 
                    type="text"
                    value={commanderName}
                    onChange={(e) => setCommanderName(e.target.value.toUpperCase())}
                    className="w-full bg-[#050505] border border-white/10 p-2.5 text-white font-mono rounded text-xs focus:border-[#C5A059]/50 focus:outline-none tracking-wider"
                    placeholder="E.G. CMD_V_SARKAR"
                    required
                  />
                  <p className="font-mono text-[8px] text-white/30 italic">
                    Operator sign-off used for audit logs and system commands.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Ground Station Dropdown */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 font-mono text-[8.5px] text-white/55 font-bold uppercase tracking-wider">
                    <Radio className="w-3.5 h-3.5 text-[#C5A059]" />
                    PRIMARY_UPLINK_GROUND_STATION
                  </label>
                  <select
                    value={groundStation}
                    onChange={(e) => setGroundStation(e.target.value)}
                    className="w-full bg-[#050505] border border-white/10 p-2.5 text-white font-mono rounded text-xs focus:border-[#C5A059]/50 focus:outline-none cursor-pointer"
                  >
                    {GROUND_STATIONS.map((gs) => (
                      <option key={gs.id} value={gs.id} className="bg-[#0c0d0f] text-white font-mono text-xs">
                        {gs.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Security Clearance Selection */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 font-mono text-[8.5px] text-white/55 font-bold uppercase tracking-wider">
                    <Shield className="w-3.5 h-3.5 text-[#C5A059]" />
                    SECURITY_CLEARANCE_LEVEL
                  </label>
                  <div className="flex gap-2">
                    {["LEVEL_1_OPERATIONAL", "LEVEL_3_CLASSIFIED", "LEVEL_4_COSMIC"].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setClearanceLevel(lvl)}
                        className={`flex-1 font-mono text-[8.5px] font-bold p-2.5 rounded border transition-all ${
                          clearanceLevel === lvl
                            ? "bg-[#C5A059]/10 border-[#C5A059] text-[#C5A059] shadow-[0_0_8px_rgba(197,160,89,0.15)]"
                            : "bg-white/[0.01] border-white/10 text-white/40 hover:text-white"
                        }`}
                      >
                        {lvl.replace("LEVEL_", "LVL_").replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Checklist Objectives Panel */}
            <div className="glass-panel rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
                <Target className="w-4 h-4 text-[#C5A059]" />
                <h3 className="font-mono text-[10px] text-white/40 font-bold tracking-widest uppercase">
                  ACTIVE_MISSION_OBJECTIVES (CHANNELS)
                </h3>
              </div>

              <div className="space-y-2.5">
                {OBJECTIVES.map((obj) => {
                  const isChecked = selectedObjectives.includes(obj.id);
                  return (
                    <div
                      key={obj.id}
                      onClick={() => toggleObjective(obj.id)}
                      className={`flex items-center justify-between p-3 border rounded-md cursor-pointer transition-all duration-200 select-none ${
                        isChecked
                          ? "bg-[#C5A059]/4 border-[#C5A059]/30 text-white"
                          : "bg-white/[0.01] border-white/10 text-white/40 hover:bg-white/[0.03] hover:text-white/80"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                          isChecked ? "bg-[#C5A059] border-[#C5A059]" : "border-white/20 bg-transparent"
                        }`}>
                          {isChecked && <Check className="w-3 h-3 text-black font-bold" />}
                        </div>
                        <span className="font-mono text-[10.5px] font-medium tracking-wide">
                          {obj.label}
                        </span>
                      </div>
                      <span className="font-mono text-[8px] opacity-40 font-semibold">{obj.id}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Panel with Synchronization Simulation */}
            <div className="glass-panel rounded-lg p-6 flex flex-col md:flex-row justify-between items-center gap-4 border border-[#C5A059]/20 bg-[#C5A059]/2">
              <div className="space-y-1 text-center md:text-left">
                <h4 className="font-mono text-xs text-[#C5A059] font-bold flex items-center justify-center md:justify-start gap-1.5">
                  <BadgeInfo className="w-3.5 h-3.5" />
                  GROUND TELEMETRY SYNC
                </h4>
                <p className="font-sans text-[10.5px] text-white/50 max-w-md leading-relaxed">
                  Saving updates will synchronize credentials directly with the ground receiving antenna stations via the virtual L-Band satellite uplink.
                </p>
              </div>

              <div className="w-full md:w-auto min-w-[200px]">
                {uplinkState === "IDLE" && (
                  <button
                    type="submit"
                    className="w-full bg-[#C5A059] hover:bg-[#D6B26A] text-black font-sans font-bold text-[10.5px] tracking-wider py-3 px-6 rounded transition-all cursor-pointer text-center uppercase"
                  >
                    SYNC CORE CREDENTIALS
                  </button>
                )}

                {uplinkState === "TRANSMITTING" && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center font-mono text-[9px] text-[#C5A059]">
                      <span className="font-bold animate-pulse">UPLINKING CORE CONFIG...</span>
                      <span className="font-bold">{uplinkProgress}%</span>
                    </div>
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#C5A059] transition-all duration-300"
                        style={{ width: `${uplinkProgress}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {uplinkState === "SUCCESS" && (
                  <div className="w-full border border-[#C5A059] bg-[#C5A059]/10 text-[#C5A059] font-mono text-[10px] font-bold py-2.5 px-4 rounded flex items-center justify-center gap-2 uppercase tracking-wider animate-fadeIn">
                    <Check className="w-4 h-4" />
                    SYNC COMPLETE // ANTENNA ONLINE
                  </div>
                )}
              </div>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
