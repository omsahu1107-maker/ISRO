// Solar Wind Telemetry Simulator for SWIS-ASPEX & MAG Payloads on Aditya-L1
export interface TelemetryFrame {
  time: string;
  n_p: number;              // Proton Density (cm^-3)
  n_alpha: number;          // Alpha Density (cm^-3)
  alpha_ratio: number;      // He2+/H+ density ratio (%)
  v_sw: number;             // Bulk Velocity (km/s)
  v_x: number;              // GSE Velocity X (km/s)
  v_y: number;              // GSE Velocity Y (km/s)
  v_z: number;              // GSE Velocity Z (km/s)
  t_p: number;              // Proton Temperature (K)
  b_mag: number;            // Magnetic Field Magnitude (nT)
  b_x: number;              // IMF Bx (nT)
  b_y: number;              // IMF By (nT)
  b_z: number;              // IMF Bz (nT)
  dynamic_pressure: number; // P_dyn = m_p * n_p * v_sw^2 (nPa)
  anomaly_score: number;    // Simulated LSTM Reconstruction Error
  cme_probability: number;  // ML Predictor Confidence Score (0-1)
  event_status: "NOMINAL" | "SHOCK_FRONT" | "CME_DRIVER" | "RECOVERY";
}

// Global state for simulator
let currentTime = new Date();
let phase: "NOMINAL" | "SHOCK_FRONT" | "CME_DRIVER" | "RECOVERY" = "NOMINAL";
let phaseTicks = 0;
let baseSpeed = 350; // km/s
let baseDensity = 5; // cm^-3
let baseTemp = 50000; // K
let baseAlphaRatio = 2.5; // %
let baseB = 5; // nT

