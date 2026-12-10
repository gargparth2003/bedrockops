import type { RouteEvent, Scenario } from "./types";
import { scenarioTaskCosts } from "./finops";

export function buildRouteEvents(scenario: Scenario): RouteEvent[] {
  const target = scenario.tasks.find(task => task.requiresModel) ?? scenario.tasks[0];
  const selected = scenarioTaskCosts(scenario).find(item => item.task.id === target.id);
  const correlation = `sim-${scenario.category}-001`;
  const events: Omit<RouteEvent, "id" | "status">[] = [
    { type: "REQUEST_RECEIVED", atMs: 0, source: "client", destination: "gateway", detail: `${target.name} received (${correlation})`, evidence: "simulated" },
    { type: "VALIDATION_PASSED", atMs: 12, source: "gateway", destination: "classifier", detail: "Bounded schema and payload accepted", evidence: "measured" },
    { type: "TASK_CLASSIFIED", atMs: 24, source: "classifier", destination: target.requiresModel ? "cache" : "deterministic", detail: `Classified as ${target.kind}`, evidence: "heuristic" }
  ];
  if (!target.requiresModel) {
    events.push({ type: "DETERMINISTIC_HANDLER_SELECTED", atMs: 31, source: "classifier", destination: "deterministic", detail: target.rationale, evidence: "verified" });
  } else {
    events.push(
      { type: "CACHE_LOOKUP", atMs: 31, source: "classifier", destination: "cache", detail: "Session and policy scoped exact-key lookup", evidence: "simulated" },
      { type: scenario.cacheHitRate >= 50 ? "CACHE_HIT" : "CACHE_MISS", atMs: 38, source: "cache", destination: scenario.cacheHitRate >= 50 ? "validation" : "router", detail: `${scenario.cacheHitRate}% configured hit-rate assumption`, evidence: "simulated" }
    );
    if (scenario.cacheHitRate < 50) events.push(
      { type: "MODEL_FILTER_STARTED", atMs: 45, source: "router", destination: "models", detail: "Lifecycle, region, modality and evidence constraints", evidence: "verified" },
      { type: "MODEL_SELECTED", atMs: 58, source: "models", destination: "budget", detail: selected?.model ?? "No feasible model", evidence: "heuristic", model: selected?.model },
      { type: scenario.failureMode === "budget" ? "BUDGET_REJECTED" : "BUDGET_RESERVED", atMs: 66, source: "budget", destination: "adapter", detail: scenario.failureMode === "budget" ? "Configured limit exhausted" : "Maximum simulated request cost reserved", evidence: "simulated", estimatedCost: selected?.optimized ?? undefined }
    );
    if (scenario.failureMode !== "budget") {
      events.push({ type: "INFERENCE_STARTED", atMs: 78, source: "adapter", destination: "model", detail: "Deterministic public adapter; no external call", evidence: "simulated", model: selected?.model });
      if (scenario.failureMode === "provider" || scenario.failureMode === "timeout") events.push(
        { type: "INFERENCE_FAILED", atMs: 104, source: "model", destination: "adapter", detail: scenario.failureMode === "timeout" ? "Simulated timeout" : "Simulated provider unavailable", evidence: "simulated", model: selected?.model },
        { type: "RETRY_STARTED", atMs: 116, source: "adapter", destination: "model", detail: "One bounded retry consumed the retry budget", evidence: "simulated" },
        { type: "FALLBACK_SELECTED", atMs: 132, source: "router", destination: "adapter", detail: "Compatible fallback selected after bounded failure", evidence: "heuristic" }
      );
      events.push({ type: "INFERENCE_COMPLETED", atMs: 158, source: "model", destination: "validation", detail: "Synthetic response produced", evidence: "simulated", model: selected?.model });
    }
  }
  events.push(
    { type: "RESPONSE_VALIDATED", atMs: 176, source: target.requiresModel ? "validation" : "deterministic", destination: "telemetry", detail: "Output schema and policy checks complete", evidence: "simulated" },
    { type: "TELEMETRY_RECORDED", atMs: 184, source: "telemetry", destination: "gateway", detail: "Bounded redacted event recorded", evidence: "measured" },
    { type: "RESPONSE_RETURNED", atMs: 192, source: "gateway", destination: "client", detail: "Public simulation response returned", evidence: "simulated" }
  );
  return events.map((event, index) => ({ ...event, id: `${correlation}-${index}`, status: index === 0 ? "active" : "waiting" }));
}
