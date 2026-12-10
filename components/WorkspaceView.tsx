"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CartesianGrid, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { models, catalogMeta } from "@/data/catalog";
import { counterfactual, paretoFrontier, recommend } from "@/lib/advisor";
import { costSummary, scenarioTaskCosts } from "@/lib/finops";
import { buildRouteEvents } from "@/lib/routing";
import { useScenarioStore } from "@/lib/scenario-store";
import { createScenario, extractWorkload, taskPercentageTotal } from "@/lib/workload";
import { formatMoney } from "@/lib/pricing";
import type { AdvisorInput, EvidenceKind, Objective, Scenario, WorkloadTask } from "@/lib/types";
import { ArchitectureWorkspace } from "./ArchitectureWorkspace";

type Workspace = "advisor" | "compare" | "applications" | "architecture" | "router" | "finops" | "reliability" | "evaluation";

export function WorkspaceView({ workspace, legacySlug }: { workspace: Workspace; legacySlug: string[] }) {
  if (workspace === "advisor") return <AdvisorWorkspace />;
  if (workspace === "compare") return <ComparisonWorkspace modelId={legacySlug[0] === "models" ? legacySlug[1] : undefined} />;
  if (workspace === "applications") return <ApplicationWorkspace />;
  if (workspace === "architecture") return <ArchitectureWorkspace />;
  if (workspace === "router") return <RouterWorkspace />;
  if (workspace === "finops") return <FinOpsWorkspace />;
  if (workspace === "reliability") return <ReliabilityWorkspace />;
  return <EvaluationWorkspace />;
}

function advisorInput(scenario: Scenario, task?: WorkloadTask): AdvisorInput {
  const selected = task ?? scenario.tasks.find(item => item.requiresModel && item.kind !== "embedding");
  const kind = selected?.kind;
  return {
    task: kind && !["lookup", "embedding"].includes(kind) ? kind as AdvisorInput["task"] : "chat",
    description: scenario.description, monthlyRequests: selected?.monthlyRequests ?? scenario.monthlyRequests,
    inputTokens: selected?.inputTokens ?? scenario.inputTokens, outputTokens: selected?.outputTokens ?? scenario.outputTokens,
    budget: scenario.budget, minContext: kind === "rag" ? 100_000 : 0, region: scenario.region,
    imageRequired: scenario.imageRequired || Boolean(selected?.modalities.includes("image")),
    streamingRequired: scenario.streamingRequired, toolsRequired: scenario.toolsRequired && kind !== "classification",
    structuredRequired: kind === "classification", objective: scenario.objective, weights: scenario.weights
  };
}

function AdvisorWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const patch = useScenarioStore(state => state.patch);
  const setScenario = useScenarioStore(state => state.setScenario);
  const [description, setDescription] = useState(scenario.description);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [activeTask, setActiveTask] = useState(scenario.tasks.find(task => task.requiresModel && task.kind !== "embedding")?.id);
  const task = scenario.tasks.find(item => item.id === activeTask) ?? scenario.tasks.find(item => item.requiresModel && item.kind !== "embedding");
  const result = useMemo(() => recommend(advisorInput(scenario, task)), [scenario, task]);
  const selected = result.recommendations[0];
  const total = taskPercentageTotal(scenario.tasks);
  function applyDescription() {
    const extracted = extractWorkload(description, scenario);
    const { assumptions: nextAssumptions, ...next } = extracted;
    setScenario({ ...scenario, ...next } as Scenario);
    setAssumptions(nextAssumptions);
  }
  function addTask() {
    const id = `task-custom-${Date.now()}`;
    const next: WorkloadTask = { id, name: "New task", kind: "chat", percentage: 0, monthlyRequests: 0, requiresModel: true, inputTokens: scenario.inputTokens, outputTokens: scenario.outputTokens, modalities: ["text"], rationale: "User-added task; configure and validate its allocation before relying on the recommendation." };
    patch({ tasks: [...scenario.tasks, next] });
    setActiveTask(id);
  }
  function removeTask(id: string) {
    if (scenario.tasks.length <= 1) return;
    patch({ tasks: scenario.tasks.filter(item => item.id !== id) });
    if (activeTask === id) setActiveTask(undefined);
  }

  return <section className="workspace-section advisor-workspace">
    <div className="section-intro"><div><span className="eyebrow">FLAGSHIP DECISION WORKSPACE</span><h2>Requirements → decomposition → decision record</h2><p>Every result comes from the shared scenario, hard constraints and inspectable scoring—not a universal model ranking.</p></div><EvidenceBadge kind="simulated" label="PUBLIC SIMULATION" /></div>
    <div className="advisor-panels">
      <section className="panel config-panel"><div className="panel-heading"><div><span className="step-label">01 / REQUIREMENTS</span><h3>Workload configuration</h3></div></div>
        <label className="field"><span>Describe the application</span><textarea maxLength={1200} value={description} onChange={event => setDescription(event.target.value)} /></label>
        <button className="primary-button full-button" onClick={applyDescription}>Extract requirements</button>
        {assumptions.length > 0 && <div className="assumption-box"><strong>Editable defaults used</strong>{assumptions.map(item => <span key={item}>{item}</span>)}</div>}
        <div className="form-grid compact">
          <label className="field"><span>Monthly requests</span><input type="number" min="1" max="10000000" value={scenario.monthlyRequests} onChange={event => patch({ monthlyRequests: clamp(event.target.value, 1, 10_000_000) })} /></label>
          <label className="field"><span>Budget (USD)</span><input type="number" min="0" max="1000000" value={scenario.budget} onChange={event => patch({ budget: clamp(event.target.value, 0, 1_000_000) })} /></label>
          <label className="field"><span>Objective</span><select value={scenario.objective} onChange={event => patch({ objective: event.target.value as Objective })}><option value="balanced">Balanced</option><option value="cost">Minimum cost</option><option value="quality">Highest heuristic fit</option><option value="latency">Lowest simulated latency</option><option value="capability">Maximum capability</option><option value="strict-budget">Strict budget</option><option value="custom">Custom weights</option></select></label>
          <label className="field"><span>Task to inspect</span><select value={task?.id} onChange={event => setActiveTask(event.target.value)}>{scenario.tasks.filter(item => item.requiresModel && item.kind !== "embedding").map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        </div>
        <div className="check-grid"><label className="check-row"><input type="checkbox" checked={scenario.imageRequired} onChange={event => patch({ imageRequired: event.target.checked })} />Require image input</label><label className="check-row"><input type="checkbox" checked={scenario.toolsRequired} onChange={event => patch({ toolsRequired: event.target.checked })} />Require tools</label><label className="check-row"><input type="checkbox" checked={scenario.streamingRequired} onChange={event => patch({ streamingRequired: event.target.checked })} />Require streaming</label></div>
        <details open={scenario.objective === "custom"}><summary>Objective weights</summary>{Object.entries(scenario.weights).map(([criterion, value]) => <label className="range-row" key={criterion}><span>{criterion} <strong>{value}</strong></span><input type="range" min="0" max="100" value={value} onChange={event => patch({ objective: "custom", weights: { ...scenario.weights, [criterion]: Number(event.target.value) } })} /></label>)}</details>
        <div className="task-heading"><h4>Task allocation <span className={total === 100 ? "good-text" : "danger-text"}>{total}%</span></h4><button className="text-button" onClick={addTask} disabled={scenario.tasks.length >= 25}>Add task</button></div>
        <div className="task-list">{scenario.tasks.map(item => <div className="task-row" key={item.id}><button onClick={() => item.requiresModel && setActiveTask(item.id)} className={item.id === task?.id ? "active" : ""}><span>{item.name}</span><small>{item.requiresModel ? item.kind : "deterministic"}</small></button><input aria-label={`${item.name} percentage`} type="number" min="0" max="100" value={item.percentage} onChange={event => patch({ tasks: scenario.tasks.map(candidate => candidate.id === item.id ? { ...candidate, percentage: clamp(event.target.value, 0, 100), monthlyRequests: Math.round(scenario.monthlyRequests * clamp(event.target.value, 0, 100) / 100) } : candidate) })} /><button className="task-remove" aria-label={`Remove ${item.name}`} onClick={() => removeTask(item.id)} disabled={scenario.tasks.length <= 1}>×</button></div>)}</div>
      </section>

      <section className="panel recommendation-panel"><div className="panel-heading"><div><span className="step-label">02 / RECOMMENDATION</span><h3>Engineering decision</h3></div><EvidenceBadge kind="heuristic" /></div>
        {selected ? <>
          <div className="selected-model"><div><span>PRIMARY FOR {task?.name.toUpperCase()}</span><h2>{selected.model.name}</h2><p>{selected.model.provider} · {selected.model.id}</p></div><div className="decision-score"><strong>{selected.score.toFixed(1)}</strong><span>decision score</span></div></div>
          <div className="metric-strip"><Metric label="Rank" value={`#${selected.rank}`} evidence="heuristic" /><Metric label="Monthly estimate" value={formatMoney(selected.monthlyCost)} evidence={selected.monthlyCost === null ? "unknown" : "estimated"} /><Metric label="Eligible" value={String(result.recommendations.length)} evidence="verified" /></div>
          <h4>Task-to-service allocation</h4><div className="allocation-list">{scenarioTaskCosts(scenario).map(item => <div key={item.task.id}><span><strong>{item.task.name}</strong><small>{item.task.monthlyRequests.toLocaleString()} requests</small></span><span><strong>{item.model}</strong><small>{formatMoney(item.optimized)}</small></span></div>)}</div>
          <h4>Eligible alternatives</h4><div className="candidate-table">{result.recommendations.slice(0, 4).map(candidate => <div key={candidate.model.id} className={candidate.rank === 1 ? "selected" : ""}><span>#{candidate.rank}</span><strong>{candidate.model.name}</strong><span>{candidate.score.toFixed(1)}</span><span>{formatMoney(candidate.monthlyCost)}</span></div>)}</div>
          <div className="architecture-preview"><span>Browser → validation → task classifier → scoped cache → model router → budget ledger → simulation adapter → telemetry</span><Link href="/console/architecture">Inspect architecture</Link></div>
        </> : <div className="empty-state"><EvidenceBadge kind="unknown" label="NO FEASIBLE RECOMMENDATION" /><h2>Requirements conflict</h2><p>No candidate satisfies every hard constraint and evidence requirement. The rejected-candidate record explains the changes needed.</p></div>}
      </section>

      <aside className="panel intelligence-panel"><div className="panel-heading"><div><span className="step-label">03 / DECISION INTELLIGENCE</span><h3>Why this model?</h3></div></div>
        {selected ? <>
          <div className="reason-list">{selected.reasons.map((reason, index) => <div key={reason}><span>{index + 1}</span><p>{reason}</p></div>)}</div>
          <h4>Score contribution waterfall</h4><div className="contribution-list">{selected.contributions.map(item => <div key={item.criterion}><div><span>{item.criterion}</span><EvidenceBadge kind={item.evidence} /></div><div className="contribution-bar"><i style={{ width: `${Math.max(2, item.contribution)}%` }} /></div><small>{item.raw.toFixed(1)} raw × {(item.weight * 100).toFixed(0)}% = {item.contribution.toFixed(1)}</small></div>)}</div>
          <details open><summary>Limitations and risks</summary>{selected.limitations.map(item => <p key={item}>{item}</p>)}</details>
          <details><summary>When to choose another model</summary>{selected.upgradeConditions.map(item => <p key={item}>{item}</p>)}<p>Fallback: {selected.fallback ?? "No compatible fallback in this result."}</p></details>
          <details><summary>Why not alternatives?</summary>{result.rejected.slice(0, 6).map(item => <div className="rejection" key={item.model.id}><strong>{item.model.name} · {item.status}</strong><p>{item.reasons.join("; ")}</p><small>{item.changesToWin[0]}</small></div>)}</details>
        </> : <div className="rejection-list">{result.rejected.map(item => <div className="rejection" key={item.model.id}><strong>{item.model.name} · {item.status}</strong><p>{item.reasons.join("; ")}</p><small>{item.changesToWin[0]}</small></div>)}</div>}
      </aside>
    </div>
  </section>;
}

function ComparisonWorkspace({ modelId }: { modelId?: string }) {
  const scenario = useScenarioStore(state => state.scenario);
  const [selectedIds, setSelectedIds] = useState(() => modelId ? [decodeURIComponent(modelId), "deepseek.v3.2", "minimax.minimax-m2.1"] : ["deepseek.v3.2", "minimax.minimax-m2.1", "nvidia.nemotron-nano-9b-v2"]);
  const result = recommend(advisorInput(scenario));
  const candidates = result.recommendations.filter(item => selectedIds.includes(item.model.id));
  const frontier = new Set(paretoFrontier(result.recommendations).map(item => item.model.id));
  const selected = candidates[0] ?? result.recommendations[0];
  const chart = result.recommendations.filter(item => item.monthlyCost !== null).map(item => ({ name: item.model.name, cost: item.monthlyCost, fit: item.quality, latency: item.latency, frontier: frontier.has(item.model.id) }));
  function toggle(id: string) { setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 5 ? [...current, id] : current); }
  return <section className="workspace-section"><div className="section-intro"><div><span className="eyebrow">WORKLOAD-SPECIFIC COMPARISON</span><h2>Compare evidence, expenditure and trade-offs</h2><p>Select two to five models. Unknown values remain unknown and cannot silently become zero.</p></div><span className="catalog-date">Catalog {catalogMeta.version}<br />verified {catalogMeta.verified}</span></div>
    <div className="model-picker">{models.map(model => <label key={model.id} className={selectedIds.includes(model.id) ? "active" : ""}><input type="checkbox" checked={selectedIds.includes(model.id)} onChange={() => toggle(model.id)} disabled={!selectedIds.includes(model.id) && selectedIds.length >= 5} /><span>{model.name}</span><small>{model.provider}</small></label>)}</div>
    <div className="comparison-layout"><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Model</th><th>Task fit</th><th>Input / output</th><th>Context</th><th>Tools</th><th>Monthly cost</th><th>Rank</th></tr></thead><tbody>{selectedIds.map(id => { const model = models.find(item => item.id === id)!; const rec = result.recommendations.find(item => item.model.id === id); const reject = result.rejected.find(item => item.model.id === id); return <tr key={id}><th>{model.name}<small>{model.provider}</small></th><td>{model.taskFit?.[advisorInput(scenario).task] ?? "Unknown"}<EvidenceBadge kind="heuristic" /></td><td>{model.input.join(" + ")} → {model.output.join(" + ")}</td><td>{model.context?.toLocaleString() ?? "Unknown"}</td><td>{known(model.tools)}</td><td>{rec ? formatMoney(rec.monthlyCost) : "Not eligible"}</td><td>{rec ? `#${rec.rank}` : reject?.status}</td></tr>; })}</tbody></table></div></div>
      <div className="panel chart-panel"><h3>Cost versus task-fit assumptions</h3><p className="caption">Only candidates with dimensioned prices are plotted. Fit is heuristic—not measured model quality.</p><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" dataKey="cost" name="Monthly USD" unit="$" /><YAxis type="number" dataKey="fit" name="Task fit" domain={[0, 100]} /><Tooltip cursor={{ strokeDasharray: "3 3" }} /><Legend /><Scatter name="Eligible models" data={chart} fill="#0073bb" /></ScatterChart></ResponsiveContainer></div><p><strong>Pareto frontier:</strong> {Array.from(frontier).map(id => models.find(item => item.id === id)?.name).join(", ") || "Insufficient comparable priced evidence"}.</p></div></div>
    {selected && <div className="panel decision-compare"><h3>Verdict for {scenario.name}</h3><p>{selected.reasons.join(" ")}</p><div className="comparison-cards">{candidates.slice(0, 3).map(candidate => <div key={candidate.model.id}><strong>{candidate.model.name}</strong><span>{candidate.score.toFixed(1)} score · {formatMoney(candidate.monthlyCost)}</span><p>{candidate === selected ? "Current leader." : counterfactual(candidate, selected)}</p></div>)}</div></div>}
  </section>;
}

function ApplicationWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const selectTemplate = useScenarioStore(state => state.selectTemplate);
  const [ran, setRan] = useState(false);
  const costs = scenarioTaskCosts(scenario);
  const categories: Scenario["category"][] = ["ecommerce", "software", "rag", "support", "batch"];
  return <section className="workspace-section"><div className="section-intro"><div><span className="eyebrow">FIVE FLAGSHIP CASE STUDIES</span><h2>{scenario.name}</h2><p>{scenario.description}</p></div><EvidenceBadge kind="simulated" /></div>
    <div className="case-tabs">{categories.map(category => { const item = createScenario(category); return <button key={category} className={scenario.category === category ? "active" : ""} onClick={() => { selectTemplate(category); setRan(false); }}><strong>{item.name}</strong><span>{item.tasks.length} decomposed tasks</span></button>; })}</div>
    <div className="studio-grid"><div className="panel"><h3>Business functions and routing</h3><div className="workflow-list">{costs.map((item, index) => <div key={item.task.id}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{item.task.name}</strong><p>{item.task.rationale}</p></div><div><strong>{item.model}</strong><small>{item.task.percentage}% · {formatMoney(item.optimized)}</small></div></div>)}</div></div>
      <div className="panel"><h3>Interactive request</h3><label className="field"><span>Synthetic task</span><select><option>{scenario.tasks[0]?.name}</option>{scenario.tasks.slice(1).map(task => <option key={task.id}>{task.name}</option>)}</select></label><button className="primary-button full-button" onClick={() => setRan(true)}>Run routed simulation</button>{ran ? <div className="request-result"><EvidenceBadge kind="simulated" /><h4>{scenario.tasks[0]?.requiresModel ? "Model route selected" : "Deterministic handler selected"}</h4><p>{scenario.tasks[0]?.rationale}</p><ol>{buildRouteEvents(scenario).slice(0, 6).map(event => <li key={event.id}>{event.type.replaceAll("_", " ")} — {event.detail}</li>)}</ol></div> : <div className="empty-small">Run the request to generate a typed trace. No external request is made.</div>}</div></div>
    <div className="panel case-evidence"><h3>Engineering coverage</h3><div className="evidence-grid"><Info title="Architecture">Workload-specific topology, actual/proposed labels and failure paths.</Info><Info title="Cost">Task-level estimates; unresolved components are never treated as free.</Info><Info title="Reliability">Bounded retry, compatible fallback, queue and cache failure simulations.</Info><Info title="Security">Typed inputs, bounded payloads, no generated-code execution or arbitrary tools.</Info><Info title="Evaluation">Known expected routing outcomes; no foundation-model accuracy claim.</Info></div></div>
  </section>;
}

function RouterWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const patch = useScenarioStore(state => state.patch);
  const [step, setStep] = useState(0);
  const events = buildRouteEvents(scenario);
  const current = events[Math.min(step, events.length - 1)];
  return <section className="workspace-section"><div className="section-intro"><div><span className="eyebrow">VERSIONED POLICY v3</span><h2>Typed request orchestration</h2><p>The public adapter executes deterministic state transitions only; native Bedrock Intelligent Prompt Routing is not claimed.</p></div><EvidenceBadge kind="simulated" /></div>
    <div className="router-layout"><div className="panel"><h3>Routing policy</h3><label className="field"><span>Objective</span><select value={scenario.objective} onChange={event => patch({ objective: event.target.value as Objective })}><option value="balanced">Balanced</option><option value="cost">Cost first</option><option value="capability">Capability first</option><option value="quality">Quality-oriented heuristic</option><option value="strict-budget">Budget constrained</option></select></label><div className="pipeline-list">{["Validate bounded input","Classify business task","Choose deterministic handler","Check scoped cache","Filter capabilities","Rank candidates","Reserve budget","Execute simulation adapter","Validate response","Reconcile and trace"].map((item, index) => <div className={index <= Math.round(step / Math.max(1, events.length - 1) * 9) ? "complete" : ""} key={item}><span>{index + 1}</span><strong>{item}</strong></div>)}</div></div>
      <div className="panel"><div className="panel-heading"><div><span className="step-label">CORRELATION sim-{scenario.category}-001</span><h3>{current.type.replaceAll("_", " ")}</h3></div><span>{step + 1}/{events.length}</span></div><p>{current.detail}</p><dl className="key-values"><div><dt>Source</dt><dd>{current.source}</dd></div><div><dt>Destination</dt><dd>{current.destination}</dd></div><div><dt>Evidence</dt><dd>{current.evidence}</dd></div><div><dt>Cost</dt><dd>{formatMoney(current.estimatedCost ?? null)}</dd></div></dl><div className="trace-controls"><button className="primary-button" onClick={() => setStep(value => Math.min(events.length - 1, value + 1))}>Step request</button><button className="text-button" onClick={() => setStep(0)}>Reset</button></div></div></div>
    <div className="panel table-panel"><h3>Decision trace</h3><div className="table-scroll"><table><thead><tr><th>At</th><th>Event</th><th>Path</th><th>Evidence</th><th>Detail</th></tr></thead><tbody>{events.map((event, index) => <tr key={event.id} className={index === step ? "active-row" : ""}><td>{event.atMs}ms</td><td>{event.type}</td><td>{event.source} → {event.destination}</td><td><EvidenceBadge kind={event.evidence} /></td><td>{event.detail}</td></tr>)}</tbody></table></div></div>
  </section>;
}

function FinOpsWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const patch = useScenarioStore(state => state.patch);
  const summary = costSummary(scenario);
  const stages = [{ name: "Feasible inference baseline", value: summary.baseline }, { name: "Deterministic substitution", value: -summary.deterministicSavings }, { name: "Exact cache savings", value: -summary.cacheSavings }, { name: "Bounded retry overhead", value: summary.retryOverhead }, { name: "Final optimized estimate", value: summary.final }];
  return <section className="workspace-section"><div className="section-intro"><div><span className="eyebrow">CONSISTENT SHARED ASSUMPTIONS</span><h2>Application-wide expenditure</h2><p>Inference estimates use decimal-safe arithmetic. Infrastructure pricing not represented by a verified dimension remains unresolved.</p></div><EvidenceBadge kind="estimated" /></div>
    <div className="metric-strip wide"><Metric label="Baseline" value={formatMoney(summary.baseline)} evidence="estimated" /><Metric label="Optimized" value={formatMoney(summary.final)} evidence="estimated" /><Metric label="Budget" value={formatMoney(scenario.budget)} evidence="user" /><Metric label="Unknown components" value={summary.hasUnknown ? "Present" : "None"} evidence={summary.hasUnknown ? "unknown" : "verified"} /></div>
    <div className="finops-grid"><div className="panel"><h3>What-if controls</h3><label className="range-row"><span>Traffic <strong>{scenario.monthlyRequests.toLocaleString()}</strong></span><input type="range" min="10000" max="10000000" step="10000" value={scenario.monthlyRequests} onChange={event => patch({ monthlyRequests: Number(event.target.value) })} /></label><label className="range-row"><span>Cache hit rate <strong>{scenario.cacheHitRate}%</strong></span><input type="range" min="0" max="80" value={scenario.cacheHitRate} onChange={event => patch({ cacheHitRate: Number(event.target.value) })} /></label><label className="range-row"><span>Budget <strong>${scenario.budget}</strong></span><input type="range" min="1" max="1000" value={Math.min(1000, scenario.budget)} onChange={event => patch({ budget: Number(event.target.value) })} /></label><div className="notice">USD/INR conversion is intentionally omitted until an exchange-rate assumption is explicitly configured.</div></div>
      <div className="panel"><h3>Savings waterfall</h3><div className="waterfall">{stages.map((stage, index) => <div key={stage.name}><span>{stage.name}</span><div><i className={stage.value < 0 ? "saving" : index === stages.length - 1 ? "final" : "cost"} style={{ width: `${Math.max(5, Math.min(100, Math.abs(stage.value) / Math.max(summary.baseline, 0.0001) * 100))}%` }} /></div><strong>{stage.value < 0 ? "−" : stage.name.includes("overhead") ? "+" : ""}{formatMoney(Math.abs(stage.value))}</strong></div>)}</div><p className="caption">Each stage is applied once in order. Lower estimated expense is not proof of equivalent output quality.</p></div></div>
    <div className="panel table-panel"><h3>Task cost attribution</h3><div className="table-scroll"><table><thead><tr><th>Task</th><th>Handler / model</th><th>Volume</th><th>Baseline</th><th>After cache</th><th>Evidence</th></tr></thead><tbody>{summary.tasks.map(item => <tr key={item.task.id}><td>{item.task.name}</td><td>{item.model}</td><td>{item.task.monthlyRequests.toLocaleString()}</td><td>{formatMoney(item.baseline)}</td><td>{formatMoney(item.optimized)}</td><td><EvidenceBadge kind={item.baseline === null ? "unknown" : "estimated"} /></td></tr>)}</tbody></table></div></div>
  </section>;
}

function ReliabilityWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const patch = useScenarioStore(state => state.patch);
  const [slo, setSlo] = useState(99.9);
  const events = buildRouteEvents(scenario);
  const failure = events.find(event => event.type.includes("FAILED") || event.type.includes("REJECTED"));
  const retry = events.filter(event => event.type === "RETRY_STARTED").length;
  return <section className="workspace-section"><div className="section-intro"><div><span className="eyebrow">BOUNDED FAILURE ENGINEERING</span><h2>Reliability, security and trust boundaries</h2><p>Provider outcomes and latency are simulated. Application event processing is locally observable.</p></div><EvidenceBadge kind="simulated" /></div>
    <div className="metric-strip wide"><Metric label="Retry count" value={String(retry)} evidence="simulated" /><Metric label="Circuit" value={retry ? "Half-open" : "Closed"} evidence="simulated" /><Metric label="Error budget target" value={`${(100 - slo).toFixed(2)}%`} evidence="estimated" /><Metric label="External calls" value="0" evidence="verified" /></div>
    <div className="reliability-grid"><div className="panel"><h3>Failure injection</h3><label className="field"><span>Scenario</span><select aria-label="Failure scenario" value={scenario.failureMode} onChange={event => patch({ failureMode: event.target.value as Scenario["failureMode"] })}><option value="none">Normal request</option><option value="provider">Provider unavailable</option><option value="timeout">Inference timeout</option><option value="cache">Cache unavailable</option><option value="budget">Budget exhausted</option><option value="queue">Queue capacity exceeded</option></select></label><label className="range-row"><span>Availability SLO <strong>{slo}%</strong></span><input type="range" min="95" max="99.99" step="0.01" value={slo} onChange={event => setSlo(Number(event.target.value))} /></label>{failure ? <div className="failure-box"><strong>{failure.type.replaceAll("_", " ")}</strong><p>{failure.detail}</p><span>{retry ? "One bounded retry, then compatible fallback." : "Request fails closed without an unsafe fallback."}</span></div> : <div className="success-box"><strong>Normal route</strong><p>No injected failure. The trace completes through validation and telemetry.</p></div>}</div>
      <div className="panel"><h3>Security controls</h3>{["Public build contains no AWS invocation runtime","Typed and bounded scenario inputs","No arbitrary URL, shell or filesystem tools","Session-scoped scenario and cache design","Formula-safe report exports","CSP, HSTS, framing and MIME protections","Redacted bounded trace records","Simulation mode is server/build defined"].map(item => <div className="control-row" key={item}><span>✓</span><strong>{item}</strong><EvidenceBadge kind="verified" /></div>)}</div></div>
    <div className="panel"><h3>Trust boundary</h3><div className="trust-boundary"><div><strong>Browser simulation</strong><span>Scenario state · deterministic engines · bounded events</span></div><i>NO RUNTIME CONNECTION</i><div><strong>Private AWS account</strong><span>Credentials · Bedrock access · durable budgets</span></div></div><p className="caption">The public deployment cannot cross this boundary. Proposed AWS services are architecture references only.</p></div>
  </section>;
}

function EvaluationWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const result = recommend(advisorInput(scenario));
  const categories = ["Model eligibility correctness", "Task classification", "Routing policy compliance", "Pricing accuracy", "Budget compliance", "Optimization accounting", "Architecture generation", "Failure recovery", "Retrieval evaluation", "Application performance"];
  return <section className="workspace-section"><div className="section-intro"><div><span className="eyebrow">EVIDENCE BEFORE CLAIMS</span><h2>Reproducible evaluation center</h2><p>Actual Bedrock model quality has not been measured. Router correctness and local application overhead are evaluated separately.</p></div><EvidenceBadge kind="measured" label="LOCAL ENGINE ONLY" /></div>
    <div className="metric-strip wide"><Metric label="Synthetic cases" value="2,400" evidence="simulated" /><Metric label="Catalog records" value={String(models.length)} evidence="verified" /><Metric label="Eligible now" value={String(result.recommendations.length)} evidence="measured" /><Metric label="Model quality" value="Not measured" evidence="unknown" /></div>
    <div className="evaluation-grid"><div className="panel"><h3>Evidence classification</h3>{(["verified", "measured", "estimated", "heuristic", "simulated", "unknown"] as EvidenceKind[]).map(kind => <div className="evidence-row" key={kind}><EvidenceBadge kind={kind} /><p>{evidenceDescription(kind)}</p></div>)}</div><div className="panel"><h3>Evaluation categories</h3>{categories.map((category, index) => <div className="evaluation-row" key={category}><span>{String.fromCharCode(65 + index)}</span><strong>{category}</strong><small>{index < 8 ? "Known expected outcomes" : "Methodology fixture"}</small></div>)}</div></div>
    <div className="panel methodology"><h3>Measurement methodology</h3><div className="evidence-grid"><Info title="Dataset">Fixed seed 20261210; 2,400 deterministic workload cases across nine task families.</Info><Info title="Engine timing">Use <code>npm run benchmark</code>; reports recommendation overhead only, not provider latency.</Info><Info title="Correctness">Hard filters, pricing fixtures, budget rules and event paths use known expected outcomes.</Info><Info title="Limitations">No paid inference, no foundation-model accuracy, no production availability claim.</Info></div><div className="report-actions"><button className="primary-button" onClick={() => downloadEvaluation(result)}>Export evaluation JSON</button><Link className="text-button" href="/docs">Read algorithm documentation</Link></div></div>
  </section>;
}

