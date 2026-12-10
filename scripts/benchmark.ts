import { performance } from "node:perf_hooks";
import { arch, platform } from "node:os";
import { recommend } from "../lib/advisor";

const count = 2400;
const input = (index:number) => ({ task:"classification" as const, description:`seeded case ${index}`, monthlyRequests:100 + (index % 10_000), inputTokens:100 + (index % 3000), outputTokens:20 + (index % 500), budget:1 + (index % 50), minContext:0, region:"us-east-1", imageRequired:false, streamingRequired:index % 2 === 0, toolsRequired:index % 7 === 0, objective:index % 5 === 0 ? "strict-budget" as const : "balanced" as const });
for (let index = 0; index < 100; index++) recommend(input(index));
const memoryBefore = process.memoryUsage().heapUsed;
const timings:number[] = [];
let eligible = 0, priced = 0, compliant = 0, totalCost = 0;
const started = performance.now();
for (let index = 0; index < count; index++) {
  const caseStarted = performance.now();
  const result = recommend(input(index));
  timings.push(performance.now() - caseStarted);
  const selected = result.recommendations[0];
  if (selected) {
    eligible++;
    if (selected.monthlyCost !== null) { priced++; totalCost += selected.monthlyCost; if (selected.monthlyCost <= input(index).budget) compliant++; }
  }
}
const processingMs = performance.now() - started;
const sorted = timings.toSorted((a,b) => a-b);
const percentile = (value:number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * value))];
console.log(JSON.stringify({
  datasetVersion:"3.0", seed:20261210, executionMode:"public-simulation", runtime:process.version,
  platform:platform(), architecture:arch(), warmupCases:100, cases:count, eligible, priced,
  strictBudgetCompliance:priced ? compliant / priced : 1,
  estimatedSelectedCostUsd:Number(totalCost.toFixed(6)), processingMs:Number(processingMs.toFixed(2)),
  meanRecommendationMs:Number((processingMs / count).toFixed(6)), medianRecommendationMs:Number(percentile(.5).toFixed(6)),
  p95RecommendationMs:Number(percentile(.95).toFixed(6)), p99RecommendationMs:Number(percentile(.99).toFixed(6)),
  heapDeltaMb:Number(((process.memoryUsage().heapUsed - memoryBefore) / 1024 / 1024).toFixed(3)),
  limitations:["Synthetic workloads","Heuristic task-fit assumptions","Simulated provider latency","Timer overhead is included","Does not evaluate model intelligence"]
}, null, 2));
