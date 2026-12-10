"use client";

import Link from "next/link";
import { useState } from "react";
import { Activity, Boxes, ChevronLeft, CircleDollarSign, FlaskConical, Menu, Network, Route, Search, ShieldCheck, Sparkles, X } from "lucide-react";
import { useScenarioStore } from "@/lib/scenario-store";
import type { Scenario } from "@/lib/types";
import { WorkspaceView } from "./WorkspaceView";

const workspaces = [
  { id: "advisor", label: "Model Intelligence", short: "Advisor", icon: Sparkles },
  { id: "compare", label: "Comparison Lab", short: "Compare", icon: FlaskConical },
  { id: "applications", label: "Application Studio", short: "Applications", icon: Boxes },
  { id: "architecture", label: "Architecture Studio", short: "Architecture", icon: Network },
  { id: "router", label: "Intelligent Router", short: "Router", icon: Route },
  { id: "finops", label: "FinOps Studio", short: "FinOps", icon: CircleDollarSign },
  { id: "reliability", label: "Reliability & Security", short: "Reliability", icon: ShieldCheck },
  { id: "evaluation", label: "Evaluation Lab", short: "Evaluation", icon: Activity }
] as const;

type WorkspaceId = typeof workspaces[number]["id"];
const aliases: Record<string, WorkspaceId> = {
  "": "advisor", recommendations: "advisor", models: "compare", "model-comparison": "compare",
  "model-battle": "compare", "model-compatibility": "compare", playground: "applications",
  "knowledge-base": "applications", agents: "applications", batch: "applications",
  "deployment-advisor": "architecture", "cost-explorer": "finops", "cost-calculator": "finops",
  budgets: "finops", optimization: "finops", cache: "finops", workloads: "reliability",
  observability: "reliability", traces: "reliability", security: "reliability", guardrails: "reliability",
  activity: "reliability", benchmarks: "evaluation", reports: "evaluation", settings: "evaluation"
};

function resolveWorkspace(slug: string[]) {
  const key = slug.join("/");
  const first = slug[0] ?? "";
  if (workspaces.some(item => item.id === first)) return first as WorkspaceId;
  if (first === "models" && slug.length > 1) return "compare";
  if (first === "applications" && slug.length > 1) return "applications";
  return aliases[key] ?? aliases[first] ?? "advisor";
}

export function ConsoleShell({ slug }: { slug: string[] }) {
  const active = resolveWorkspace(slug);
  const scenario = useScenarioStore(state => state.scenario);
  const selectTemplate = useScenarioStore(state => state.selectTemplate);
  const patchScenario = useScenarioStore(state => state.patch);
  const saveScenario = useScenarioStore(state => state.save);
  const restoreScenario = useScenarioStore(state => state.restore);
  const resetScenario = useScenarioStore(state => state.reset);
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = workspaces.find(item => item.id === active)!;
  const filtered = workspaces.filter(item => `${item.label} ${item.short}`.toLowerCase().includes(query.toLowerCase()));
  const category = scenario.category === "custom" ? "ecommerce" : scenario.category;

  return <div className={`console-root ${dark ? "dark" : ""}`}>
    <header className="console-header">
      <button className="icon-button mobile-only" aria-label="Open workspace navigation" onClick={() => setMobileOpen(true)}><Menu /></button>
      <Link className="brand" href="/"><span className="brandmark">BO</span><span>BedrockOps</span></Link>
      <span className="mode-label"><i />PUBLIC SIMULATION</span>
      <div className="global-search">
        <Search aria-hidden="true" />
        <label className="sr-only" htmlFor="workspace-search">Search workspaces</label>
        <input id="workspace-search" maxLength={80} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search workspaces" />
        {query && <div className="search-results">{filtered.map(item => <Link key={item.id} href={`/console/${item.id}`} onClick={() => setQuery("")}>{item.label}</Link>)}</div>}
      </div>
      <select aria-label="Shared application scenario" value={category} onChange={event => selectTemplate(event.target.value as Scenario["category"])}>
        <option value="ecommerce">E-commerce</option><option value="software">Software assistant</option>
        <option value="rag">Enterprise RAG</option><option value="support">Customer support</option><option value="batch">Batch processing</option>
      </select>
      <select aria-label="AWS Region assumption" value={scenario.region} onChange={event => patchScenario({ region: event.target.value })}>
        <option value="us-east-1">us-east-1</option><option value="us-east-2">us-east-2</option>
        <option value="us-west-2">us-west-2</option><option value="eu-west-1">eu-west-1</option><option value="ap-south-1">ap-south-1</option>
      </select>
      <button className="text-button" onClick={() => setDark(value => !value)} aria-label="Toggle theme">{dark ? "Light" : "Dark"}</button>
    </header>

    <div className={`workspace-layout ${collapsed ? "is-collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close workspace navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`workspace-sidebar ${mobileOpen ? "is-open" : ""}`} aria-label="Engineering workspaces">
        <div className="sidebar-heading"><span>Engineering workspaces</span><button className="icon-button desktop-only" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(value => !value)}><ChevronLeft className={collapsed ? "rotate-180" : ""} /></button><button className="icon-button mobile-only" aria-label="Close workspace navigation" onClick={() => setMobileOpen(false)}><X /></button></div>
        <nav>{workspaces.map(({ id, label, icon: Icon }) => <Link key={id} href={`/console/${id}`} onClick={() => setMobileOpen(false)} className={active === id ? "active" : ""} aria-current={active === id ? "page" : undefined}><Icon aria-hidden="true" /><span>{label}</span></Link>)}</nav>
        <div className="sidebar-note"><strong>Independent project</strong><span>Inspired by cloud management workflows. Not affiliated with AWS.</span></div>
      </aside>

      <main id="main" className="workspace-main">
        <div className="workspace-toolbar">
          <div><span className="breadcrumb">BedrockOps / {current.label}</span><h1>{current.label}</h1></div>
          <div className="toolbar-actions"><button className="text-button" onClick={saveScenario}>Save</button><button className="text-button" onClick={restoreScenario}>Restore</button><button className="text-button" onClick={resetScenario}>Reset</button><button className="primary-button" onClick={() => exportScenario(scenario)}>Export JSON</button></div>
        </div>
        <div className="shared-context" aria-label="Shared scenario context">
          <span><strong>{scenario.name}</strong></span><span>{scenario.monthlyRequests.toLocaleString()} requests/month</span><span>${scenario.budget.toLocaleString()} budget</span><span>{scenario.region}</span><span>{scenario.objective.replace("-", " ")}</span>
        </div>
        <WorkspaceView workspace={active} legacySlug={slug} />
      </main>
    </div>
  </div>;
}

function exportScenario(scenario: Scenario) {
  const payload = JSON.stringify({ schemaVersion: 3, executionMode: "public-simulation", scenario, limitations: ["No external inference", "Quality and provider latency are not measured"] }, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
  link.download = `bedrockops-${scenario.category}-scenario.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}
