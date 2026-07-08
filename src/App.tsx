import React, { useState } from "react";
import DashboardView from "./components/DashboardView";
import TrackingView from "./components/TrackingView";
import IntelligenceView from "./components/IntelligenceView";
import SatelliteTrackerView from "./components/SatelliteTrackerView";
import CmeDetectorView from "./components/CmeDetectorView";
import ProfileView from "./components/ProfileView";
import GatewayView from "./components/GatewayView";
import { LayoutDashboard, Radio, Brain, Settings, HelpCircle, User, ShieldAlert, Crosshair, Sun, Palette } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "tracking" | "intelligence" | "tracker" | "cme" | "profile">("dashboard");
  const [userRole, setUserRole] = useState<"admin" | "guest" | null>(null);

  // Simple quick stats shown at the sidebar
  const [antennaStatus] = useState("LINK_NOMINAL");

  // Dynamic profile and mission state
  const [missionName, setMissionName] = useState("ALPHA-9 // MULTI-SAT");
  const [commanderName, setCommanderName] = useState("CMD_V_SARKAR");
  const [commanderAvatar, setCommanderAvatar] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAbnAUmx6RKSyaCxwEAi9RnR-u6pNGNvlf3-k-yHobnLQwvA2ysoggQTwlRswy3Jm8pXKCgAAjaP-oyikENPuZqfhA2z4dejl_IGAdokjyWloeFtsTOwZysUmmGcCrN07lWE5SVCiR-muy9hCx2PJTqnFgEp9p5WQzMx0-ZYMTQVL6a7ftR5wc00-WZSrEorf8gnbtxDO24FbXHJyXim7caecA6J1lGalIeo08xuTopSpIq8NxfeHimh3jf-PdlgF0rmZYX8vtoXi4B"
  );

  if (!userRole) {
    return <GatewayView onSelectRole={(role) => setUserRole(role)} />;
  }

  return (
    <div className="min-h-screen text-[#e5e5e5] bg-[#0a0a0a] flex flex-col md:flex-row relative font-sans">
      
      {/* Decorative cosmic gold nebula lighting effect background */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#C5A059]/3 rounded-full filter blur-[120px] pointer-events-none gold-pulse-ambient"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#C5A059]/2 rounded-full filter blur-[120px] pointer-events-none gold-pulse-ambient" style={{ animationDelay: "3s" }}></div>

      {/* Cyber Aerospace Left Sidebar */}
      <aside className="w-full md:w-[280px] bg-[#0A0A0A] border-r border-white/10 flex flex-col justify-between shrink-0 z-10">
        <div>
          {/* Brand HUD Element */}
          <div className="p-6 border-b border-white/10">
            <div className="flex flex-col gap-1">
              <h1 className="serif-title text-2xl tracking-widest text-[#C5A059] uppercase font-semibold">
                Aetheris
              </h1>
              <p className="font-mono text-[9px] text-white/40 font-bold uppercase tracking-widest mt-0.5">
                {missionName}
              </p>
            </div>
          </div>

          {/* User Profile HUD */}
          <div 
            onClick={() => {
              if (userRole === "admin") {
                setActiveTab("profile");
              } else {
                alert("ACCESS DENIED: COMMANDER UPLINK ACCESS REQUIRED");
              }
            }}
            className={`px-6 py-4 border-b border-white/10 flex items-center gap-3 bg-white/[0.02] hover:bg-white/[0.06] cursor-pointer transition-all group ${
              activeTab === "profile" ? "bg-white/[0.08]" : ""
            }`}
            title={userRole === "admin" ? "Edit Commander & Mission Details" : "Public Mode - Read Only"}
          >
            <div className="relative">
              <img 
                src={commanderAvatar} 
                alt="Diagnostics Commander"
                className="w-10 h-10 rounded-full border border-[#C5A059]/40 object-cover group-hover:border-[#C5A059] transition-all"
                referrerPolicy="no-referrer"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#C5A059] border-2 border-[#0A0A0A] rounded-full"></span>
            </div>
            <div>
              <p className="serif-title text-xs font-bold text-white tracking-wide group-hover:text-[#C5A059] transition-all">{commanderName}</p>
              <p className="font-sans text-[8px] text-[#C5A059] tracking-widest uppercase font-semibold">
                {userRole === "admin" ? "COMMANDER" : "PUBLIC OBSERVER"}
              </p>
            </div>
          </div>

          {/* Sidebar Navigation */}
          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center justify-between px-5 py-3 rounded font-mono text-xs tracking-wider transition-all uppercase ${
                activeTab === "dashboard"
                  ? "active-nav text-white font-bold"
                  : "text-[#e5e5e5]/50 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4 text-[#C5A059]" />
                <span className="tracking-wide">Mission Center</span>
              </div>
              <span className="text-[9px] opacity-40">01</span>
            </button>

            <button
              onClick={() => setActiveTab("tracking")}
              className={`w-full flex items-center justify-between px-5 py-3 rounded font-mono text-xs tracking-wider transition-all uppercase ${
                activeTab === "tracking"
                  ? "active-nav text-white font-bold"
                  : "text-[#e5e5e5]/50 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Radio className="w-4 h-4 text-[#C5A059]" />
                <span className="tracking-wide">Ground Tracking</span>
              </div>
              <span className="text-[9px] opacity-40">02</span>
            </button>

            <button
              onClick={() => setActiveTab("intelligence")}
              className={`w-full flex items-center justify-between px-5 py-3 rounded font-mono text-xs tracking-wider transition-all uppercase ${
                activeTab === "intelligence"
                  ? "active-nav text-white font-bold"
                  : "text-[#e5e5e5]/50 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Brain className="w-4 h-4 text-[#C5A059]" />
                <span className="tracking-wide">AI intelligence lab</span>
              </div>
              <span className="text-[9px] opacity-40">03</span>
            </button>

            <button
              onClick={() => setActiveTab("tracker")}
              className={`w-full flex items-center justify-between px-5 py-3 rounded font-mono text-xs tracking-wider transition-all uppercase ${
                activeTab === "tracker"
                  ? "active-nav text-white font-bold"
                  : "text-[#e5e5e5]/50 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Crosshair className="w-4 h-4 text-[#C5A059]" />
                <span className="tracking-wide">Satellite Tracker</span>
              </div>
              <span className="text-[9px] opacity-40">04</span>
            </button>

            <button
              onClick={() => setActiveTab("cme")}
              className={`w-full flex items-center justify-between px-5 py-3 rounded font-mono text-xs tracking-wider transition-all uppercase ${
                activeTab === "cme"
                  ? "active-nav text-white font-bold"
                  : "text-[#e5e5e5]/50 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Sun className="w-4 h-4 text-[#C5A059]" />
                <span className="tracking-wide">Aditya-L1 CME Monitor</span>
              </div>
            </button>

            {userRole === "admin" && (
              <button
                onClick={() => setActiveTab("profile")}
                className={`w-full flex items-center justify-between px-5 py-3 rounded font-mono text-xs tracking-wider transition-all uppercase ${
                  activeTab === "profile"
                    ? "active-nav text-white font-bold"
                    : "text-[#e5e5e5]/50 hover:text-white hover:bg-white/[0.02]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-[#C5A059]" />
                  <span className="tracking-wide">System Profile</span>
                </div>
                <span className="text-[9px] opacity-40">05</span>
              </button>
            )}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="p-4 border-t border-white/10 space-y-4">
          
          {/* Local network state indicator */}
          <div className="bg-white/[0.02] border border-white/10 p-3 rounded-md text-[10px]">
            <div className="flex justify-between items-center mb-1">
              <span className="font-mono text-white/40">ANTENNA_STN</span>
              <span className="font-mono text-[#C5A059] font-bold">ONLINE</span>
            </div>
            <p className="font-mono text-[9px] text-[#C5A059]/80 truncate">{antennaStatus}</p>
          </div>

          <div className="flex justify-between text-white/40 text-xs">
            <button 
              onClick={() => {
                setUserRole(null);
                setActiveTab("dashboard");
              }}
              className="p-2 hover:bg-white/[0.03] rounded hover:text-white transition-all flex items-center gap-1.5 font-mono text-[9px] text-[#C5A059] font-bold"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              EXIT_SESSION
            </button>
            <button 
              onClick={() => alert("AETHERIS OS v2.4. Help documentation is live inside the Intelligence Lab workspace.")}
              className="p-2 hover:bg-white/[0.03] rounded hover:text-white transition-all flex items-center gap-1.5 font-mono text-[9px]"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              SUPPORT
            </button>
          </div>
        </div>
      </aside>

      {/* Main Contents view */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto z-10 max-w-7xl mx-auto w-full">
        {activeTab === "dashboard" && (
          <DashboardView 
            onNavigateToTracking={() => setActiveTab("tracking")} 
            onNavigateToIntelligence={() => setActiveTab("intelligence")} 
          />
        )}
        {activeTab === "tracking" && <TrackingView />}
        {activeTab === "intelligence" && <IntelligenceView />}
        {activeTab === "tracker" && <SatelliteTrackerView />}
        {activeTab === "cme" && <CmeDetectorView />}
        {activeTab === "profile" && (
          <ProfileView 
            missionName={missionName} 
            setMissionName={setMissionName} 
            commanderName={commanderName} 
            setCommanderName={setCommanderName} 
          />
        )}
      </main>

    </div>
  );
}