function EvidenceBadge({ kind, label }: { kind: EvidenceKind | "user"; label?: string }) { return <span className={`evidence-chip ${kind}`}>{label ?? kind.toUpperCase()}</span>; }
function Metric({ label, value, evidence }: { label: string; value: string; evidence: EvidenceKind | "user" }) { return <div className="metric-item"><span>{label}</span><strong>{value}</strong><EvidenceBadge kind={evidence} /></div>; }
function Info({ title, children }: { title: string; children: React.ReactNode }) { return <div className="info-block"><strong>{title}</strong><p>{children}</p></div>; }
function known(value: boolean | null) { return value === null ? "Unknown" : value ? "Supported" : "No"; }
function clamp(value: string, min: number, max: number) { const number = Number(value); return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : min; }
function evidenceDescription(kind: EvidenceKind) { return ({ verified: "Official documentation or exact specification.", measured: "Observed in the local application under stated conditions.", estimated: "Computed from workload and pricing assumptions.", heuristic: "Transparent rule-based suitability judgment.", simulated: "Synthetic request, response or provider behavior.", unknown: "Cannot currently be established and is not assumed." })[kind]; }
function downloadEvaluation(result: ReturnType<typeof recommend>) { const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([JSON.stringify({ schemaVersion: 3, generatedAt: new Date().toISOString(), executionMode: "public-simulation", candidates: result.recommendations.map(item => ({ model: item.model.id, rank: item.rank, score: item.score, contributions: item.contributions })), rejected: result.rejected.map(item => ({ model: item.model.id, status: item.status, reasons: item.reasons })), limitation: "Actual Bedrock model quality has not been measured" }, null, 2)], { type: "application/json" })); link.download = "bedrockops-evaluation.json"; link.click(); URL.revokeObjectURL(link.href); }
