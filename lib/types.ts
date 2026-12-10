export type Modality = "text" | "image" | "video" | "audio" | "embedding";
export type EvidenceKind = "verified" | "measured" | "estimated" | "heuristic" | "simulated" | "unknown";
export type Evidence = "official" | "published" | "synthetic" | "measured" | "user";
export type TaskKind = "chat" | "coding" | "summarization" | "classification" | "rag" | "reasoning" | "lookup" | "embedding";
export type Objective = "balanced" | "cost" | "quality" | "latency" | "strict-budget" | "capability" | "custom";

export interface ModelRecord {
  id: string; name: string; provider: string; family: string; version?: string;
  lifecycle: "active" | "legacy" | "eol"; regions: string[];
  input: Modality[]; output: Modality[]; context: number | null; maxOutput: number | null;
  streaming: boolean | null; tools: boolean | null; structured: boolean | null;
  guardrails: boolean | null; caching: boolean | null; batch: boolean | null;
  inputUsdPerM: number | null; outputUsdPerM: number | null;
  qualityAssumption: number; latencyAssumption: number;
  taskFit?: Partial<Record<TaskKind, number>>; strengths?: string[]; limitations?: string[];
  source: string; pricingSource: string; verified: string; notes?: string;
}

export interface ObjectiveWeights { quality: number; capability: number; cost: number; latency: number; risk: number }

export interface AdvisorInput {
  task: Exclude<TaskKind, "lookup" | "embedding">; description: string; monthlyRequests: number;
  inputTokens: number; outputTokens: number; budget: number; minContext: number; region: string;
  imageRequired: boolean; streamingRequired: boolean; toolsRequired: boolean; structuredRequired?: boolean;
  objective: Objective; weights?: ObjectiveWeights;
}

export interface ScoreContribution {
  criterion: keyof ObjectiveWeights; raw: number; normalized: number; weight: number;
  contribution: number; evidence: EvidenceKind;
}

export interface Recommendation {
  model: ModelRecord; score: number; monthlyCost: number | null; quality: number; latency: number;
  capabilityFit: number; riskPenalty: number; rank: number; reasons: string[]; limitations: string[];
  upgradeConditions: string[]; fallback: string | null; contributions: ScoreContribution[]; evidence: Evidence;
}

export type CandidateStatus = "incompatible" | "unverified" | "infeasible";
export interface RejectedModel {
  model: ModelRecord; reasons: string[]; status: CandidateStatus; changesToWin: string[];
}

export interface WorkloadTask {
  id: string; name: string; kind: TaskKind; percentage: number; monthlyRequests: number;
  inputTokens: number; outputTokens: number; requiresModel: boolean; modalities: Modality[]; rationale: string;
}

export interface Scenario {
  version: 3; id: string; name: string;
  category: "ecommerce" | "software" | "rag" | "support" | "batch" | "custom";
  description: string; tasks: WorkloadTask[]; monthlyRequests: number; budget: number; region: string;
  inputTokens: number; outputTokens: number; imageRequired: boolean; streamingRequired: boolean;
  toolsRequired: boolean; objective: Objective; weights: ObjectiveWeights; cacheHitRate: number;
  failureMode: "none" | "provider" | "timeout" | "budget" | "cache" | "queue";
}

export type RouteEventType = "REQUEST_RECEIVED" | "VALIDATION_STARTED" | "VALIDATION_PASSED" | "TASK_CLASSIFIED"
  | "DETERMINISTIC_HANDLER_SELECTED" | "CACHE_LOOKUP" | "CACHE_HIT" | "CACHE_MISS" | "MODEL_FILTER_STARTED"
  | "MODEL_REJECTED" | "MODEL_SELECTED" | "BUDGET_RESERVED" | "BUDGET_REJECTED" | "OPTIMIZATION_APPLIED"
  | "INFERENCE_STARTED" | "INFERENCE_COMPLETED" | "INFERENCE_FAILED" | "RETRY_STARTED" | "FALLBACK_SELECTED"
  | "RESPONSE_VALIDATED" | "TELEMETRY_RECORDED" | "RESPONSE_RETURNED";

export interface RouteEvent {
  id: string; type: RouteEventType; atMs: number; source: string; destination: string;
  status: "waiting" | "active" | "success" | "failure"; detail: string; evidence: EvidenceKind;
  model?: string; estimatedCost?: number;
}
