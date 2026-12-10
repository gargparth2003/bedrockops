import { describe, expect, it } from "vitest";
import { cacheBreakEven, costSummary, scenarioTaskCosts } from "@/lib/finops";
import { createScenario } from "@/lib/workload";

describe("application FinOps", () => {
  it("assigns zero model cost to deterministic tasks", () => { const item = scenarioTaskCosts(createScenario("ecommerce")).find(value => !value.task.requiresModel); expect(item?.baseline).toBe(0); expect(item?.model).toBe("Deterministic service"); });
  it("reconciles the ordered waterfall", () => { const result = costSummary(createScenario("support")); expect(result.final).toBeCloseTo(Math.max(0, result.baseline - result.deterministicSavings - result.cacheSavings) + result.retryOverhead, 8); });
  it("does not treat unresolved embedding price as zero", () => { const result = costSummary(createScenario("rag")); expect(result.hasUnknown).toBe(true); expect(result.tasks.some(item => item.task.kind === "embedding" && item.baseline === null)).toBe(true); });
  it("calculates cache break-even percentage", () => expect(cacheBreakEven(1000, .01, 2)).toBe(20));
});
