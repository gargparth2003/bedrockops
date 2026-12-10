import { models } from "@/data/catalog";
import { estimateTextCost } from "./pricing";
import type { AdvisorInput, ModelRecord, ObjectiveWeights, Recommendation, RejectedModel, ScoreContribution } from "./types";

const presets: Record<AdvisorInput["objective"], ObjectiveWeights> = {
  balanced: { quality: 45, capability: 25, cost: 10, latency: 10, risk: 10 },
  cost: { quality: 10, capability: 20, cost: 55, latency: 5, risk: 10 },
  quality: { quality: 55, capability: 25, cost: 5, latency: 5, risk: 10 },
  latency: { quality: 15, capability: 20, cost: 10, latency: 45, risk: 10 },
  "strict-budget": { quality: 15, capability: 20, cost: 50, latency: 5, risk: 10 },
  capability: { quality: 20, capability: 55, cost: 5, latency: 10, risk: 10 },
  custom: { quality: 30, capability: 25, cost: 25, latency: 10, risk: 10 }
};

export function normalizedWeights(input: AdvisorInput): ObjectiveWeights {
  const selected = input.objective === "custom" && input.weights ? input.weights : presets[input.objective];
  const clean = Object.fromEntries(Object.entries(selected).map(([key, value]) => [key, Number.isFinite(value) ? Math.max(0, value) : 0])) as unknown as ObjectiveWeights;
  const total = Object.values(clean).reduce((sum, value) => sum + value, 0) || 1;
  return Object.fromEntries(Object.entries(clean).map(([key, value]) => [key, value / total])) as unknown as ObjectiveWeights;
}

function modelTaskFit(model: ModelRecord, input: AdvisorInput) {
  return model.taskFit?.[input.task] ?? Math.max(20, model.qualityAssumption - 10);
}

function capabilityFit(model: ModelRecord, input: AdvisorInput) {
  const checks = [model.output.includes("text"), !input.imageRequired || model.input.includes("image"), !input.streamingRequired || model.streaming === true, !input.toolsRequired || model.tools === true, !input.structuredRequired || model.structured === true];
  return checks.filter(Boolean).length / checks.length * 100;
}

function validateInput(input: AdvisorInput) {
  const numeric = [input.monthlyRequests, input.inputTokens, input.outputTokens, input.budget, input.minContext];
  if (numeric.some(value => !Number.isFinite(value) || value < 0)) throw new Error("Workload quantities must be finite and non-negative");
  if (input.monthlyRequests > 10_000_000 || input.inputTokens > 2_000_000 || input.outputTokens > 200_000) throw new Error("Workload exceeds the bounded public simulation limits");
}