export function generateNextTelemetryFrame(): TelemetryFrame {
  currentTime = new Date(currentTime.getTime() + 10000); // 10-second cadence
  phaseTicks++;

  // Trigger phase transitions periodically for simulation
  if (phase === "NOMINAL" && phaseTicks > 40) {
    phase = "SHOCK_FRONT";
    phaseTicks = 0;
  } else if (phase === "SHOCK_FRONT" && phaseTicks > 5) {
    phase = "CME_DRIVER";
    phaseTicks = 0;
  } else if (phase === "CME_DRIVER" && phaseTicks > 30) {
    phase = "RECOVERY";
    phaseTicks = 0;
  } else if (phase === "RECOVERY" && phaseTicks > 20) {
    phase = "NOMINAL";
    phaseTicks = 0;
  }

  let n_p = baseDensity;
  let alpha_ratio = baseAlphaRatio;
  let v_sw = baseSpeed;
  let t_p = baseTemp;
  let b_mag = baseB;
  let event_status = phase;
  let anomaly_score = 0.02;
  let cme_probability = 0.01;

  // Add random noise
  const noise = (scale: number) => (Math.random() - 0.5) * scale;

  switch (phase) {
    case "NOMINAL":
      v_sw = 350 + noise(20);
      n_p = 5.2 + noise(1);
      alpha_ratio = 2.4 + noise(0.4);
      t_p = 60000 + noise(10000);
      b_mag = 4.8 + noise(0.8);
      anomaly_score = 0.05 + Math.random() * 0.03;
      cme_probability = 0.02 + Math.random() * 0.03;
      break;

    case "SHOCK_FRONT":
      // Sudden sharp jump in speed, density, temperature and magnetic field strength
      const t = phaseTicks / 5; // 0 to 1
      v_sw = 350 + t * 450 + noise(30); // Jumps from 350 to 800+
      n_p = 5.2 + t * 45 + noise(5);     // Density spikes from 5 to 50+
      alpha_ratio = 2.4 + t * 3.5 + noise(0.8); // Alpha ratio begins rising
      t_p = 60000 + t * 400000 + noise(50000); // Massive heating
      b_mag = 4.8 + t * 25 + noise(2);   // B field jumps to 30 nT
      anomaly_score = 0.4 + t * 0.5;
      cme_probability = 0.5 + t * 0.45;
      break;

    case "CME_DRIVER":
      // Driver passage: Velocity remains high, density starts to drop but alpha-to-proton ratio spikes
      // Temperature drops low (cold plasma characteristic of CME interior)
      v_sw = 750 + noise(40);
      n_p = 15 + noise(3);
      alpha_ratio = 11.5 + noise(2.0); // Classic helium enrichment indicator (>10%)
      t_p = 35000 + noise(8000);       // Depressed temperature relative to speed
      b_mag = 28 + noise(2);           // High magnetic field strength
      anomaly_score = 0.85 + Math.random() * 0.1;
      cme_probability = 0.95 + Math.random() * 0.04;
      break;

    case "RECOVERY":
      // Gradual decay back to ambient parameters
      const r = phaseTicks / 20; // 0 to 1
      v_sw = 750 - r * 400 + noise(30);
      n_p = 15 - r * 10 + noise(2);
      alpha_ratio = 11.5 - r * 9.0 + noise(1);
      t_p = 35000 + r * 25000 + noise(5000);
      b_mag = 28 - r * 23 + noise(2);
      anomaly_score = 0.85 - r * 0.8;
      cme_probability = 0.95 - r * 0.9;
      break;
  }

  // Derived parameter calculations
  const n_alpha = (n_p * alpha_ratio) / 100;
  
  // Velocity components in GSE coordinates
  const v_x = -v_sw * 0.98; // Flowing mainly radially outward from Sun (-X direction)
  const v_y = noise(30);
  const v_z = noise(25);

  // Magnetic components
  let b_x = noise(b_mag * 0.3);
  let b_y = noise(b_mag * 0.5);
  // During CME driver, Bz rotates smoothly southwards (negative) then northwards (positive)
  let b_z = 0;
  if (phase === "CME_DRIVER") {
    const angle = (phaseTicks / 30) * Math.PI * 1.5;
    b_z = -b_mag * Math.sin(angle);
  } else {
    b_z = noise(b_mag * 0.4);
  }

  // Dynamic Pressure P_dyn = m_p * n_p * v^2
  // Proton mass = 1.67 * 10^-27 kg, scaling units to nano-Pascal (nPa)
  // P_dyn_nPa = 1.67 * 10^-6 * n_p (cm^-3) * v_sw^2 (km/s)
  const dynamic_pressure = 1.67e-6 * n_p * v_sw * v_sw;

  return {
    time: currentTime.toISOString(),
    n_p: parseFloat(n_p.toFixed(2)),
    n_alpha: parseFloat(n_alpha.toFixed(3)),
    alpha_ratio: parseFloat(alpha_ratio.toFixed(2)),
    v_sw: Math.round(v_sw),
    v_x: Math.round(v_x),
    v_y: Math.round(v_y),
    v_z: Math.round(v_z),
    t_p: Math.round(t_p),
    b_mag: parseFloat(b_mag.toFixed(2)),
    b_x: parseFloat(b_x.toFixed(2)),
    b_y: parseFloat(b_y.toFixed(2)),
    b_z: parseFloat(b_z.toFixed(2)),
    dynamic_pressure: parseFloat(dynamic_pressure.toFixed(3)),
    anomaly_score: parseFloat(anomaly_score.toFixed(3)),
    cme_probability: parseFloat(cme_probability.toFixed(3)),
    event_status
  };
}

export function generateInitialTelemetryHistory(count = 50): TelemetryFrame[] {
  const history: TelemetryFrame[] = [];
  // Run simulation backwards or set nominal start
  const savedPhase = phase;
  const savedTicks = phaseTicks;
  
  phase = "NOMINAL";
  phaseTicks = 0;
  
  for (let i = 0; i < count; i++) {
    history.push(generateNextTelemetryFrame());
  }

  // Restore states
  phase = savedPhase;
  phaseTicks = savedTicks;
  return history;
}
