import type { Scenario, TaskKind, WorkloadTask } from "./types";

type Template = Pick<Scenario, "name" | "category" | "description" | "monthlyRequests" | "budget" | "inputTokens" | "outputTokens" | "imageRequired" | "streamingRequired" | "toolsRequired" | "cacheHitRate"> & { tasks: Array<Omit<WorkloadTask, "monthlyRequests">> };

const tasks = (items: Array<[string, TaskKind, number, boolean, string]>): Template["tasks"] =>
  items.map(([name, kind, percentage, requiresModel, rationale]) => ({
    id: `task-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`, name, kind, percentage, requiresModel, rationale,
    inputTokens: kind === "lookup" ? 0 : kind === "rag" ? 1800 : 600,
    outputTokens: kind === "lookup" ? 0 : kind === "classification" ? 30 : 180,
    modalities: name.toLowerCase().includes("image") ? ["text", "image"] : ["text"]
  }));

export const scenarioTemplates: Record<Exclude<Scenario["category"], "custom">, Template> = {
  ecommerce: {
    name: "E-commerce AI infrastructure", category: "ecommerce",
    description: "Online store with support, order tracking, product guidance, image understanding and review classification.",
    monthlyRequests: 100_000, budget: 200, inputTokens: 700, outputTokens: 180,
    imageRequired: true, streamingRequired: true, toolsRequired: true, cacheHitRate: 25,
    tasks: tasks([
      ["Order status lookup", "lookup", 24, false, "An exact database lookup is cheaper and more reliable than generation."],
      ["Customer support", "chat", 28, true, "Open-ended support needs controlled text generation."],
      ["Product comparison", "reasoning", 18, true, "The response must synthesize structured product attributes."],
      ["Product image understanding", "chat", 10, true, "The request requires verified image input."],
      ["Review classification", "classification", 20, true, "Short structured labels suit an economy model and batch mode."]
    ])
  },
  software: {
    name: "Software engineering assistant", category: "software",
    description: "Code explanation, documentation, debugging and complexity-aware escalation without executing generated code.",
    monthlyRequests: 60_000, budget: 240, inputTokens: 1400, outputTokens: 500,
    imageRequired: false, streamingRequired: true, toolsRequired: true, cacheHitRate: 12,
    tasks: tasks([["Code explanation", "coding", 35, true, "Repository-aware explanation requires coding suitability."], ["Documentation", "summarization", 25, true, "Documentation generation uses bounded context."], ["Debugging", "coding", 30, true, "Complex debugging uses capability-first escalation."], ["Complexity classification", "classification", 10, true, "A small model can classify before escalation."]])
  },
  rag: {
    name: "Enterprise RAG infrastructure", category: "rag",
    description: "Synthetic document ingestion, retrieval, reranking, grounded answer simulation and source citation.",
    monthlyRequests: 80_000, budget: 300, inputTokens: 2200, outputTokens: 320,
    imageRequired: false, streamingRequired: true, toolsRequired: true, cacheHitRate: 18,
    tasks: tasks([["Document embedding", "embedding", 15, true, "Retrieval needs a dedicated embedding model."], ["Knowledge retrieval", "rag", 30, true, "Local retrieval selects bounded context."], ["Grounded answer", "rag", 45, true, "Generation must use supplied sources."], ["Citation validation", "classification", 10, false, "Deterministic source checks run before returning the answer."]])
  },
  support: {
    name: "High-throughput customer support", category: "support",
    description: "Cache-heavy support with exact FAQ responses, bounded concurrency, fallback and graceful degradation.",
    monthlyRequests: 1_000_000, budget: 500, inputTokens: 420, outputTokens: 130,
    imageRequired: false, streamingRequired: true, toolsRequired: false, cacheHitRate: 45,
    tasks: tasks([["Exact FAQ", "lookup", 35, false, "Known FAQs use deterministic retrieval."], ["Ticket classification", "classification", 25, true, "A compact structured response is sufficient."], ["Support response", "chat", 35, true, "Unmatched requests use bounded generation."], ["Account status", "lookup", 5, false, "Personalized status must bypass semantic caching."]])
  },
  batch: {
    name: "Large-scale batch AI processing", category: "batch",
    description: "Asynchronous classification and summarization jobs with bounded queues, retries and idempotency.",
    monthlyRequests: 5_000_000, budget: 900, inputTokens: 800, outputTokens: 90,
    imageRequired: false, streamingRequired: false, toolsRequired: false, cacheHitRate: 4,
    tasks: tasks([["Document classification", "classification", 55, true, "Batch-compatible classification tolerates delay."], ["Metadata extraction", "classification", 25, true, "Structured output is validated before persistence."], ["Document summary", "summarization", 20, true, "Summaries run behind a bounded queue."]])
  }
};

export function createScenario(category: Scenario["category"] = "ecommerce"): Scenario {
  const template = category === "custom" ? scenarioTemplates.ecommerce : scenarioTemplates[category];
  const volume = template.monthlyRequests;
  return {
    version: 3, id: `scenario-${category}`, ...template,
    description: template.description,
    tasks: template.tasks.map(task => ({ ...task, modalities: [...task.modalities], monthlyRequests: Math.round(volume * task.percentage / 100) })),
    region: "us-east-1", objective: "balanced",
    weights: { quality: 45, capability: 25, cost: 10, latency: 10, risk: 10 },
    failureMode: "none"
  };
}

export function rebalanceTasks(tasksToBalance: WorkloadTask[], volume: number): WorkloadTask[] {
  return tasksToBalance.map(task => ({ ...task, monthlyRequests: Math.round(volume * task.percentage / 100) }));
}

export function extractWorkload(description: string, current: Scenario): Partial<Scenario> & { assumptions: string[] } {
  const text = description.toLowerCase();
  const assumptions: string[] = [];
  const requests = description.match(/([\d,.]+)\s*(?:monthly\s*)?(?:ai\s*)?requests?/i);
  const budget = description.match(/(?:budget(?:\s+is)?|under)\s*\$?([\d,.]+)/i) ?? description.match(/\$([\d,.]+)/);
  const category: Scenario["category"] = /e-?commerce|online store|product/.test(text) ? "ecommerce" : /code|software|debug/.test(text) ? "software" : /retrieval|rag|document/.test(text) ? "rag" : /batch|asynchronous|queue/.test(text) ? "batch" : /support|ticket|faq/.test(text) ? "support" : "custom";
  const base = category === "custom" ? current : createScenario(category);
  if (!requests) assumptions.push(`Traffic retained at ${current.monthlyRequests.toLocaleString()} requests/month.`);
  if (!budget) assumptions.push(`Budget retained at $${current.budget}/month.`);
  if (!/region|us-east|us-west|europe|asia/.test(text)) assumptions.push(`Region retained as ${current.region}.`);
  const monthlyRequests = requests ? Number(requests[1].replace(/,/g, "")) : current.monthlyRequests;
  const parsedBudget = budget ? Number(budget[1].replace(/,/g, "")) : current.budget;
  return {
    ...base, description: description.slice(0, 1200), monthlyRequests, budget: parsedBudget,
    imageRequired: /image|vision|photo/.test(text) || base.imageRequired,
    toolsRequired: /tool|order tracking|database|lookup/.test(text) || base.toolsRequired,
    tasks: rebalanceTasks(base.tasks, monthlyRequests), assumptions
  };
}

export function taskPercentageTotal(items: WorkloadTask[]) { return items.reduce((sum, task) => sum + task.percentage, 0); }
