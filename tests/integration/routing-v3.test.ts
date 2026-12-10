import { describe, expect, it } from "vitest";
import { architectureGraph } from "@/lib/architecture";
import { buildRouteEvents } from "@/lib/routing";
import { createScenario } from "@/lib/workload";

describe("typed routing and architecture", () => {
  it("emits a deterministic handler path", () => { const scenario = createScenario("ecommerce"); scenario.tasks = [scenario.tasks[0]]; const events = buildRouteEvents(scenario); expect(events.some(event => event.type === "DETERMINISTIC_HANDLER_SELECTED")).toBe(true); expect(events.some(event => event.type === "INFERENCE_STARTED")).toBe(false); });
  it("bounds provider failure with retry and fallback", () => { const scenario = createScenario("software"); scenario.failureMode = "provider"; const events = buildRouteEvents(scenario); expect(events.filter(event => event.type === "RETRY_STARTED")).toHaveLength(1); expect(events.some(event => event.type === "FALLBACK_SELECTED")).toBe(true); });
  it("fails before inference on budget rejection", () => { const scenario = createScenario("software"); scenario.failureMode = "budget"; const events = buildRouteEvents(scenario); expect(events.some(event => event.type === "BUDGET_REJECTED")).toBe(true); expect(events.some(event => event.type === "INFERENCE_STARTED")).toBe(false); });
  it("adds queue only for batch architecture", () => { expect(architectureGraph(createScenario("batch")).nodes.some(node => node.id === "queue")).toBe(true); expect(architectureGraph(createScenario("ecommerce")).nodes.some(node => node.id === "queue")).toBe(false); });
  it("adds retrieval only for RAG", () => expect(architectureGraph(createScenario("rag")).nodes.some(node => node.id === "retrieval")).toBe(true));
});
