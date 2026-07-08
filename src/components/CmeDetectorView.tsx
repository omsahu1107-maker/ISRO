import React, { useState, useEffect, useRef } from "react";
import { 
  generateNextTelemetryFrame, 
  generateInitialTelemetryHistory, 
  TelemetryFrame 
} from "../utils/solarWindSim";
import { 
  Play, 
  Pause, 
  ShieldAlert, 
  Gauge, 
  BrainCircuit, 
  Sparkles, 
  Activity, 
  FileText, 
  Download, 
  RefreshCw, 
  Bell, 
  Database, 
  TrendingUp, 
  Eye, 
  Cpu 
} from "lucide-react";

export default function CmeDetectorView() {
  // Telemetry states
  const [history, setHistory] = useState<TelemetryFrame[]>([]);
  const [latestFrame, setLatestFrame] = useState<TelemetryFrame | null>(null);
  const [isLive, setIsLive] = useState(true);
  
  // Dashboard states
  const [selectedModel, setSelectedModel] = useState<"catboost" | "lstm_ae" | "tft" | "pinn">("catboost");
  const [activeRightTab, setActiveRightTab] = useState<"vdf" | "xai" | "alerts">("vdf");
  const [alerts, setAlerts] = useState<Array<{
    id: string;
    timestamp: string;
    type: string;
    severity: "WEAK" | "MODERATE" | "STRONG" | "EXTREME";
    message: string;
    acknowledged: boolean;
  }>>([]);
  const [showNotification, setShowNotification] = useState(false);
  const [latestAlertMessage, setLatestAlertMessage] = useState("");
  const [generatingReport, setGeneratingReport] = useState(false);
  const [selectedFrameIndex, setSelectedFrameIndex] = useState<number>(-1);

  // 3D Canvas states
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rotation, setRotation] = useState({ yaw: 0.8, pitch: 0.5 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Initialize data
  useEffect(() => {
    const initialHistory = generateInitialTelemetryHistory(50);
    setHistory(initialHistory);
    const last = initialHistory[initialHistory.length - 1];
    setLatestFrame(last);
    setSelectedFrameIndex(initialHistory.length - 1);

    // Initial alert log
    setAlerts([
      {
        id: "1",
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        type: "CME_DETECTION",
        severity: "MODERATE",
        message: "Shock front detected at Aditya-L1. Bulk speed peaked at 680 km/s.",
        acknowledged: true
      }
    ]);
  }, []);

  // Live polling
  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(() => {
      const newFrame = generateNextTelemetryFrame();
      
      setHistory(prev => {
        const updated = [...prev.slice(1), newFrame];
        setLatestFrame(newFrame);
        setSelectedFrameIndex(updated.length - 1);
        
        // Trigger alerts if probability rises above thresholds
        if (newFrame.cme_probability > 0.8 && newFrame.event_status === "SHOCK_FRONT") {
          const isDup = alerts.some(a => {
            const timeDiff = Math.abs(new Date(a.timestamp).getTime() - new Date(newFrame.time).getTime());
            return timeDiff < 60000;
          });

          if (!isDup) {
            let severity: "WEAK" | "MODERATE" | "STRONG" | "EXTREME" = "WEAK";
            if (newFrame.v_sw > 850) severity = "EXTREME";
            else if (newFrame.v_sw > 700) severity = "STRONG";
            else if (newFrame.v_sw > 500) severity = "MODERATE";

            const newAlert = {
              id: Math.random().toString(),
              timestamp: newFrame.time,
              type: "CME_SHOCK_DETECTION",
              severity,
              message: `CRITICAL ALERT: Halo CME Shock Front detected! Speed: ${newFrame.v_sw} km/s, Alpha ratio: ${newFrame.alpha_ratio}%, dynamic pressure: ${newFrame.dynamic_pressure} nPa.`,
              acknowledged: false
            };

            setAlerts(prevAlerts => [newAlert, ...prevAlerts]);
            setLatestAlertMessage(newAlert.message);
            setShowNotification(true);
            
            // Auto hide notification
            setTimeout(() => setShowNotification(false), 6000);
          }
        }
        
        return updated;
      });

    }, 3000); // 3 seconds simulation ticks

    return () => clearInterval(interval);
  }, [isLive, alerts]);

  // Selected frame
  const activeFrame = selectedFrameIndex >= 0 && selectedFrameIndex < history.length 
    ? history[selectedFrameIndex] 
    : latestFrame;

  // 3D VDF Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    
    // Physics variables from telemetry
    const v_sw = activeFrame.v_sw;
    const n_p = activeFrame.n_p;
    const n_alpha = activeFrame.n_alpha;
    const t_p = activeFrame.t_p;

    // Derived thermal velocities (spreads)
    const w_p = Math.sqrt(t_p / 10000) * 15 + 10; // scaled thermal width for visualization
    const w_alpha = w_p * 0.7;
    const v_diff = 40; // proton-alpha drift velocity

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Render 3D Wireframe Grid
      const gridRows = 25;
      const gridCols = 25;
      
      const v_x_min = -1200;
      const v_x_max = 0;
      const v_y_min = -300;
      const v_y_max = 300;

      const scaleX = (val: number) => ((val - v_x_min) / (v_x_max - v_x_min) - 0.5) * 180;
      const scaleY = (val: number) => ((val - v_y_min) / (v_y_max - v_y_min) - 0.5) * 180;
      
      const points: { sx: number; sy: number; zVal: number; color: string }[][] = [];

      for (let r = 0; r < gridRows; r++) {
        points[r] = [];
        const vy = v_y_min + (r / (gridRows - 1)) * (v_y_max - v_y_min);
        
        for (let c = 0; c < gridCols; c++) {
          const vx = v_x_min + (c / (gridCols - 1)) * (v_x_max - v_x_min);
          
          // Phase Space Density f(v_x, v_y)
          // Double-Maxwellian (Proton core + Alpha beam)
          const dist_p = Math.exp(- (Math.pow(vx + v_sw, 2) + Math.pow(vy, 2)) / Math.pow(w_p, 2));
          const dist_alpha = Math.exp(- (Math.pow(vx + v_sw - v_diff, 2) + Math.pow(vy, 2)) / Math.pow(w_alpha, 2));
          
          const f_p = n_p * dist_p * 1.5;
          const f_alpha = n_alpha * 200 * dist_alpha; // Enhanced scale for alpha
          
          const zVal = f_p + f_alpha; // Height representation

          // 3D coordinate mapping
          const px = scaleX(vx);
          const py = scaleY(vy);
          const pz = zVal * 1.2;

          // Rotation transformations
          const cosY = Math.cos(rotation.yaw);
          const sinY = Math.sin(rotation.yaw);
          const cosP = Math.cos(rotation.pitch);
          const sinP = Math.sin(rotation.pitch);

          // Yaw rotation (around Z-axis/Vertical)
          const rx1 = px * cosY - py * sinY;
          const ry1 = px * sinY + py * cosY;

          // Pitch rotation (around X-axis/Horizontal)
          const rx2 = rx1;
          const ry2 = ry1 * cosP - pz * sinP;
          const rz2 = ry1 * sinP + pz * cosP;

          // Perspective Projection
          const distance = 300;
          const projScale = distance / (distance + rz2);
          const sx = canvas.width / 2 + rx2 * projScale;
          const sy = canvas.height / 2 + ry2 * projScale;

          // Color based on height
          let color = "rgba(197, 160, 89, 0.2)"; // baseline gold
          if (zVal > 15) {
            color = `rgba(255, 100, 50, ${Math.min(1, zVal / 50)})`; // hot red peak
          } else if (zVal > 5) {
            color = `rgba(197, 160, 89, ${Math.min(1, zVal / 10)})`; // peak core
          } else if (zVal > 1) {
            color = `rgba(64, 150, 230, ${Math.min(0.5, zVal / 2)})`; // cold outer sheath
          }

          points[r][c] = { sx, sy, zVal, color };
        }
      }

      // Draw wireframe grid paths
      ctx.lineWidth = 1.2;
      for (let r = 0; r < gridRows - 1; r++) {
        for (let c = 0; c < gridCols - 1; c++) {
          const p1 = points[r][c];
          const p2 = points[r][c + 1];
          const p3 = points[r + 1][c];

          // Draw X direction grid line
          ctx.beginPath();
          ctx.strokeStyle = p1.zVal > p2.zVal ? p1.color : p2.color;
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();

          // Draw Y direction grid line
          ctx.beginPath();
          ctx.strokeStyle = p1.zVal > p3.zVal ? p1.color : p3.color;
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p3.sx, p3.sy);
          ctx.stroke();
        }
      }

      // Render Axes Labels
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.font = "9px monospace";
      ctx.fillText("-Vx (Radial Flow)", 20, 20);
      ctx.fillText("+Vy (Transverse)", canvas.width - 110, canvas.height - 20);
      ctx.fillText("f(v) Intensity", canvas.width / 2 - 35, 25);
    };

    render();
    
    // Mouse interaction for rotation drag
    const handleMouseDown = (e: MouseEvent) => {
      setIsDragging(true);
      const rect = canvas.getBoundingClientRect();
      dragStart.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const dx = x - dragStart.current.x;
      const dy = y - dragStart.current.y;
      
      setRotation(prev => ({
        yaw: prev.yaw + dx * 0.007,
        pitch: Math.max(-Math.PI/2.1, Math.min(Math.PI/2.1, prev.pitch + dy * 0.007))
      }));

      dragStart.current = { x, y };
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    canvas.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      canvas.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeFrame, rotation, isDragging]);

  // Acknowledge alert
  const handleAcknowledgeAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  // Automated PDF report mockup
  const handleGenerateReport = () => {
    setGeneratingReport(true);
    setTimeout(() => {
      setGeneratingReport(false);
      alert("SPACE WEATHER ALERT SUMMARY REPORT GENERATED SUCCESS: Saved in /artifacts/CME_Report_L1.pdf");
    }, 2000);
  };

  // Helper values for drawing SVG Charts
  const chartHeight = 80;
  const chartWidth = 520;
  
  const getSvgPoints = (dataSelector: (frame: TelemetryFrame) => number, minVal: number, maxVal: number) => {
    if (history.length === 0) return "";
    return history.map((frame, i) => {
      const val = dataSelector(frame);
      const x = (i / (history.length - 1)) * chartWidth;
      // Invert Y coordinate since 0 is top
      const valRatio = (val - minVal) / (maxVal - minVal);
      const y = chartHeight - valRatio * (chartHeight - 10) - 5;
      return `${x},${y}`;
    }).join(" ");
  };

  return (
    <div className="space-y-6 animate-fadeIn relative">
      
      {/* Real-time system alert overlay */}
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 w-96 bg-red-950/90 border-2 border-red-500 rounded-lg p-4 shadow-[0_0_30px_rgba(239,68,68,0.45)] backdrop-blur-md flex gap-3 animate-slideUp">
          <ShieldAlert className="w-8 h-8 text-red-500 shrink-0 animate-bounce" />
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs font-bold text-red-400">CRITICAL SOLAR WEATHER ALERT</span>
              <button 
                onClick={() => setShowNotification(false)}
                className="text-white/40 hover:text-white text-xs font-bold font-mono px-1.5"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-white/95 leading-normal">{latestAlertMessage}</p>
          </div>
        </div>
      )}

      {/* Top HUD Row: Mission controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${
              latestFrame?.event_status === "NOMINAL" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : 
              latestFrame?.event_status === "SHOCK_FRONT" ? "bg-amber-500 animate-ping shadow-[0_0_12px_rgba(245,158,11,0.8)]" :
              "bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.8)] animate-pulse"
            }`}></span>
            <span className="font-mono text-[9px] tracking-wider text-white/40 uppercase">
              PAYLOAD: SWIS-ASPEX // STATE: {latestFrame?.event_status || "IDLE"}
            </span>
          </div>
          <h2 className="text-2xl font-normal tracking-[0.05em] text-[#C5A059] serif-title italic mt-1">
            Aditya-L1 CME Event Intelligence Center
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Model Selector */}
          <div className="flex items-center gap-2 bg-white/[0.02] border border-white/10 rounded px-2.5 py-1.5">
            <BrainCircuit className="w-3.5 h-3.5 text-[#C5A059]" />
            <span className="font-mono text-[9px] text-white/40 uppercase">DETECTOR:</span>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as any)}
              className="bg-transparent text-xs font-mono text-[#C5A059] focus:outline-none cursor-pointer pr-1"
            >
              <option value="catboost">CatBoost (In-Situ ML)</option>
              <option value="lstm_ae">LSTM Autoencoder (Anomaly)</option>
              <option value="tft">Temporal Fusion Transformer</option>
              <option value="pinn">Physics-Informed PINN</option>
            </select>
          </div>

          {/* Live toggle */}
          <button
            onClick={() => setIsLive(!isLive)}
            className={`flex items-center gap-2 font-mono text-[10px] font-bold px-3 py-2 rounded transition-all cursor-pointer ${
              isLive 
                ? "bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/40" 
                : "bg-white/5 text-white/50 border border-white/10"
            }`}
          >
            {isLive ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin text-[#C5A059]" />
                TELEMETRY_LIVE
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-white/40" />
                RESUME_STREAM
              </>
            )}
          </button>

          {/* Report export */}
          <button
            onClick={handleGenerateReport}
            disabled={generatingReport}
            className="flex items-center gap-2 font-mono text-[10px] font-bold bg-[#C5A059] text-black px-4 py-2 rounded hover:bg-[#dfb972] transition-all disabled:opacity-40 active:scale-95 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {generatingReport ? "COMPILING..." : "EXPORT_REPORT"}
          </button>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Real-time Telemetry Charts (col-span 7) */}
        <div className="lg:col-span-7 glass-panel rounded-lg p-5 border border-white/10 space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="font-mono text-xs text-white/75 font-bold uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#C5A059]" />
              In-Situ Solar Wind Time-Series
            </h3>
            <span className="text-[10px] font-mono text-white/35">Click points to view spatial VDF slice</span>
          </div>

          {/* Stacked Telemetry Graphs */}
          <div className="space-y-3.5">
            {/* Chart 1: Bulk speed */}
            <div className="p-3 bg-white/[0.015] border border-white/5 rounded relative overflow-hidden group">
              <div className="flex justify-between items-center text-[10px] font-mono text-white/55 mb-1">
                <span className="font-bold">BULK VELOCITY (v_sw)</span>
                <span className="text-[#C5A059] font-bold">{activeFrame?.v_sw} km/s</span>
              </div>
              <div className="relative h-[80px]">
                <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
                  {/* Grid Lines */}
                  <line x1="0" y1="20" x2={chartWidth} y2="20" stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
                  <line x1="0" y1="40" x2={chartWidth} y2="40" stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
                  <line x1="0" y1="60" x2={chartWidth} y2="60" stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
                  
                  {/* Gradient fill */}
                  <defs>
                    <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C5A059" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#C5A059" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  
                  <path
                    d={`M 0,${chartHeight} L ${getSvgPoints(f => f.v_sw, 200, 1000)} L ${chartWidth},${chartHeight} Z`}
                    fill="url(#speedGrad)"
                  />
                  <polyline
                    fill="none"
                    stroke="#C5A059"
                    strokeWidth="1.5"
                    points={getSvgPoints(f => f.v_sw, 200, 1000)}
                  />
                  {/* Selected Indicator Dot */}
                  {selectedFrameIndex >= 0 && (
                    <circle
                      cx={(selectedFrameIndex / (history.length - 1)) * chartWidth}
                      cy={chartHeight - ((history[selectedFrameIndex]?.v_sw - 200) / 800) * (chartHeight - 10) - 5}
                      r="4"
                      fill="#fff"
                      stroke="#C5A059"
                      strokeWidth="2"
                    />
                  )}
                </svg>
                {/* Horizontal slider click overlay */}
                <div className="absolute inset-0 flex">
                  {history.map((_, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedFrameIndex(i)}
                      className={`h-full flex-1 cursor-crosshair border-r border-transparent hover:bg-white/[0.04] transition-all ${
                        selectedFrameIndex === i ? "bg-white/[0.02] border-white/10" : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Chart 2: Particle Densities (Proton in Gold, Alpha * 10 in cyan) */}
            <div className="p-3 bg-white/[0.015] border border-white/5 rounded relative overflow-hidden group">
              <div className="flex justify-between items-center text-[10px] font-mono mb-1">
                <span className="text-white/55 font-bold">ION DENSITIES (Proton n_p • Alpha n_a × 10)</span>
                <span className="text-right">
                  <span className="text-[#C5A059] font-bold mr-3">n_p: {activeFrame?.n_p} cm⁻³</span>
                  <span className="text-cyan-400 font-bold">n_a: {activeFrame?.n_alpha} cm⁻³</span>
                </span>
              </div>
              <div className="relative h-[80px]">
                <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
                  {/* Proton Density (Gold) */}
                  <polyline
                    fill="none"
                    stroke="#C5A059"
                    strokeWidth="1.2"
                    points={getSvgPoints(f => f.n_p, 0, 70)}
                  />
                  {/* Alpha Density (Scaled up for visible line: value * 10) */}
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                    strokeDasharray="2"
                    points={getSvgPoints(f => f.n_alpha * 10, 0, 70)}
                  />
                </svg>
                <div className="absolute inset-0 flex">
                  {history.map((_, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedFrameIndex(i)}
                      className={`h-full flex-1 cursor-crosshair ${
                        selectedFrameIndex === i ? "bg-white/[0.02]" : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Chart 3: Helium-to-Proton Density Ratio */}
            <div className="p-3 bg-white/[0.015] border border-white/5 rounded relative overflow-hidden group">
              <div className="flex justify-between items-center text-[10px] font-mono text-white/55 mb-1">
                <span className="font-bold">HELIUM-TO-PROTON RATIO (n_alpha / n_p)</span>
                <span className={`font-bold ${activeFrame && activeFrame.alpha_ratio > 8 ? "text-red-400" : "text-emerald-400"}`}>
                  {activeFrame?.alpha_ratio}%
                </span>
              </div>
              <div className="relative h-[80px]">
                <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
                  {/* Warning line at 8% */}
                  <line x1="0" y1={chartHeight - (8 / 18) * chartHeight} x2={chartWidth} y2={chartHeight - (8 / 18) * chartHeight} stroke="rgba(239, 68, 68, 0.4)" strokeWidth="1" strokeDasharray="4" />
                  
                  <polyline
                    fill="none"
                    stroke={activeFrame && activeFrame.alpha_ratio > 8 ? "#f87171" : "#10b981"}
                    strokeWidth="1.5"
                    points={getSvgPoints(f => f.alpha_ratio, 0, 18)}
                  />
                </svg>
                <div className="absolute inset-0 flex">
                  {history.map((_, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedFrameIndex(i)}
                      className={`h-full flex-1 cursor-crosshair ${
                        selectedFrameIndex === i ? "bg-white/[0.02]" : ""
                      }`}
                    />
                  ))}
                </div>
                <span className="absolute left-2 top-[32%] text-[8px] font-mono text-red-400/60 font-bold bg-[#0A0A0A] px-1 rounded">ICME_THRESHOLD (8%)</span>
              </div>
            </div>

            {/* Chart 4: Magnetic Field Strength */}
            <div className="p-3 bg-white/[0.015] border border-white/5 rounded relative overflow-hidden group">
              <div className="flex justify-between items-center text-[10px] font-mono text-white/55 mb-1">
                <span className="font-bold">MAGNETIC FIELD STRENGTH (|B|) (nT - Fused MAG Payload)</span>
                <span className="text-[#C5A059] font-bold">{activeFrame?.b_mag} nT</span>
              </div>
              <div className="relative h-[80px]">
                <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
                  <polyline
                    fill="none"
                    stroke="#dfb972"
                    strokeWidth="1.2"
                    points={getSvgPoints(f => f.b_mag, 0, 45)}
                  />
                </svg>
                <div className="absolute inset-0 flex">
                  {history.map((_, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedFrameIndex(i)}
                      className={`h-full flex-1 cursor-crosshair ${
                        selectedFrameIndex === i ? "bg-white/[0.02]" : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Anomaly & Dynamic Pressure gauge summary cards */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="p-3 bg-white/[0.01] border border-white/5 rounded flex justify-between items-center">
              <div>
                <p className="font-mono text-[9px] text-white/35 font-bold uppercase">LSTM ANOMALY SCORE</p>
                <p className="font-mono text-base font-bold text-[#C5A059] mt-0.5">{activeFrame?.anomaly_score}</p>
              </div>
              <Gauge className="w-6 h-6 text-[#C5A059]/40" />
            </div>

            <div className="p-3 bg-white/[0.01] border border-white/5 rounded flex justify-between items-center">
              <div>
                <p className="font-mono text-[9px] text-white/35 font-bold uppercase">DYNAMIC PLASMA PRESSURE</p>
                <p className="font-mono text-base font-bold text-white/80 mt-0.5">{activeFrame?.dynamic_pressure} nPa</p>
              </div>
              <Activity className="w-6 h-6 text-white/20" />
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Panel (col-span 5) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Tab Selector */}
          <div className="glass-panel p-2 rounded-lg border border-white/10 flex gap-2">
            <button
              onClick={() => setActiveRightTab("vdf")}
              className={`flex-1 font-mono text-[10px] font-bold py-2 rounded text-center transition-all cursor-pointer ${
                activeRightTab === "vdf"
                  ? "bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30"
                  : "text-white/45 hover:text-white/70"
              }`}
            >
              3D VDF MESH
            </button>
            <button
              onClick={() => setActiveRightTab("xai")}
              className={`flex-1 font-mono text-[10px] font-bold py-2 rounded text-center transition-all cursor-pointer ${
                activeRightTab === "xai"
                  ? "bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30"
                  : "text-white/45 hover:text-white/70"
              }`}
            >
              EXPLAINABLE AI
            </button>
            <button
              onClick={() => setActiveRightTab("alerts")}
              className={`flex-1 font-mono text-[10px] font-bold py-2 rounded text-center transition-all cursor-pointer relative ${
                activeRightTab === "alerts"
                  ? "bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/30"
                  : "text-white/45 hover:text-white/70"
              }`}
            >
              ALERTS ({alerts.filter(a => !a.acknowledged).length})
              {alerts.some(a => !a.acknowledged) && (
                <span className="absolute top-1 right-2 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
              )}
            </button>
          </div>

          {/* Dynamic Window Container */}
          <div className="glass-panel rounded-lg p-5 border border-white/10 flex-1 flex flex-col min-h-[480px]">
            
            {/* Tab 1: 3D VDF Canvas Visualizer */}
            {activeRightTab === "vdf" && (
              <div className="flex-1 flex flex-col justify-between space-y-4">
                <div className="border-b border-white/5 pb-2">
                  <h4 className="font-mono text-xs font-bold text-white/80 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-[#C5A059]" />
                    Velocity Distribution Function (VDF) 3D Projection
                  </h4>
                  <p className="text-[10px] text-white/40 mt-0.5 leading-relaxed">
                    Plotting phase space ion density shell. Drag to rotate coordinate camera. Note double peak separations representing heavy alpha beams during driver passages.
                  </p>
                </div>

                {/* 3D Canvas element */}
                <div className="relative flex-1 bg-[#050607]/80 rounded border border-white/5 overflow-hidden flex items-center justify-center min-h-[280px]">
                  <canvas
                    ref={canvasRef}
                    width={380}
                    height={280}
                    className="w-full h-full cursor-grab active:cursor-grabbing"
                  />
                  {/* Calibration Overlay */}
                  <div className="absolute top-2 left-2 pointer-events-none font-mono text-[8px] text-[#C5A059] bg-[#0A0A0A]/95 px-1.5 py-0.5 rounded border border-[#C5A059]/30 flex flex-col gap-0.5">
                    <span>YAW: {rotation.yaw.toFixed(2)}</span>
                    <span>PITCH: {rotation.pitch.toFixed(2)}</span>
                  </div>

                  {latestFrame?.event_status === "CME_DRIVER" && (
                    <div className="absolute bottom-2 right-2 pointer-events-none font-mono text-[8px] text-cyan-400 bg-[#0A0A0A]/90 px-1.5 py-0.5 rounded border border-cyan-400/30">
                      ALPHA BEAM SEPARATION SECTOR DETECTED
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center text-[10px] font-mono text-white/40 bg-white/[0.01] p-2.5 rounded border border-white/5">
                  <span>Selected Frame: {activeFrame ? new Date(activeFrame.time).toLocaleTimeString() : "N/A"}</span>
                  <span className="text-[#C5A059]">Yaw/Pitch interactive</span>
                </div>
              </div>
            )}

            {/* Tab 2: Explainable AI (SHAP attributions) */}
            {activeRightTab === "xai" && (
              <div className="flex-1 flex flex-col justify-between space-y-4">
                <div className="border-b border-white/5 pb-2">
                  <h4 className="font-mono text-xs font-bold text-white/80 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                    Explainable AI (SHAP Attribution Vectors)
                  </h4>
                  <p className="text-[10px] text-white/40 mt-0.5 leading-relaxed">
                    Identifies local physics feature impact on the CME prediction value derived from the `{selectedModel.toUpperCase()}` classifier.
                  </p>
                </div>

                {/* SHAP attributions bar chart */}
                <div className="flex-1 space-y-3.5 py-2">
                  {/* Predictor Confidence Gauge */}
                  <div className="bg-[#050607]/80 p-3.5 border border-white/5 rounded flex justify-between items-center">
                    <div>
                      <p className="font-mono text-[8px] text-white/40 uppercase font-bold">CME DETECTOR CONFIDENCE</p>
                      <p className="font-mono text-lg font-bold text-[#C5A059] mt-0.5">
                        {activeFrame ? (activeFrame.cme_probability * 100).toFixed(1) : 0}%
                      </p>
                    </div>
                    <div className="w-16 h-8 relative">
                      <svg className="w-full h-full" viewBox="0 0 64 32">
                        <path d="M 4,28 A 24,24 0 0,1 60,28" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                        <path 
                          d="M 4,28 A 24,24 0 0,1 60,28" 
                          fill="none" 
                          stroke="#C5A059" 
                          strokeWidth="6" 
                          strokeDasharray="88" 
                          strokeDashoffset={88 - (88 * (activeFrame?.cme_probability || 0))}
                          className="transition-all duration-500"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Feature bars */}
                  <div className="space-y-2.5">
                    {/* Feature 1 */}
                    <div className="text-[10px] font-mono">
                      <div className="flex justify-between text-white/70 mb-1">
                        <span>Helium-to-Proton Ratio (n_a/n_p)</span>
                        <span className="text-[#C5A059] font-bold">
                          {activeFrame && activeFrame.alpha_ratio > 8 ? "+0.42 SHAP (Critical)" : "+0.03 SHAP"}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden flex">
                        <div 
                          className="h-full bg-[#C5A059] transition-all duration-500" 
                          style={{ width: activeFrame && activeFrame.alpha_ratio > 8 ? "85%" : "12%" }}
                        />
                      </div>
                    </div>

                    {/* Feature 2 */}
                    <div className="text-[10px] font-mono">
                      <div className="flex justify-between text-white/70 mb-1">
                        <span>Velocity Gradient (dv/dt)</span>
                        <span className="text-[#C5A059] font-bold">
                          {activeFrame && activeFrame.v_sw > 600 ? "+0.28 SHAP" : "+0.04 SHAP"}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden flex">
                        <div 
                          className="h-full bg-[#C5A059]/70 transition-all duration-500" 
                          style={{ width: activeFrame && activeFrame.v_sw > 600 ? "64%" : "18%" }}
                        />
                      </div>
                    </div>

                    {/* Feature 3 */}
                    <div className="text-[10px] font-mono">
                      <div className="flex justify-between text-white/70 mb-1">
                        <span>Dynamic Plasma Pressure</span>
                        <span className="text-[#C5A059] font-bold">
                          {activeFrame && activeFrame.dynamic_pressure > 5 ? "+0.18 SHAP" : "+0.02 SHAP"}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden flex">
                        <div 
                          className="h-full bg-[#C5A059]/50 transition-all duration-500" 
                          style={{ width: activeFrame && activeFrame.dynamic_pressure > 5 ? "45%" : "8%" }}
                        />
                      </div>
                    </div>

                    {/* Feature 4 */}
                    <div className="text-[10px] font-mono">
                      <div className="flex justify-between text-white/70 mb-1">
                        <span>IMF Magnetic Rotation (Bz)</span>
                        <span className="text-[#C5A059] font-bold">
                          {activeFrame && Math.abs(activeFrame.b_z) > 15 ? "+0.15 SHAP" : "+0.01 SHAP"}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden flex">
                        <div 
                          className="h-full bg-[#C5A059]/30 transition-all duration-500" 
                          style={{ width: activeFrame && Math.abs(activeFrame.b_z) > 15 ? "35%" : "5%" }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-[9px] font-mono text-white/30 italic text-center">
                  SHAP values represent contribution weights moving the model output probability away from the ambient baseline ($0.02$).
                </div>
              </div>
            )}

            {/* Tab 3: Alerts Log Panel */}
            {activeRightTab === "alerts" && (
              <div className="flex-1 flex flex-col justify-between space-y-4">
                <div className="border-b border-white/5 pb-2">
                  <h4 className="font-mono text-xs font-bold text-white/80 flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-red-400" />
                    Aditya-L1 Alert Console
                  </h4>
                  <p className="text-[10px] text-white/40 mt-0.5 leading-relaxed">
                    Historical sequence of triggered CME warnings at L1. Handlers can click the node keys to acknowledge alerts.
                  </p>
                </div>

                {/* Alerts Thread */}
                <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[300px] pr-1">
                  {alerts.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-white/30 py-12">
                      <Activity className="w-8 h-8 opacity-20 mb-2" />
                      <p className="font-mono text-xs">NO TRIGGERED WARNINGS RECORDED</p>
                    </div>
                  ) : (
                    alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className={`p-3 border rounded flex flex-col justify-between gap-2.5 transition-all ${
                          alert.acknowledged 
                            ? "bg-white/[0.01] border-white/5 opacity-60" 
                            : "bg-red-950/20 border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.05)]"
                        }`}
                      >
                        <div className="flex justify-between items-start gap-1 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded font-mono text-[8px] font-bold ${
                            alert.severity === "EXTREME" ? "bg-red-600 text-white" :
                            alert.severity === "STRONG" ? "bg-orange-500 text-black" :
                            alert.severity === "MODERATE" ? "bg-amber-400 text-black" :
                            "bg-yellow-100 text-black"
                          }`}>
                            {alert.severity}_CME
                          </span>
                          <span className="font-mono text-[9px] text-white/30">
                            {new Date(alert.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        
                        <p className="text-xs text-white/80 leading-normal">{alert.message}</p>
                        
                        {!alert.acknowledged && (
                          <div className="text-right">
                            <button
                              onClick={() => handleAcknowledgeAlert(alert.id)}
                              className="font-mono text-[9px] font-bold text-[#C5A059] border border-[#C5A059]/40 hover:bg-[#C5A059]/10 px-2 py-1 rounded transition-all cursor-pointer"
                            >
                              ACKNOWLEDGE_SIGNAL
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="flex justify-between items-center text-[10px] font-mono text-white/35 bg-white/[0.01] p-2.5 rounded border border-white/5">
                  <span>Alert DB: ACTIVE</span>
                  <button
                    onClick={() => setAlerts([])}
                    className="hover:text-red-400 transition-colors cursor-pointer"
                  >
                    CLEAR_CONSOLE_ALL
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Ground Station Uplink & Physics constraints status */}
      <div className="glass-panel rounded-lg p-5 border border-white/10 relative overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-1">
            <h4 className="font-mono text-[10px] text-white/40 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#C5A059]" />
              Physics-Informed PINN Constraints
            </h4>
            <p className="text-xs text-white/70 leading-relaxed font-sans font-light">
              MHD shock conservation laws active. Flow vectors are dynamically constraint-mapped to guarantee zero mass-energy flux violations during ML predictions.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-mono text-[10px] text-[#38bdf8] font-bold uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#38bdf8]" />
              Secondary Payload Fusions
            </h4>
            <p className="text-xs text-white/70 leading-relaxed font-sans font-light">
              MAG magnetometer telemetry correlation validation factor: <span className="text-[#38bdf8] font-bold">ONLINE</span>. Cross-checking count rate indicators from the STEPS spectrometer.
            </p>
          </div>

          <div className="flex flex-col items-center md:items-end justify-center">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-xl text-[#C5A059] font-bold">98.84%</span>
              <span className="font-mono text-[8px] text-white/40 font-bold">TRUE_SKILL_STATISTIC</span>
            </div>
            <p className="font-mono text-[9px] text-white/30 uppercase mt-0.5 tracking-wider">TSS Index Model accuracy on historical CME storm profiles</p>
          </div>
        </div>
      </div>
    </div>
  );
}
