import { describe, expect, it } from "vitest";
import { createScenario, extractWorkload, taskPercentageTotal } from "@/lib/workload";

describe("workload extraction and decomposition", () => {
  it("extracts an e-commerce workload, traffic and budget", () => { const current = createScenario("support"); const result = extractWorkload("I am building an e-commerce store with 100,000 monthly AI requests, image understanding and a budget of $200.", current); expect(result.category).toBe("ecommerce"); expect(result.monthlyRequests).toBe(100_000); expect(result.budget).toBe(200); expect(result.imageRequired).toBe(true); });
  it("exposes missing values as assumptions", () => { const result = extractWorkload("Build a coding assistant", createScenario()); expect(result.assumptions.length).toBeGreaterThan(0); });
  it("keeps flagship task percentages balanced", () => { for (const category of ["ecommerce","software","rag","support","batch"] as const) expect(taskPercentageTotal(createScenario(category).tasks)).toBe(100); });
  it("uses deterministic order lookup", () => { const task = createScenario("ecommerce").tasks.find(item => item.name === "Order status lookup"); expect(task?.requiresModel).toBe(false); expect(task?.monthlyRequests).toBe(24_000); });
});
