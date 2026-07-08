import React, { useState, useEffect } from "react";
import { LogEntry } from "../types";
import { Activity, ShieldCheck, Zap } from "lucide-react";
import Galaxy from "./Galaxy";

interface DashboardViewProps {
  onNavigateToTracking: () => void;
  onNavigateToIntelligence: () => void;
}

export default function DashboardView({ onNavigateToTracking, onNavigateToIntelligence }: DashboardViewProps) {
  // Live states
  const [throughput, setThroughput] = useState(14.2);
  const [latency, setLatency] = useState(42);
  const [noiseEnhancementSplit, setNoiseEnhancementSplit] = useState(50);
  const [infraredPct, setInfraredPct] = useState(60);
  const [ultravioletPct, setUltravioletPct] = useState(40);
  const [integrityTrust, setIntegrityTrust] = useState(99.98);
  const [selectedBand, setSelectedBand] = useState<"B10" | "B11" | "FUSED">("B10");
  const [physicsDivergence, setPhysicsDivergence] = useState(0.024);
  const [logs, setLogs] = useState<LogEntry[]>([
    { timestamp: "12:42:01.004", processId: "PRC_901_ING", task: "Landsat-9 Band 10 Ingestion", confidence: 0.9995, status: "RESOLVED" },
    { timestamp: "12:42:01.128", processId: "PRC_902_PHY", task: "Radiant Energy Conservation check", confidence: 0.9942, status: "RESOLVED" },
    { timestamp: "12:42:02.045", processId: "PRC_903_SRG", task: "TIR 100m Super-Resolution run", confidence: 0.9420, status: "RUNNING" },
    { timestamp: "12:42:02.088", processId: "PRC_904_GAN", task: "PatchGAN colorization translation", confidence: 0.9875, status: "RESOLVED" },
  ]);

  // Telemetry load metrics
  const [gpuLoad, setGpuLoad] = useState(84);
  const [vramBuffer, setVramBuffer] = useState(92);
  const [networkIo, setNetworkIo] = useState(12);

  // Periodic Telemetry Simulation
  useEffect(() => {
    const telemetryInterval = setInterval(() => {
      // Jitter metrics
      setThroughput(prev => parseFloat((prev + (Math.random() - 0.5) * 0.4).toFixed(1)));
      setLatency(prev => Math.max(30, Math.min(60, prev + Math.floor((Math.random() - 0.5) * 6))));
      setGpuLoad(prev => Math.max(75, Math.min(98, prev + Math.floor((Math.random() - 0.5) * 4))));
      setVramBuffer(prev => Math.max(88, Math.min(97, prev + Math.floor((Math.random() - 0.5) * 2))));
      setNetworkIo(prev => Math.max(8, Math.min(18, prev + Math.floor((Math.random() - 0.5) * 3))));
      setIntegrityTrust(prev => parseFloat((99.9 + Math.random() * 0.09).toFixed(2)));
      setPhysicsDivergence(prev => parseFloat(Math.max(0.012, Math.min(0.045, prev + (Math.random() - 0.5) * 0.003)).toFixed(3)));

      // Jitter some logs or confidence scores
      setLogs(prev =>
        prev.map(l => {
          if (Math.random() > 0.6) {
            const confidenceChange = (Math.random() - 0.5) * 0.002;
            return {
              ...l,
              confidence: parseFloat(Math.min(1.0, l.confidence + confidenceChange).toFixed(4)),
            };
          }
          return l;
        })
      );
    }, 4000);

    return () => clearInterval(telemetryInterval);
  }, []);

  const [scanStatus, setScanStatus] = useState<string>("IDLE");
  const handleInitiateScan = () => {
    setScanStatus("SCANNING");
    setTimeout(() => {
      setScanStatus("ANALYZING");
      // Add a fresh log item
      const timeStr = new Date().toISOString().split("T")[1].substring(0, 12);
      const newLogVal: LogEntry = {
        timestamp: timeStr,
        processId: "PRC_" + Math.floor(776 + Math.random() * 100) + "_SCAN",
        task: "Dynamic High-Altitude Sweep Complete",
        confidence: 0.9992,
        status: "RESOLVED"
      };
      setLogs(prev => [newLogVal, ...prev.slice(0, 3)]);
      setTimeout(() => {
        setScanStatus("SUCCESS");
        setTimeout(() => setScanStatus("IDLE"), 2000);
      }, 1500);
    }, 1500);
  };

  return (
    <div className="space-y-8 animate-fadeIn relative overflow-hidden">
      {/* Immersive Galaxy Background */}
      <div className="absolute inset-0 -z-10 w-full h-[600px] pointer-events-none opacity-25">
        <Galaxy 
          mouseRepulsion={true}
          mouseInteraction={true}
          density={1.5}
          glowIntensity={0.6}
          saturation={0.7}
          hueShift={120}
        />
      </div>
      {/* HUD Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C5A059] shadow-[0_0_8px_#C5A059] animate-pulse"></span>
            <span className="font-mono text-[10px] tracking-wider text-white/45 uppercase">PIPELINE_STATUS: ACTIVE_PROCESSING</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-[0.05em] text-[#C5A059] drop-shadow-[0_0_12px_rgba(197,160,89,0.15)] mt-1.5 serif-title italic">
            AETHERIS_OS
          </h2>
        </div>
        <div className="flex gap-4">
          <div className="glass-panel p-3 border border-white/10 rounded-md min-w-[120px]">
            <p className="font-mono text-[10px] text-white/40 font-bold uppercase tracking-widest">THROUGHPUT</p>
            <p className="font-mono text-lg text-[#C5A059] font-medium">{throughput} TB/s</p>
          </div>
          <div className="glass-panel p-3 border border-white/10 rounded-md min-w-[120px]">
            <p className="font-mono text-[10px] text-white/40 font-bold uppercase tracking-widest">MODEL_LATENCY</p>
            <p className="font-mono text-lg text-white/80 font-medium">{latency}ms</p>
          </div>
        </div>
      </div>

      {/* Hero Header Introduction (Screen 1 Title section style) */}
      <div className="text-center max-w-4xl mx-auto py-12 px-4 space-y-6">
        <div className="inline-block border border-[#C5A059]/40 bg-[#C5A059]/10 text-[#C5A059] font-mono text-[11px] font-bold px-4 py-1.5 rounded-sm shadow-[0_0_10px_rgba(197,160,89,0.15)] uppercase tracking-wider">
          🛰️ DEEP-SPACE INTELLIGENCE ACTIVE
        </div>
        <h1 className="text-4.5xl md:text-6xl font-light tracking-tight text-white leading-tight serif-title">
          Transform <span className="italic text-[#C5A059] font-normal">Infrared</span> Satellite <br />
          Data into Intelligent <span className="text-[#C5A059] italic font-normal">Earth Insights</span>
        </h1>
        <p className="text-white/60 text-sm md:text-base max-w-2xl mx-auto leading-relaxed font-sans font-light">
          Decentralized planetary monitoring using high-fidelity spectral analysis and autonomous AI pipelines for the next era of Earth research.
        </p>
        <div className="flex flex-wrap justify-center gap-4 pt-4">
          <button 
            onClick={onNavigateToTracking} 
            className="bg-[#C5A059] text-black font-sans text-xs font-bold tracking-widest px-8 py-3.5 hover:bg-[#D6B26A] transition-all duration-300 shadow-[0_0_18px_rgba(197,160,89,0.25)] rounded-sm active:scale-95"
          >
            MISSION START
          </button>
          <button 
            onClick={onNavigateToIntelligence} 
            className="border border-white/15 text-white/70 hover:text-white hover:border-[#C5A059] bg-transparent font-sans text-xs tracking-widest px-8 py-3.5 transition-all duration-300 rounded-sm active:scale-95"
          >
            AI INTELLIGENCE LAB
          </button>
        </div>
      </div>

      {/* Grid Layout: Stage 1 and Stage 2 Processing (Screen 2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Stage 1: Thermal Super-Resolution */}
        <div className="glass-panel rounded-lg p-6 relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="font-mono text-[10px] bg-[#C5A059]/10 text-[#C5A059] px-2.5 py-1 border border-[#C5A059]/30 font-bold uppercase tracking-wider rounded-sm">STAGE_01</span>
                <h3 className="text-xl text-[#e0e3e5] mt-3 serif-title italic font-medium">TIR Super-Resolution</h3>
                <p className="text-xs text-white/50 mt-1">Landsat-9 Band 10 thermal downscaling (200m → 100m)</p>
              </div>
              <div className="text-right font-mono text-xs text-white/40">
                <p className="text-[#C5A059] font-bold">MODEL: DUAL-GAN</p>
                <p className="opacity-60">RESOLUTION: 100m</p>
              </div>
            </div>
 
            {/* Split Screen interactive image comparison */}
            <div className="relative aspect-video bg-[#0b0f10] rounded border border-white/10 overflow-hidden group">
              <img 
                className="absolute inset-0 w-full h-full object-cover select-none" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDGPH-YV0nv63fKATIRrIv_AcyGP-6oe7Bcp5zk0-rsynFh5SHgleJHDNl-edG6CLMnxhL8NHUp4HlJyynhA6-51tqX8_3p1uC-0nZOIEu4NbmRg0WDXeo8pbIz_MNEnYd8EClmP2Y8AmUH-x2eVqIx9CBILSVBH0fqf6cfO2o935tPRzQXmbPyDJLPrbfiEFA0TtORo2ARWrjS4nUEqyd8RgAhHuG5SMYRgE_77mkDc-UBpdb4cSsTDMoBL92QbFxmvGc3clXkQyoa" 
                alt="Original"
                referrerPolicy="no-referrer"
              />
              
              {/* Blur/grain simulation overlay for left noisy side */}
              <div 
                className="absolute inset-y-0 left-0 overflow-hidden" 
                style={{ width: `${noiseEnhancementSplit}%` }}
              >
                <div className="absolute inset-y-0 left-0 w-[400px] h-[300px] filter saturate-[0.4] brightness-75 bg-[#C5A059]/5 mix-blend-color-dodge pointer-events-none"></div>
                <div className="absolute inset-0 bg-transparent" style={{ backdropFilter: "blur(4px) contrast(1.1)" }}></div>
                <img 
                  className="absolute inset-0 max-w-none w-full h-full object-cover select-none pointer-events-none filter saturate-[0.6] grayscale opacity-80"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDGPH-YV0nv63fKATIRrIv_AcyGP-6oe7Bcp5zk0-rsynFh5SHgleJHDNl-edG6CLMnxhL8NHUp4HlJyynhA6-51tqX8_3p1uC-0nZOIEu4NbmRg0WDXeo8pbIz_MNEnYd8EClmP2Y8AmUH-x2eVqIx9CBILSVBH0fqf6cfO2o935tPRzQXmbPyDJLPrbfiEFA0TtORo2ARWrjS4nUEqyd8RgAhHuG5SMYRgE_77mkDc-UBpdb4cSsTDMoBL92QbFxmvGc3clXkQyoa" 
                  alt="Original Grain"
                  style={{ width: "100%", height: "100%" }}
                  referrerPolicy="no-referrer"
                />
              </div>
 
              {/* Slider boundary bar */}
              <div 
                className="absolute inset-y-0 w-0.5 bg-[#C5A059] cursor-ew-resize flex items-center justify-center shadow-[0_0_10px_#C5A059]"
                style={{ left: `${noiseEnhancementSplit}%` }}
              >
                <div className="w-4 h-4 rounded-full bg-[#0a0a0a] border border-[#C5A059] flex items-center justify-center shadow-lg pointer-events-none">
                  <div className="w-1 h-1 rounded-full bg-[#C5A059]"></div>
                </div>
              </div>
 
              {/* Slider Input overlay */}
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={noiseEnhancementSplit} 
                onChange={(e) => setNoiseEnhancementSplit(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
              />
 
              {/* Overlays */}
              <div className="absolute top-3 left-3 bg-[#0a0a0a]/90 border border-white/10 px-2.5 py-1 text-[9px] font-mono tracking-wider text-white/50">INPUT: 200m TIR</div>
              <div className="absolute bottom-3 right-3 bg-[#0a0a0a]/90 border border-[#C5A059]/40 px-2.5 py-1 text-[9px] font-mono tracking-wider text-[#C5A059] font-semibold">SUPER-RESOLVED: 100m TIR</div>
            </div>
          </div>
 
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-white/[0.02] border border-white/10 rounded-sm">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-mono text-[9px] text-white/45 font-bold">PSNR (TIR)</span>
                  <span className="font-mono text-[10px] text-[#C5A059] font-bold">28.4 dB</span>
                </div>
                <div className="w-full h-1 bg-white/5">
                  <div className="h-full bg-[#C5A059] transition-all duration-500" style={{ width: "84%" }}></div>
                </div>
              </div>
              <div className="p-3 bg-white/[0.02] border border-white/10 rounded-sm">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-mono text-[9px] text-white/45 font-bold">SSIM (TIR)</span>
                  <span className="font-mono text-[10px] text-white/80 font-bold">0.924</span>
                </div>
                <div className="w-full h-1 bg-white/5">
                  <div className="h-full bg-white/40 transition-all duration-500" style={{ width: "92%" }}></div>
                </div>
              </div>
            </div>
            {/* Interactive hint */}
            <p className="font-mono text-[9px] text-center text-white/30 italic">
              Slide to compare simulated 200m low-resolution thermal grid vs. physics-constrained 100m super-resolved output.
            </p>
          </div>
        </div>
        {/* Stage 2: TIR Colorization */}
        <div className="glass-panel glass-edge rounded-lg p-6 relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="font-mono text-[10px] bg-[#C5A059]/10 text-[#C5A059] px-2.5 py-1 border border-[#C5A059]/30 font-bold uppercase tracking-wider rounded-sm">STAGE_02</span>
                <h3 className="text-xl text-[#e0e3e5] mt-3 serif-title italic font-medium">TIR Colorization</h3>
                <p className="text-xs text-white/50 mt-1">Cross-spectral translation (100m TIR → 100m RGB)</p>
              </div>
              <div className="text-right font-mono text-xs text-white/40">
                <p className="text-[#C5A059] font-bold">FID SCORE: 24.8</p>
                <p className="opacity-60 font-medium text-[10px]">INFERENCE: 32ms</p>
              </div>
            </div>
 
            {/* Static high quality display */}
            <div className="relative aspect-video bg-[#0b0f10] rounded border border-white/10 overflow-hidden flex items-center justify-center">
              <img 
                className="w-full h-full object-cover filter brightness-110 saturate-[1.4]" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuC6JzTBIWcYUxHI8hSkWEtDPKrWP1LrCl0h67-cBJAVBrWprIUhfzjiefG-9pew-9djFPcG-pf0EZDvif64kcUX1dufHoM9iERXFqldJFNC_6g7E1rvNF2xYtBD5amIYTqOinXzz6ob-FjXFhAs30N2LYH7HrJHilRj9K4NvfgFlnwmSBf_4FoAvogj6NARaNPwoB5ms5gu3CbG7BEZgG_tGhkccv-LKD9J0pr0S3_qS0SQc10XGVuh1rYfmybmHM35XqEPn0wEg-wD" 
                alt="Infrared Spectrum Colorized"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/70 via-transparent to-[#0a0a0a]/10"></div>
              
              <div className="absolute top-3 right-3 flex gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C5A059] shadow-[0_0_8px_#C5A059] animate-pulse"></span>
                <span className="w-2.5 h-2.5 rounded-sm bg-white/40 shadow-[0_0_8px_rgba(255,255,255,0.4)] animate-pulse" style={{ animationDelay: "0.4s" }}></span>
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C5A059]/40 shadow-[0_0_8px_rgba(197,160,89,0.4)] animate-pulse" style={{ animationDelay: "0.8s" }}></span>
              </div>
 
              <div className="absolute bottom-0 inset-x-0 p-3 bg-[#0a0a0a]/90 backdrop-blur-sm border-t border-white/10 flex justify-between items-center">
                <span className="font-mono text-[9px] uppercase tracking-widest text-[#C5A059] font-bold">PHYSICS_CONSTRAINED_RGB</span>
                <span className="font-mono text-[10px] text-white/70">Landsat-9 TIR-1 Output</span>
              </div>
            </div>
          </div>
 
          <div className="mt-5 space-y-4">
            {/* Interactive sliders for physics tuning */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-white/40 font-bold w-24">RADIANT BIAS</span>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={infraredPct}
                  onChange={(e) => setInfraredPct(Number(e.target.value))}
                  className="flex-1 h-1 rounded-full bg-white/5 appearance-none cursor-pointer accent-[#C5A059]"
                />
                <span className="font-mono text-[11px] text-[#e5e5e5] w-8 text-right font-medium">{infraredPct}%</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-white/40 font-bold w-24">ENERGY SPLIT</span>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={ultravioletPct}
                  onChange={(e) => setUltravioletPct(Number(e.target.value))}
                  className="flex-1 h-1 rounded-full bg-white/5 appearance-none cursor-pointer accent-[#C5A059]"
                />
                <span className="font-mono text-[11px] text-[#e5e5e5] w-8 text-right font-medium">{ultravioletPct}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inline Section: Pipeline logs & Compute Cluster status (Screen 2 metrics block) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pipeline Live Feed table */}
        <div className="lg:col-span-8 glass-panel rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg text-[#e5e5e5] serif-title italic font-medium">Spectral Pipeline Feed</h3>
              <div className="flex gap-2">
                <button className="font-mono text-[10px] border border-white/10 hover:border-[#C5A059] hover:text-[#C5A059] text-white/50 px-3 py-1 bg-white/[0.01] rounded-sm active:scale-95 transition-all">
                  FILTERS
                </button>
                <button className="font-mono text-[10px] border border-white/10 hover:border-[#C5A059] hover:text-[#C5A059] text-white/50 px-3 py-1 bg-white/[0.01] rounded-sm active:scale-95 transition-all">
                  EXPORT_JSON
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10 text-white/30">
                    <th className="pb-3 font-mono text-[10px] uppercase font-bold tracking-widest">TIMESTAMP</th>
                    <th className="pb-3 font-mono text-[10px] uppercase font-bold tracking-widest">PROCESS_ID</th>
                    <th className="pb-3 font-mono text-[10px] uppercase font-bold tracking-widest">NODE_TASK</th>
                    <th className="pb-3 font-mono text-[10px] uppercase font-bold tracking-widest">CONFIDENCE</th>
                    <th className="pb-3 font-mono text-[10px] uppercase font-bold tracking-widest">STATUS</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs divide-y divide-white/5">
                  {logs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 text-white/50">{log.timestamp}</td>
                      <td className="py-3.5 text-[#C5A059] font-bold">{log.processId}</td>
                      <td className="py-3.5 text-white/80">{log.task}</td>
                      <td className="py-3.5 text-[#C5A059] font-medium">{(log.confidence * 100).toFixed(2)}%</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded-sm border font-bold text-[9px] ${
                          log.status === "RESOLVED" 
                            ? "bg-[#C5A059]/10 text-[#C5A059] border-[#C5A059]/30" 
                            : "bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse"
                        }`}>
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Compute loads & Integrity status */}
        <div className="lg:col-span-4 flex flex-col gap-6 justify-between">
          
          {/* Compute Load gauge cards */}
          <div className="glass-panel rounded-lg p-6 flex-1 space-y-5">
            <h3 className="font-mono text-[10px] text-white/40 font-bold tracking-widest uppercase">COMPUTE_CLUSTER_LOAD</h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between font-mono text-xs text-white/70 mb-1.5">
                  <span>GPU_A100_01</span>
                  <span className="text-[#C5A059] font-bold">{gpuLoad}%</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-[#C5A059] shadow-[0_0_6px_#C5A059]" style={{ width: `${gpuLoad}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-xs text-white/70 mb-1.5">
                  <span>VRAM_BUFFER</span>
                  <span className="text-white/80 font-bold">{vramBuffer}%</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-white/30" style={{ width: `${vramBuffer}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-xs text-white/70 mb-1.5">
                  <span>NETWORK_I/O</span>
                  <span className="text-white/50 font-bold">{networkIo}%</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-white/10" style={{ width: `${networkIo}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Integrity Check box */}
          <div className="glass-panel rounded-lg p-6 border border-[#C5A059]/20 bg-[#C5A059]/5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-2.5">
                <ShieldCheck className="text-[#C5A059] w-5 h-5" />
                <h3 className="font-mono text-xs text-[#C5A059] font-bold tracking-widest uppercase">INTEGRITY_CHECK</h3>
              </div>
              <p className="text-xs text-white/60 leading-relaxed">
                Validation cycle complete. No adversarial patterns or telemetry hallucinations detected in current stream.
              </p>
            </div>
            
            <div className="flex items-baseline gap-2 mt-4">
              <span className="font-mono text-2xl text-[#C5A059] font-bold">{integrityTrust}%</span>
              <span className="font-mono text-[9px] text-white/40 font-bold uppercase tracking-wider">TRUST_SCORE</span>
            </div>
          </div>
        </div>

      </div>

      {/* Landsat-9 Band Fusion & ML Validation Curves */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Landsat-9 Band Fusion Matrix */}
        <div className="md:col-span-6 glass-panel rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="font-mono text-[10px] bg-[#C5A059]/10 text-[#C5A059] px-2.5 py-1 border border-[#C5A059]/30 font-bold uppercase tracking-wider rounded-sm">FUSION_MATRIX</span>
                <h3 className="text-xl text-[#e0e3e5] mt-3 serif-title italic font-medium">Landsat-9 Band Fusion</h3>
                <p className="text-xs text-white/50 mt-1">Select channel configurations to verify local radiant energy alignment</p>
              </div>
            </div>

            {/* Band selector buttons */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setSelectedBand("B10")}
                className={`flex-1 font-mono text-[9px] font-bold py-2 rounded text-center transition-all cursor-pointer border ${
                  selectedBand === "B10"
                    ? "bg-[#C5A059]/15 text-[#C5A059] border-[#C5A059]/40 shadow-inner"
                    : "border-white/5 text-white/40 hover:text-white/60"
                }`}
              >
                BAND 10 (10.9μm)
              </button>
              <button
                onClick={() => setSelectedBand("B11")}
                className={`flex-1 font-mono text-[9px] font-bold py-2 rounded text-center transition-all cursor-pointer border ${
                  selectedBand === "B11"
                    ? "bg-[#C5A059]/15 text-[#C5A059] border-[#C5A059]/40 shadow-inner"
                    : "border-white/5 text-white/40 hover:text-white/60"
                }`}
              >
                BAND 11 (12.0μm)
              </button>
              <button
                onClick={() => setSelectedBand("FUSED")}
                className={`flex-1 font-mono text-[9px] font-bold py-2 rounded text-center transition-all cursor-pointer border ${
                  selectedBand === "FUSED"
                    ? "bg-[#38bdf8]/15 text-[#38bdf8] border-[#38bdf8]/40 shadow-inner"
                    : "border-white/5 text-white/40 hover:text-white/60"
                }`}
              >
                FUSED TIR1-RGB
              </button>
            </div>

            {/* Detail explanation based on active selected band */}
            <div className="p-4 bg-white/[0.015] border border-white/5 rounded-md min-h-[120px] flex flex-col justify-between">
              {selectedBand === "B10" && (
                <>
                  <p className="text-xs text-white/70 leading-relaxed font-sans font-light">
                    <strong>Band 10 (TIRS-2 thermal channel)</strong> provides the primary radiant temperature data. Input resolution is 200m; downscaled locally in memory to 100m. Conservational energy constraint keeps divergence under limit.
                  </p>
                  <div className="flex justify-between items-center text-[10px] font-mono text-white/40 pt-2 border-t border-white/5">
                    <span>THERMAL CALIBRATION: K1 = 774.89, K2 = 1321.08</span>
                    <span className="text-[#C5A059] font-bold">ACTIVE</span>
                  </div>
                </>
              )}
              {selectedBand === "B11" && (
                <>
                  <p className="text-xs text-white/70 leading-relaxed font-sans font-light">
                    <strong>Band 11 (TIRS-2 thermal channel 2)</strong> provides secondary brightness temperatures, useful for split-window atmospheric corrections. Fused in dual decoder heads to refine structural textures.
                  </p>
                  <div className="flex justify-between items-center text-[10px] font-mono text-white/40 pt-2 border-t border-white/5">
                    <span>THERMAL CALIBRATION: K1 = 480.89, K2 = 1201.14</span>
                    <span className="text-white/60 font-bold">READY</span>
                  </div>
                </>
              )}
              {selectedBand === "FUSED" && (
                <>
                  <p className="text-xs text-white/70 leading-relaxed font-sans font-light">
                    <strong>Fused Multi-Spectral Mode</strong> binds the super-resolved Band 10 thermal layer directly into the optical channels (Red, Green, Blue) using cross-attention matrices, producing the final high-resolution colorized tile.
                  </p>
                  <div className="flex justify-between items-center text-[10px] font-mono text-white/40 pt-2 border-t border-white/5">
                    <span>FUSION WEIGHTING: Alpha = 0.65</span>
                    <span className="text-[#38bdf8] font-bold">NOMINAL</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="p-3 bg-white/[0.01] border border-white/5 rounded-sm">
              <span className="block font-mono text-[9px] text-white/45 font-bold uppercase">PHYSICS DIVERGENCE</span>
              <span className="font-mono text-lg text-[#C5A059] font-medium mt-0.5">{physicsDivergence}%</span>
            </div>
            <div className="p-3 bg-white/[0.01] border border-white/5 rounded-sm">
              <span className="block font-mono text-[9px] text-white/45 font-bold uppercase">EMISSIVITY CONSTRAINT</span>
              <span className="font-mono text-lg text-emerald-400 font-medium mt-0.5">ACTIVE</span>
            </div>
          </div>
        </div>

        {/* Dual-GAN Validation Curves */}
        <div className="md:col-span-6 glass-panel rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-2">
              <div>
                <span className="font-mono text-[10px] bg-[#C5A059]/10 text-[#C5A059] px-2.5 py-1 border border-[#C5A059]/30 font-bold uppercase tracking-wider rounded-sm">VALIDATION_CURVES</span>
                <h3 className="text-xl text-[#e0e3e5] mt-3 serif-title italic font-medium">Model Convergence Curves</h3>
                <p className="text-xs text-white/50 mt-1">Validation PSNR (dB) vs. Generative FID over training epochs</p>
              </div>
            </div>

            {/* Custom SVG line chart plotting training curves */}
            <div className="relative h-[130px] w-full bg-[#050607]/80 rounded border border-white/5 overflow-hidden p-2 flex items-center justify-center">
              <svg className="w-full h-full" viewBox="0 0 300 100" preserveAspectRatio="none">
                {/* Horizontal reference lines */}
                <line x1="0" y1="20" x2="300" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                <line x1="0" y1="50" x2="300" y2="50" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                <line x1="0" y1="80" x2="300" y2="80" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                
                {/* Curve 1: PSNR Rising (Gold) */}
                <path
                  d="M 10,95 Q 60,65 120,40 T 290,15"
                  fill="none"
                  stroke="#C5A059"
                  strokeWidth="2"
                />
                
                {/* Curve 2: FID Falling (Blue) */}
                <path
                  d="M 10,15 Q 80,45 150,70 T 290,82"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeDasharray="3"
                />

                {/* Dots at final epoch */}
                <circle cx="290" cy="15" r="3" fill="#fff" stroke="#C5A059" strokeWidth="1.5" />
                <circle cx="290" cy="82" r="3" fill="#fff" stroke="#38bdf8" strokeWidth="1.5" />
              </svg>
              {/* Legends overlay */}
              <div className="absolute top-2 right-2 pointer-events-none font-mono text-[8px] flex flex-col gap-1 bg-[#0A0A0A]/95 px-1.5 py-1 rounded border border-white/5">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-[#C5A059] rounded-full"></span>PSNR: 28.4 dB</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-[#38bdf8] rounded-full"></span>FID: 24.8</span>
              </div>
              <span className="absolute bottom-1 left-2 font-mono text-[8px] text-white/30">Epoch 10</span>
              <span className="absolute bottom-1 right-2 font-mono text-[8px] text-white/30">Epoch 100</span>
            </div>
          </div>

          <div className="mt-5 p-3 bg-white/[0.01] border border-white/5 rounded-sm text-center">
            <p className="font-mono text-[9px] text-white/40 italic">
              Model achieves structural convergence and radiometric balance at Epoch 80.
            </p>
          </div>
        </div>

      </div>

      {/* Ready for Deployment section (Globe Simulation Visualizer) */}
      <div className="glass-panel rounded-lg p-8 relative overflow-hidden text-center space-y-6 animate-fadeIn">
        <div className="absolute inset-0 bg-[#0a0a0a] opacity-35 pointer-events-none"></div>
        
        {/* Subtle space layout pattern background overlay */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full border border-[#C5A059]/5 pointer-events-none gold-pulse-ambient"></div>
        
        <h2 className="text-2xl md:text-3xl font-light tracking-tight text-white serif-title">
          Ready for <span className="italic text-[#C5A059]">Deployment</span>?
        </h2>
        <p className="text-white/60 text-xs md:text-sm max-w-xl mx-auto leading-relaxed font-sans font-light">
          Access the AETHERIS terminal to begin configuring your satellite mission parameters, target locations, and advanced AI filtering models.
        </p>

        {/* Simulated holographic scanner container */}
        <div className="max-w-2xl mx-auto border border-white/10 bg-white/[0.01] rounded-md p-6 relative group overflow-hidden">
          {/* Pulsing visual scope rings */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] md:w-[450px] md:h-[450px] rounded-full border border-[#C5A059]/5 animate-ping pointer-events-none" style={{ animationDuration: "12s" }}></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] md:w-[280px] md:h-[280px] rounded-full border border-white/5 pointer-events-none"></div>

          {/* Interactive button that trigger a beautiful satellite sweep animation */}
          <div className="relative py-12 flex flex-col items-center justify-center space-y-4">
            
            {scanStatus === "IDLE" && (
              <button 
                onClick={handleInitiateScan}
                className="bg-transparent border border-[#C5A059] text-[#C5A059] hover:bg-[#C5A059]/10 font-mono text-xs font-bold tracking-wider px-6 py-3 shadow-[0_0_15px_rgba(197,160,89,0.15)] active:scale-95 transition-all rounded-sm"
              >
                INITIALIZE_TERMINAL
              </button>
            )}

            {scanStatus === "SCANNING" && (
              <div className="flex flex-col items-center space-y-3">
                <div className="w-10 h-10 border-4 border-t-[#C5A059] border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
                <p className="font-mono text-xs text-[#C5A059] tracking-widest animate-pulse font-semibold">LOCKING SATELLITE APERTURE...</p>
              </div>
            )}

            {scanStatus === "ANALYZING" && (
              <div className="flex flex-col items-center space-y-3">
                <div className="w-12 h-1 bg-white/5 rounded-full overflow-hidden flex">
                  <div className="h-full bg-[#C5A059] animate-pulse w-full"></div>
                </div>
                <p className="font-mono text-xs text-[#C5A059] tracking-widest animate-pulse font-semibold font-bold">AI SENSOR INTEGRITY ANALYSIS...</p>
              </div>
            )}

            {scanStatus === "SUCCESS" && (
              <div className="flex flex-col items-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-[#C5A059]/20 border border-[#C5A059] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#C5A059] text-base font-bold">check</span>
                </div>
                <p className="font-mono text-xs text-[#C5A059] tracking-widest font-bold">TERMINAL CONNECTED: SUCCESS</p>
              </div>
            )}

            <div className="text-[10px] font-mono text-white/35 mt-2 uppercase tracking-wide">
              LAT: 51.5074° N | LONG: 0.1278° W
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
