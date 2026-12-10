import { describe, expect, it } from "vitest";
import { normalizedWeights, paretoFrontier, recommend } from "@/lib/advisor";
import type { AdvisorInput, Recommendation } from "@/lib/types";

const base: AdvisorInput = { task:"chat", description:"support", monthlyRequests:1000, inputTokens:500, outputTokens:100, budget:100, minContext:0, region:"us-east-1", imageRequired:false, streamingRequired:true, toolsRequired:false, objective:"balanced" };

describe("hard constraints", () => {
  it("returns eligible candidates and explicit ranks", () => { const result = recommend(base); expect(result.recommendations.length).toBeGreaterThan(0); expect(result.recommendations.map(item => item.rank)).toEqual(result.recommendations.map((_, index) => index + 1)); });
  it("removes text-only candidates when image input is required", () => { const result = recommend({ ...base, imageRequired:true }); expect(result.recommendations.every(item => item.model.input.includes("image"))).toBe(true); expect(result.rejected.some(item => item.reasons.includes("Image input is unsupported"))).toBe(true); });
  it("rejects an unknown region", () => expect(recommend({ ...base, region:"ap-south-9" }).recommendations).toHaveLength(0));
  it("fails closed for unverified context", () => expect(recommend({ ...base, minContext:100_000 }).recommendations.every(item => item.model.context !== null && item.model.context >= 100_000)).toBe(true));
  it("excludes unknown prices from strict-budget selection", () => expect(recommend({ ...base, objective:"strict-budget" }).recommendations.every(item => item.monthlyCost !== null)).toBe(true));
  it("returns infeasible records when cost exceeds budget", () => { const result = recommend({ ...base, monthlyRequests:10_000_000, budget:.01, objective:"strict-budget" }); expect(result.recommendations).toHaveLength(0); expect(result.rejected.some(item => item.status === "infeasible")).toBe(true); });
  it("rejects invalid numeric input", () => expect(() => recommend({ ...base, monthlyRequests:-1 })).toThrow(/finite and non-negative/));
  it("bounds public simulation volume", () => expect(() => recommend({ ...base, monthlyRequests:10_000_001 })).toThrow(/bounded/));
});

describe("workload-specific ranking", () => {
  it("changes the recommendation between chat and coding", () => { const chat = recommend(base).recommendations[0]; const coding = recommend({ ...base, task:"coding" }).recommendations[0]; expect(chat.model.id).not.toBe(coding.model.id); });
  it("uses task-specific explanations", () => { const coding = recommend({ ...base, task:"coding" }).recommendations[0]; expect(coding.reasons.join(" ")).toContain("coding"); });
  it("emits a contribution for every criterion", () => { const item = recommend(base).recommendations[0]; expect(item.contributions.map(value => value.criterion).sort()).toEqual(["capability","cost","latency","quality","risk"]); expect(item.contributions.reduce((sum, value) => sum + value.contribution, 0)).toBeCloseTo(item.score, 8); });
  it("normalizes custom weights", () => { const weights = normalizedWeights({ ...base, objective:"custom", weights:{ quality:3, capability:2, cost:2, latency:1, risk:2 } }); expect(Object.values(weights).reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 10); });
  it("changes scores when objective weights change", () => { const cost = recommend({ ...base, objective:"cost" }).recommendations[0]; const quality = recommend({ ...base, objective:"quality" }).recommendations.find(item => item.model.id === cost.model.id); expect(quality?.score).not.toBe(cost.score); });
  it("attaches individual rejection and counterfactual records", () => { const result = recommend({ ...base, imageRequired:true }); expect(result.rejected.every(item => item.reasons.length > 0 && item.changesToWin.length > 0)).toBe(true); });
});

describe("Pareto frontier", () => {
  it("removes a known dominated candidate", () => {
    const model = recommend(base).recommendations[0].model;
    const item = (cost:number, quality:number, latency:number, rank:number): Recommendation => ({ model:{ ...model, id:`model-${rank}` }, monthlyCost:cost, quality, latency, rank, score:quality, capabilityFit:100, riskPenalty:0, reasons:[], limitations:[], upgradeConditions:[], fallback:null, contributions:[], evidence:"synthetic" });
    const frontier = paretoFrontier([item(1,90,90,1), item(2,80,80,2), item(0.5,70,95,3)]);
    expect(frontier.map(value => value.model.id)).not.toContain("model-2");
    expect(frontier).toHaveLength(2);
  });
});