export function recommend(input: AdvisorInput): { recommendations: Recommendation[]; rejected: RejectedModel[] } {
  validateInput(input);
  const candidates: Array<{ model: ModelRecord; cost: number | null; capability: number; taskFit: number }> = [];
  const rejected: RejectedModel[] = [];
  for (const model of models) {
    const incompatible: string[] = [], unverified: string[] = [], infeasible: string[] = [];
    const cost = estimateTextCost(model, input.inputTokens, input.outputTokens, input.monthlyRequests);
    if (model.lifecycle !== "active") incompatible.push(`Lifecycle is ${model.lifecycle}, not active`);
    if (!model.regions.includes(input.region)) incompatible.push(`Availability is not verified for ${input.region}`);
    if (!model.output.includes("text")) incompatible.push("Text generation output is unsupported");
    if (input.imageRequired && !model.input.includes("image")) incompatible.push("Image input is unsupported");
    if (input.streamingRequired && model.streaming === false) incompatible.push("Streaming is unsupported");
    if (input.streamingRequired && model.streaming === null) unverified.push("Streaming support is unknown");
    if (input.toolsRequired && model.tools === false) incompatible.push("Tool calling is unsupported");
    if (input.toolsRequired && model.tools === null) unverified.push("Tool calling support is unknown");
    if (input.structuredRequired && model.structured === false) incompatible.push("Structured output is unsupported");
    if (input.structuredRequired && model.structured === null) unverified.push("Structured output support is unknown");
    if (model.context !== null && model.context < input.minContext) incompatible.push(`Verified context is below ${input.minContext.toLocaleString()} tokens`);
    if (model.context === null && input.minContext > 0) unverified.push("Context window is unknown");
    if (cost === null && ["cost", "strict-budget"].includes(input.objective)) unverified.push("Dimensioned pricing is unavailable for this cost-constrained objective");
    if (cost !== null && input.budget > 0 && cost > input.budget) infeasible.push(`Estimated ${cost.toFixed(2)} USD monthly cost exceeds the ${input.budget.toFixed(2)} USD budget`);
    const reasons = [...incompatible, ...unverified, ...infeasible];
    if (reasons.length) {
      const status = incompatible.length ? "incompatible" : unverified.length ? "unverified" : "infeasible";
      rejected.push({ model, reasons, status, changesToWin: status === "infeasible" ? [`Raise the budget to at least ${cost?.toFixed(2)} USD or reduce traffic/token assumptions.`] : status === "unverified" ? ["Add official model-specific evidence before strict selection."] : ["Change only the conflicting non-essential capability; essential requirements should remain."] });
    } else candidates.push({ model, cost, capability: capabilityFit(model, input), taskFit: modelTaskFit(model, input) });
  }

  const knownCosts = candidates.flatMap(candidate => candidate.cost === null ? [] : [candidate.cost]);
  const minCost = Math.min(...knownCosts, 0), maxCost = Math.max(...knownCosts, 0.000001);
  const weights = normalizedWeights(input);
  const recommendations = candidates.map(({ model, cost, capability, taskFit }) => {
    const costScore = cost === null ? 35 : maxCost === minCost ? 100 : 100 * (1 - (cost - minCost) / (maxCost - minCost));
    const risk = (cost === null ? 25 : 0) + (model.context === null ? 10 : 0) + (model.notes?.toLowerCase().includes("verify") ? 10 : 0);
    const inputs = { quality: taskFit, capability, cost: costScore, latency: model.latencyAssumption, risk };
    const evidence = { quality: "heuristic", capability: "verified", cost: cost === null ? "unknown" : "verified", latency: "simulated", risk: "heuristic" } as const;
    const contributions = (Object.keys(weights) as Array<keyof ObjectiveWeights>).map(criterion => {
      const raw = inputs[criterion], normalized = criterion === "risk" ? 100 - raw : raw;
      return { criterion, raw, normalized, weight: weights[criterion], contribution: normalized * weights[criterion], evidence: evidence[criterion] } satisfies ScoreContribution;
    });
    const score = contributions.reduce((sum, item) => sum + item.contribution, 0);
    return {
      model, score, monthlyCost: cost, quality: taskFit, latency: model.latencyAssumption, capabilityFit: capability,
      riskPenalty: risk, rank: 0, reasons: [`${model.name} satisfies all configured hard constraints for ${input.task}.`, `${input.task} suitability is ${taskFit.toFixed(0)}/100 under the V3 heuristic assumptions.`, cost === null ? "Model expenditure remains unknown and is penalized as evidence risk." : `Estimated inference expenditure is ${cost.toFixed(2)} USD/month for ${input.monthlyRequests.toLocaleString()} requests.`, `The normalized ${input.objective.replace("-", " ")} objective produces a ${score.toFixed(1)}/100 score.`],
      limitations: model.limitations ?? ["Actual Bedrock quality and latency have not been measured."],
      upgradeConditions: [`Choose another model if workload evaluation shows a material ${input.task} quality gap.`, "Recalculate when region, token volume, or pricing changes."],
      fallback: null, contributions, evidence: "synthetic" as const
    };
  }).sort((a, b) => b.score - a.score).map((item, index, all) => ({ ...item, rank: index + 1, fallback: all[index + 1]?.model.name ?? null }));
  return { recommendations, rejected };
}

export function paretoFrontier(items: Recommendation[]): Recommendation[] {
  const comparable = items.filter(item => item.monthlyCost !== null);
  return comparable.filter(a => !comparable.some(b => b !== a && (b.monthlyCost as number) <= (a.monthlyCost as number) && b.quality >= a.quality && b.latency >= a.latency && ((b.monthlyCost as number) < (a.monthlyCost as number) || b.quality > a.quality || b.latency > a.latency)));
}

export function counterfactual(candidate: Recommendation, selected: Recommendation) {
  if (candidate.score >= selected.score) return "Already selected under the current objective.";
  return `${candidate.model.name} needs approximately ${(selected.score - candidate.score).toFixed(1)} additional weighted points; increase the criterion where it leads or validate workload-specific evidence before changing the decision.`;
}
