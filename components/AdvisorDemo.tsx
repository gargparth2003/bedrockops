"use client";
import { useMemo, useState } from "react";
import { recommend } from "@/lib/advisor";
import { formatMoney } from "@/lib/pricing";
import type { AdvisorInput } from "@/lib/types";

const defaults:AdvisorInput={task:"chat",description:"Customer support assistant for an online store",monthlyRequests:100000,inputTokens:900,outputTokens:220,budget:100,minContext:0,region:"us-east-1",imageRequired:false,streamingRequired:true,toolsRequired:false,objective:"balanced"};

export function AdvisorDemo({compact=false}:{compact?:boolean}){
 const [input,setInput]=useState(defaults); const result=useMemo(()=>recommend(input),[input]); const best=result.recommendations[0];
 const set=<K extends keyof AdvisorInput>(key:K,value:AdvisorInput[K])=>setInput(x=>({...x,[key]:value}));
 return <div className="advisor-preview">
  <div className="card"><span className="badge blue">Deterministic advisor</span><h3>{compact?"Try the routing engine":"Application requirements"}</h3><div className="form-grid">
   <div className="field"><label htmlFor="task">Workload</label><select id="task" value={input.task} onChange={e=>set("task",e.target.value as AdvisorInput["task"])}><option value="chat">Customer chat</option><option value="coding">Coding</option><option value="summarization">Summarization</option><option value="classification">Classification</option><option value="rag">RAG</option><option value="reasoning">Reasoning</option></select></div>
   <div className="field"><label htmlFor="objective">Objective</label><select id="objective" value={input.objective} onChange={e=>set("objective",e.target.value as AdvisorInput["objective"])}><option value="balanced">Balanced</option><option value="cost">Minimum cost</option><option value="quality">Quality</option><option value="latency">Latency</option><option value="strict-budget">Strict budget</option></select></div>
   <div className="field"><label htmlFor="requests">Monthly requests</label><input id="requests" type="number" min="1" max="10000000" value={input.monthlyRequests} onChange={e=>set("monthlyRequests",bounded(e.target.value,1,10_000_000))}/></div>
   <div className="field"><label htmlFor="budget">Budget (USD)</label><input id="budget" type="number" min="0" max="1000000" value={input.budget} onChange={e=>set("budget",bounded(e.target.value,0,1_000_000))}/></div>
   <div className="field"><label htmlFor="tokens">Input tokens / request</label><input id="tokens" type="number" min="1" max="2000000" value={input.inputTokens} onChange={e=>set("inputTokens",bounded(e.target.value,1,2_000_000))}/></div>
   <div className="field"><label htmlFor="output">Output tokens / request</label><input id="output" type="number" min="1" max="200000" value={input.outputTokens} onChange={e=>set("outputTokens",bounded(e.target.value,1,200_000))}/></div>
   <label className="toggle"><input type="checkbox" checked={input.imageRequired} onChange={e=>set("imageRequired",e.target.checked)}/>Image input required</label><label className="toggle"><input type="checkbox" checked={input.toolsRequired} onChange={e=>set("toolsRequired",e.target.checked)}/>Tool calling required</label>
  </div></div>
  <div className="result-card">{best?<><div className="tiny">BEST ELIGIBLE MODEL</div><h2>{best.model.name}</h2><p className="muted" style={{color:"#c7d0db"}}>{best.model.provider} · {best.model.id}</p><div className="score">{best.score.toFixed(1)}</div><div className="tiny">MULTI-OBJECTIVE SCORE / 100</div><hr style={{borderColor:"#53606f",margin:"22px 0"}}/><div className="stats" style={{gridTemplateColumns:"1fr 1fr"}}><div><div className="tiny">EST. MONTHLY</div><strong>{formatMoney(best.monthlyCost)}</strong></div><div><div className="tiny">ELIGIBLE MODELS</div><strong>{result.recommendations.length}</strong></div></div><ul>{best.reasons.map(x=><li key={x}>{x}</li>)}</ul><p className="tiny">Quality and latency scores are labeled synthetic assumptions; capability and pricing filters use the curated official catalog.</p></>:<><span className="badge orange">No feasible recommendation</span><h2>Requirements conflict</h2><p>No priced model in this verified snapshot satisfies every hard constraint. Adjust the modality, budget, region, or evidence requirements.</p><strong>{result.rejected.length} models rejected with explicit reasons.</strong></>}</div>
 </div>
}
function bounded(value:string,min:number,max:number){const parsed=Number(value);return Number.isFinite(parsed)?Math.max(min,Math.min(max,parsed)):min}
