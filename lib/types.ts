export type Modality = "text" | "image" | "video" | "audio" | "embedding";
export type Evidence = "official" | "published" | "synthetic" | "measured" | "user";

export interface ModelRecord {
  id: string;
  name: string;
  provider: string;
  family: string;
  lifecycle: "active" | "legacy" | "eol";
  regions: string[];
  input: Modality[];
  output: Modality[];
  context: number | null;
  maxOutput: number | null;
  streaming: boolean | null;
  tools: boolean | null;
  structured: boolean | null;
  guardrails: boolean | null;
  caching: boolean | null;
  batch: boolean | null;
  inputUsdPerM: number | null;
  outputUsdPerM: number | null;
  qualityAssumption: number;
  latencyAssumption: number;
  source: string;
  pricingSource: string;
  verified: string;
  notes?: string;
}

export interface AdvisorInput {
  task: "chat" | "coding" | "summarization" | "classification" | "rag" | "reasoning";
  description: string;
  monthlyRequests: number;
  inputTokens: number;
  outputTokens: number;
  budget: number;
  minContext: number;
  region: string;
  imageRequired: boolean;
  streamingRequired: boolean;
  toolsRequired: boolean;
  objective: "balanced" | "cost" | "quality" | "latency" | "strict-budget";
}

export interface Recommendation {
  model: ModelRecord;
  score: number;
  monthlyCost: number;
  quality: number;
  latency: number;
  reasons: string[];
  evidence: Evidence;
}

export interface RejectedModel { model: ModelRecord; reasons: string[] }
