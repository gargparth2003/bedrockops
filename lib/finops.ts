import Decimal from "decimal.js";
import type { Scenario, WorkloadTask } from "./types";
import { recommend } from "./advisor";

export interface TaskCost {
  task: WorkloadTask; model: string; baseline: number | null; optimized: number | null;
  rationale: string;
}

export function scenarioTaskCosts(scenario: Scenario): TaskCost[] {
  return scenario.tasks.map(task => {
    if (!task.requiresModel) return { task, model: "Deterministic service", baseline: 0, optimized: 0, rationale: task.rationale };
    if (task.kind === "embedding") return { task, model: "Embedding model — price unresolved", baseline: null, optimized: null, rationale: "The curated embedding price is unresolved; it is not treated as zero." };
    const result = recommend({
      task: task.kind === "lookup" ? "classification" : task.kind,
      description: scenario.description, monthlyRequests: task.monthlyRequests,
      inputTokens: task.inputTokens, outputTokens: task.outputTokens, budget: scenario.budget,
      minContext: task.kind === "rag" ? 100_000 : 0, region: scenario.region,
      imageRequired: task.modalities.includes("image"), streamingRequired: scenario.streamingRequired,
      toolsRequired: scenario.toolsRequired && task.kind !== "classification", structuredRequired: task.kind === "classification",
      objective: scenario.objective, weights: scenario.weights
    });
    const selected = result.recommendations[0];
    if (!selected) return { task, model: "No feasible model", baseline: null, optimized: null, rationale: result.rejected[0]?.reasons[0] ?? "No eligible candidate." };
    const baseline = selected.monthlyCost;
    const optimized = baseline === null ? null : new Decimal(baseline).mul(new Decimal(1).minus(new Decimal(scenario.cacheHitRate).div(100))).toDecimalPlaces(8).toNumber();
    return { task, model: selected.model.name, baseline, optimized, rationale: selected.reasons[0] };
  });
}

export function costSummary(scenario: Scenario) {
  const tasks = scenarioTaskCosts(scenario);
  const hasUnknown = tasks.some(task => task.baseline === null);
  const baseline = tasks.reduce((sum, task) => task.baseline === null ? sum : sum.plus(task.baseline), new Decimal(0));
  const deterministicSavings = new Decimal(scenario.monthlyRequests).mul(0.00018).mul(scenario.tasks.filter(task => !task.requiresModel).reduce((sum, task) => sum + task.percentage, 0)).div(100);
  const cacheSavings = tasks.reduce((sum, task) => task.baseline === null || task.optimized === null ? sum : sum.plus(new Decimal(task.baseline).minus(task.optimized)), new Decimal(0));
  const afterDeterministic = Decimal.max(0, baseline.minus(deterministicSavings));
  const afterCache = Decimal.max(0, afterDeterministic.minus(cacheSavings));
  const retryOverhead = scenario.failureMode === "provider" || scenario.failureMode === "timeout" ? afterCache.mul(0.015) : new Decimal(0);
  const final = afterCache.plus(retryOverhead);
  return {
    tasks, hasUnknown, baseline: baseline.toDecimalPlaces(8).toNumber(),
    deterministicSavings: Decimal.min(baseline, deterministicSavings).toDecimalPlaces(8).toNumber(),
    cacheSavings: Decimal.min(afterDeterministic, cacheSavings).toDecimalPlaces(8).toNumber(),
    retryOverhead: retryOverhead.toDecimalPlaces(8).toNumber(), final: final.toDecimalPlaces(8).toNumber()
  };
}

export function cacheBreakEven(requests: number, inferenceCost: number, cacheCost: number) {
  if (requests <= 0 || inferenceCost <= 0) return null;
  return Math.min(100, Math.max(0, cacheCost / (requests * inferenceCost) * 100));
}
