import type { Scenario } from "./types";
import type { Edge, Node } from "@xyflow/react";

const descriptions: Record<string, string> = {
  gateway: "Validates bounded public requests and separates the application data plane from policy configuration.",
  classifier: "Applies deterministic task rules before any model decision.",
  deterministic: "Handles exact lookups and calculations without paid model inference.",
  cache: "Represents a session-scoped application response cache, not Amazon Bedrock prompt caching.",
  router: "Filters incompatible candidates, calculates contributions and selects a fallback-aware route.",
  budget: "Reserves simulated application budget atomically before adapter execution.",
  model: "A simulation-only model adapter in the public deployment; no AWS runtime endpoint exists.",
  validation: "Checks structured output before response return.",
  telemetry: "Stores bounded, redacted request events and correlation metadata."
};

export function architectureGraph(scenario: Scenario): { nodes: Node[]; edges: Edge[] } {
  const includeQueue = scenario.category === "batch";
  const includeRetrieval = scenario.category === "rag";
  const includeCache = scenario.cacheHitRate > 0;
  const ids = ["gateway", "classifier", "deterministic", ...(includeCache ? ["cache"] : []), "router", "budget", ...(includeQueue ? ["queue"] : []), ...(includeRetrieval ? ["retrieval"] : []), "model", "validation", "telemetry"];
  const labels: Record<string, string> = { gateway: "Request gateway", classifier: "Task classifier", deterministic: "Deterministic service", cache: "Scoped response cache", router: "Model router", budget: "Budget ledger", queue: "Bounded batch queue", retrieval: "Local retrieval", model: "Simulation adapter", validation: "Response validation", telemetry: "Telemetry" };
  const nodes = ids.map((id, index) => ({ id, position: { x: (index % 4) * 235, y: Math.floor(index / 4) * 150 }, data: { label: labels[id], description: descriptions[id] ?? `${labels[id]} is included for the ${scenario.name} workload.` }, className: id === "model" ? "proposed-node" : "actual-node" }));
  const connect: Array<[string, string]> = [["gateway", "classifier"], ["classifier", "deterministic"]];
  if (includeCache) connect.push(["classifier", "cache"], ["cache", "router"]); else connect.push(["classifier", "router"]);
  connect.push(["router", "budget"]);
  if (includeQueue) connect.push(["budget", "queue"], ["queue", "model"]); else if (includeRetrieval) connect.push(["budget", "retrieval"], ["retrieval", "model"]); else connect.push(["budget", "model"]);
  connect.push(["model", "validation"], ["deterministic", "validation"], ["validation", "telemetry"], ["telemetry", "gateway"]);
  return { nodes, edges: connect.map(([source, target]) => ({ id: `${source}-${target}`, source, target, animated: false })) };
}
