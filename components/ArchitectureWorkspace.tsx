"use client";
import { useEffect, useMemo, useState } from "react";
import { Background, Controls, MiniMap, ReactFlow, type Node } from "@xyflow/react";
import { architectureGraph } from "@/lib/architecture";
import { buildRouteEvents } from "@/lib/routing";
import { useScenarioStore } from "@/lib/scenario-store";

export function ArchitectureWorkspace() {
  const scenario = useScenarioStore(state => state.scenario);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selected, setSelected] = useState<Node | null>(null);
  const graph = useMemo(() => architectureGraph(scenario), [scenario]);
  const events = useMemo(() => buildRouteEvents(scenario), [scenario]);
  const current = events[Math.min(step, events.length - 1)];
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setStep(value => {
      if (value >= events.length - 1) { setRunning(false); return value; }
      return value + 1;
    }), Math.max(80, 700 / speed));
    return () => window.clearInterval(timer);
  }, [running, speed, events.length]);
  const nodes = graph.nodes.map(node => ({ ...node, className: `${node.className ?? ""} ${current?.destination === node.id || current?.source === node.id ? "active-flow-node" : ""}` }));
  const edges = graph.edges.map(edge => ({ ...edge, animated: !reducedMotion && current?.source === edge.source && current?.destination === edge.target, className: current?.source === edge.source && current?.destination === edge.target ? "active-flow-edge" : "" }));
  const currentIndex = Math.min(step, events.length - 1);

  return <section className="workspace-section">
    <div className="section-intro"><div><span className="eyebrow">WORKLOAD-DEPENDENT TOPOLOGY</span><h2>{scenario.name}</h2><p>Actual public behavior and proposed cloud components are labeled separately. No AWS resources are deployed.</p></div><div className="evidence-chip verified">VERIFIED UI STATE</div></div>
    <div className="architecture-grid">
      <div className="graph-shell" aria-label="Interactive architecture graph">
        <div className="graph-legend"><span><i className="actual-dot" /> implemented simulation</span><span><i className="proposed-dot" /> proposed adapter</span><span><i className="active-dot" /> active event</span></div>
        <ReactFlow nodes={nodes} edges={edges} fitView onNodeClick={(_, node) => setSelected(node)} nodesDraggable={false} proOptions={{ hideAttribution: true }}>
          <Background /><Controls /><MiniMap pannable zoomable />
        </ReactFlow>
      </div>
      <aside className="event-panel">
        <div className="panel-heading"><div><span className="eyebrow">SYNCHRONIZED TRACE</span><h3>{current?.type.replaceAll("_", " ")}</h3></div><span>{currentIndex + 1}/{events.length}</span></div>
        <p>{current?.detail}</p><dl className="key-values"><div><dt>Source</dt><dd>{current?.source}</dd></div><div><dt>Destination</dt><dd>{current?.destination}</dd></div><div><dt>At</dt><dd>{current?.atMs} ms simulated timeline</dd></div><div><dt>Evidence</dt><dd>{current?.evidence}</dd></div></dl>
        <div className="trace-controls"><button className="primary-button" onClick={() => setRunning(value => !value)}>{running ? "Pause" : step ? "Resume" : "Start"}</button><button className="text-button" onClick={() => { setRunning(false); setStep(value => Math.min(events.length - 1, value + 1)); }}>Step forward</button><button className="text-button" onClick={() => { setRunning(false); setStep(0); }}>Replay</button></div>
        <div className="field-row"><label htmlFor="trace-speed">Speed</label><select id="trace-speed" value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value="1">1x</option><option value="5">5x</option><option value="10">10x</option><option value="50">50x</option></select></div>
        <label className="check-row"><input type="checkbox" checked={reducedMotion} onChange={event => setReducedMotion(event.target.checked)} />Reduced motion</label>
      </aside>
    </div>
    <div className="timeline" aria-label="Request event timeline">{events.map((event, index) => <button key={event.id} className={index === currentIndex ? "active" : index < currentIndex ? "complete" : ""} onClick={() => { setRunning(false); setStep(index); }}><span>{event.atMs}ms</span><strong>{event.type.replaceAll("_", " ")}</strong></button>)}</div>
    {selected && <div className="drawer" role="dialog" aria-label="Architecture component details"><button className="icon-button drawer-close" aria-label="Close component details" onClick={() => setSelected(null)}>×</button><span className="eyebrow">COMPONENT INTELLIGENCE</span><h2>{String(selected.data.label)}</h2><p>{String(selected.data.description)}</p><dl className="drawer-grid"><div><dt>How</dt><dd>Consumes typed events and emits only validated state transitions.</dd></div><div><dt>Scaling</dt><dd>Stateless components scale horizontally; stateful controls need atomic durable storage in a real deployment.</dd></div><div><dt>Failure</dt><dd>The bounded router retries once, then selects a compatible fallback or returns a clear failure.</dd></div><div><dt>Security</dt><dd>Least-privilege trust boundaries and redacted event payloads are required.</dd></div><div><dt>Cost</dt><dd>Primary drivers depend on request volume, duration, storage and inference usage.</dd></div><div><dt>Status</dt><dd>{selected.id === "model" ? "Public simulation; proposed AWS integration" : "Implemented in the browser simulation"}</dd></div></dl></div>}
  </section>;
}
