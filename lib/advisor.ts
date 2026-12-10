import { models } from "@/data/catalog";
import { estimateTextCost } from "./pricing";
import type { AdvisorInput, Recommendation, RejectedModel } from "./types";

const weights = {
  balanced: { quality:.35, latency:.20, cost:.30, capability:.15 },
  cost: { quality:.15, latency:.10, cost:.60, capability:.15 },
  quality: { quality:.65, latency:.10, cost:.10, capability:.15 },
  latency: { quality:.15, latency:.60, cost:.10, capability:.15 },
  "strict-budget": { quality:.20, latency:.10, cost:.55, capability:.15 }
};

export function recommend(input: AdvisorInput): { recommendations: Recommendation[]; rejected: RejectedModel[] } {
  const eligible: { model: typeof models[number]; cost: number }[] = [];
  const rejected: RejectedModel[] = [];
  for (const model of models) {
    const reasons: string[] = [];
    const cost = estimateTextCost(model, input.inputTokens, input.outputTokens, input.monthlyRequests);
    if (model.lifecycle !== "active") reasons.push("Model is not active");
    if (!model.regions.includes(input.region)) reasons.push(`Unavailable in ${input.region} in this snapshot`);
    if (input.imageRequired && !model.input.includes("image")) reasons.push("Image input unsupported");
    if (input.streamingRequired && model.streaming !== true) reasons.push("Streaming not verified");
    if (input.toolsRequired && model.tools !== true) reasons.push("Tool calling not verified");
    if (model.context !== null && model.context < input.minContext) reasons.push("Context window too small");
    if (model.context === null && input.minContext > 0) reasons.push("Context window is unverified");
    if (cost === null) reasons.push("Verified model-specific pricing unavailable");
    if (cost !== null && (input.objective === "strict-budget" || input.budget > 0) && cost > input.budget) reasons.push("Estimated monthly cost exceeds budget");
    if (reasons.length) rejected.push({ model, reasons }); else eligible.push({ model, cost: cost as number });
  }
  const maxCost = Math.max(...eligible.map(x => x.cost), 0.000001);
  const w = weights[input.objective];
  const recommendations = eligible.map(({ model, cost }) => {
    const costScore = 100 * (1 - cost / maxCost);
    const capability = (input.toolsRequired ? 25 : 0) + (input.streamingRequired ? 25 : 0) + (input.imageRequired ? 25 : 0) + 25;
    const score = model.qualityAssumption*w.quality + model.latencyAssumption*w.latency + costScore*w.cost + capability*w.capability;
    return { model, score, monthlyCost:cost, quality:model.qualityAssumption, latency:model.latencyAssumption, evidence:"synthetic" as const, reasons:[`Meets all verified hard constraints`, `${input.objective.replace("-", " ")} objective score ${score.toFixed(1)}`, `Cost uses official token pricing and supplied volume`] };
  }).sort((a,b) => b.score-a.score);
  return { recommendations, rejected };
}

export function paretoFrontier(items: Recommendation[]): Recommendation[] {
  return items.filter(a => !items.some(b => b !== a && b.monthlyCost <= a.monthlyCost && b.quality >= a.quality && b.latency >= a.latency && (b.monthlyCost < a.monthlyCost || b.quality > a.quality || b.latency > a.latency)));
}
