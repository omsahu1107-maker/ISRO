import React, { useState } from "react";
import { ShieldAlert, Globe, Lock, KeyRound, ArrowRight, AlertTriangle } from "lucide-react";
import Galaxy from "./Galaxy";

interface GatewayViewProps {
  onSelectRole: (role: "admin" | "guest") => void;
}

export default function GatewayView({ onSelectRole }: GatewayViewProps) {
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password === "ISRO@1969") {
      onSelectRole("admin");
    } else {
      setErrorMsg("ACCESS DENIED: INVALID DECRYPTION PASSCODE");
      setPassword("");
    }
  };

  return (
    <div className="relative min-h-screen text-[#e5e5e5] bg-[#050505] flex items-center justify-center font-sans overflow-hidden p-4">
      {/* Immersive Galaxy Background */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-45">
        <Galaxy 
          mouseRepulsion={true}
          mouseInteraction={true}
          density={1.6}
          glowIntensity={0.65}
          saturation={0.7}
          hueShift={140}
        />
      </div>

      {/* Futuristic Scan Lines and Nebula Lighting */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#C5A059]/4 rounded-full filter blur-[150px] pointer-events-none gold-pulse-ambient"></div>

      {/* Gateway Card Container */}
      <div className="relative z-10 max-w-xl w-full bg-[#0a0a0a]/80 backdrop-blur-xl border border-white/10 p-8 md:p-10 rounded-lg shadow-[0_0_50px_rgba(0,0,0,0.8)] text-center space-y-8 animate-fadeIn">
        
        {/* Brand Header */}
        <div className="space-y-2">
          <div className="inline-block border border-[#C5A059]/30 bg-[#C5A059]/5 px-3 py-1 font-mono text-[9px] font-bold text-[#C5A059] uppercase tracking-widest rounded-sm">
            📡 ORBITAL PAYLOAD GATEWAY // MAIN
          </div>
          <h1 className="serif-title text-4xl font-normal tracking-widest text-[#C5A059] drop-shadow-[0_0_8px_rgba(197,160,89,0.2)]">
            AETHERIS_OS
          </h1>
          <p className="font-mono text-[9.5px] text-white/45 tracking-widest uppercase">
            Select Uplink Station Mode to Establish Session
          </p>
        </div>

        {/* Dual Access Grid */}
        {!showPasswordInput ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Guest/Public Portal Option */}
            <button
              onClick={() => onSelectRole("guest")}
              type="button"
              className="group text-left glass-panel border border-white/10 hover:border-white/20 p-5 rounded-lg space-y-4 hover:bg-white/[0.02] active:scale-98 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="w-9 h-9 rounded-md border border-white/10 flex items-center justify-center text-white/50 group-hover:text-white group-hover:border-[#C5A059]/50 transition-all">
                <Globe className="w-5 h-5" />
              </div>
              <div className="space-y-1 pt-2">
                <h3 className="font-mono text-xs font-bold text-white tracking-wider uppercase group-hover:text-[#C5A059] transition-all">
                  Public Feed
                </h3>
                <p className="font-sans text-[10px] text-white/45 leading-relaxed font-light">
                  Standard tracking telemetry view. Restricted configuration access. No passcode needed.
                </p>
              </div>
              <span className="font-mono text-[8px] text-[#C5A059] tracking-wider font-bold inline-flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-all pt-2 uppercase">
                ESTABLISH_FEED <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>

            {/* Admin Portal Option */}
            <button
              onClick={() => setShowPasswordInput(true)}
              type="button"
              className="group text-left glass-panel border border-[#C5A059]/25 hover:border-[#C5A059]/50 p-5 rounded-lg space-y-4 hover:bg-[#C5A059]/3 active:scale-98 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="w-9 h-9 rounded-md border border-[#C5A059]/30 flex items-center justify-center text-[#C5A059] group-hover:bg-[#C5A059]/10 transition-all">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1 pt-2">
                <h3 className="font-mono text-xs font-bold text-white tracking-wider uppercase group-hover:text-[#C5A059] transition-all">
                  Commander Uplink
                </h3>
                <p className="font-sans text-[10px] text-white/45 leading-relaxed font-light">
                  Full administrative terminal. Access to mission configurations & antenna tuning parameters.
                </p>
              </div>
              <span className="font-mono text-[8px] text-[#C5A059] tracking-wider font-bold inline-flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-all pt-2 uppercase">
                AUTHORIZE_SESSION <Lock className="w-3 h-3" />
              </span>
            </button>

          </div>
        ) : (
          /* Password Form view */
          <form onSubmit={handleAdminSubmit} className="space-y-5 max-w-sm mx-auto text-left animate-fadeIn">
            
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 font-mono text-[8.5px] text-[#C5A059] font-bold uppercase tracking-wider">
                <KeyRound className="w-3.5 h-3.5" />
                ENTER_UPLINK_DECRYPTION_KEY
              </label>
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#020202] border border-[#C5A059]/30 p-3 text-white font-mono text-xs rounded focus:border-[#C5A059] focus:outline-none tracking-widest font-bold text-center uppercase"
                placeholder="••••••••••••••"
                autoFocus
                required
              />
            </div>

            {errorMsg && (
              <div className="border border-red-500/30 bg-red-500/5 p-3 rounded font-mono text-[9px] text-red-400 font-bold flex items-center gap-2 uppercase tracking-wide">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordInput(false);
                  setErrorMsg(null);
                  setPassword("");
                }}
                className="flex-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-mono text-[10px] font-bold py-3 rounded transition-all cursor-pointer text-center uppercase"
              >
                RETURN
              </button>
              
              <button
                type="submit"
                className="flex-1 bg-[#C5A059] hover:bg-[#D6B26A] text-black font-sans font-bold text-[10px] tracking-wider py-3 rounded transition-all cursor-pointer text-center uppercase"
              >
                DECRYPT & LOG_IN
              </button>
            </div>

          </form>
        )}

        {/* Footer info */}
        <div className="pt-4 border-t border-white/5 font-mono text-[8px] text-white/30 tracking-wider flex justify-between items-center uppercase">
          <span>SECURE PROTOCOL L-BAND v4.81</span>
          <span>STN: ISRO_GATE_1969</span>
        </div>

      </div>
    </div>
  );
}
