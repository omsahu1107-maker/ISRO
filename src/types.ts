export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ChatPreset {
  id: string;
  name: string;
  desc: string;
  icon: string;
  systemPrompt: string;
  model: string;
}

export interface LogEntry {
  timestamp: string;
  processId: string;
  task: string;
  confidence: number;
  status: "RESOLVED" | "RUNNING" | "PENDING";
}

export interface GroundStation {
  name: string;
  location: string;
  type: string;
  signalStrength: number; // percentage
  status: "nominal" | "degraded" | "inactive";
}
