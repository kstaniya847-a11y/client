"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, CircleHelp, Clipboard, Download, Edit3, FileText, Lightbulb, LoaderCircle, Menu, Plus, SearchCheck, Sparkles, Trash2, X } from "lucide-react";
import { jsPDF } from "jspdf";

const EXAMPLE = `We need a modern e-commerce website for handmade furniture. It should let customers browse products, filter by category and room, and complete checkout with a credit card. The site should include a simple about page and a contact form. We need it quickly and want it to feel professional.`;

type Confirmed = { requirement: string; evidence: string; category: string }; type Unclear = { phrase: string; reason: string; clarification_needed: string }; type Missing = { field: string; reason: string; priority: "high" | "medium" | "low" }; type Vague = { term: string; evidence: string; explanation: string }; type Brief = { project_title: string; project_overview: string; confirmed_objectives: string[]; confirmed_scope: string[]; functional_requirements: string[]; deliverables: string[]; constraints: string[]; timeline: string; responsibilities: string; acceptance_criteria: string };
type Risk = { title:string; explanation:string; severity:"high"|"medium"|"low"; evidence:string; evidence_type:"evidence"|"inferred" };
type ScopeGap = { decision:string; related_confirmed:string[]; status:"pending decision"|"potential misunderstanding" };
type Readiness = { status:"Not ready"|"Needs clarification"|"Partially ready"; unresolved_count:number; unresolved_decisions:string[]; summary:string };
type Analysis = { project_title: string; confirmed: Confirmed[]; unclear: Unclear[]; missing: Missing[]; vague_terms: Vague[]; deliverables: string[]; client_questions: string[]; generated_brief: Brief; analysis_mode: string; risks?: Risk[]; scope_gaps?: ScopeGap[]; readiness?: Readiness };
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function StatusPill({ type, children }: { type: "confirmed" | "unclear" | "missing"; children: React.ReactNode }) { return <span className={`status status-${type}`}><span className="status-dot" />{children}</span>; }

export default function BriefReady() {
  const [request,setRequest]=useState(""); const [analysis,setAnalysis]=useState<Analysis|null>(null); const [loading,setLoading]=useState(false); const [error,setError]=useState(""); const [brief,setBrief]=useState<Brief|null>(null); const [checklist,setChecklist]=useState<{text:string;done:boolean}[]>([]); const [copied,setCopied]=useState(""); const [activeTab,setActiveTab]=useState("Analysis"); const [mobileMenu,setMobileMenu]=useState(false); const workspaceRef=useRef<HTMLDivElement>(null);
  const [highlightedEvidence,setHighlightedEvidence]=useState("");
  const [template,setTemplate]=useState("Website development");
  const [versionOriginal,setVersionOriginal]=useState("");
  const [versionRevised,setVersionRevised]=useState("");
  const [versionChanges,setVersionChanges]=useState<{added:string[];removed:string[];modified:{change_type:string;requirement:string;previous?:string}[]}|null>(null);
  const [replyEmail,setReplyEmail]=useState("");
  const characterCount=request.length;
  async function analyzeRequest(){ if(characterCount<10){setError("Add at least 10 characters to describe the project request.");return;} setLoading(true);setError(""); try{ const response=await fetch(`${API_URL}/api/analyze`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:request})}); if(!response.ok){const body=await response.json().catch(()=>null);throw new Error(body?.detail||"The analysis service could not process this request.");} const data=await response.json(); const normalized:Analysis={
      project_title:String(data.project_title||"Project Brief"),
      confirmed:Array.isArray(data.confirmed)?data.confirmed:[],
      unclear:Array.isArray(data.unclear)?data.unclear:[],
      missing:Array.isArray(data.missing)?data.missing:[],
      vague_terms:Array.isArray(data.vague_terms)?data.vague_terms:[],
      deliverables:Array.isArray(data.deliverables)?data.deliverables:[],
      client_questions:Array.isArray(data.client_questions)?data.client_questions:[],
      analysis_mode:String(data.analysis_mode||"rule-based fallback"),
      risks:Array.isArray(data.risks)?data.risks:[],
      scope_gaps:Array.isArray(data.scope_gaps)?data.scope_gaps:[],
      readiness:data.readiness||{status:"Needs clarification",unresolved_count:(data.missing?.length||0)+(data.unclear?.length||0),unresolved_decisions:[],summary:"Further decisions remain unresolved."},
      generated_brief:{
        project_title:String(data.generated_brief?.project_title||data.project_title||"Project Brief"),
        project_overview:String(data.generated_brief?.project_overview||request),
        confirmed_objectives:Array.isArray(data.generated_brief?.confirmed_objectives)?data.generated_brief.confirmed_objectives:["To be confirmed"],
        confirmed_scope:Array.isArray(data.generated_brief?.confirmed_scope)?data.generated_brief.confirmed_scope:["To be confirmed"],
        functional_requirements:Array.isArray(data.generated_brief?.functional_requirements)?data.generated_brief.functional_requirements:["To be confirmed"],
        deliverables:Array.isArray(data.generated_brief?.deliverables)?data.generated_brief.deliverables:["To be confirmed"],
        constraints:Array.isArray(data.generated_brief?.constraints)?data.generated_brief.constraints:["To be confirmed"],
        timeline:String(data.generated_brief?.timeline||"To be confirmed"),
        responsibilities:String(data.generated_brief?.responsibilities||"To be confirmed"),
        acceptance_criteria:String(data.generated_brief?.acceptance_criteria||"To be confirmed")
      }
    };
    setAnalysis(normalized);setBrief(normalized.generated_brief);setChecklist(normalized.deliverables.map(text=>({text,done:false})));
    const questions=normalized.client_questions.length?normalized.client_questions.map((q,i)=>`${i+1}. ${q}`).join("\n"):
      "There are no outstanding clarification questions detected.";
    setReplyEmail(`Hello,\n\nThank you for sharing the project request. Before we proceed, could you please clarify the following points:\n\n${questions}\n\nOnce these details are confirmed, we will be able to prepare the scope and next steps accurately.\n\nKind regards,\n[Your Name]`);
    setActiveTab("Analysis");setTimeout(()=>workspaceRef.current?.scrollIntoView({behavior:"smooth",block:"start"}),100);}catch(err){setError(err instanceof Error?err.message:"Unable to connect to the analysis service.");}finally{setLoading(false);} }
  function copyText(text:string,label:string){navigator.clipboard.writeText(text);setCopied(label);setTimeout(()=>setCopied(""),1600)}
  function briefAsText(){if(!brief)return "";return [brief.project_title,"","Project overview",brief.project_overview,"","Confirmed objectives",...brief.confirmed_objectives.map(x=>`• ${x}`),"","Confirmed scope",...brief.confirmed_scope.map(x=>`• ${x}`),"","Functional requirements",...brief.functional_requirements.map(x=>`• ${x}`),"","Deliverables",...brief.deliverables.map(x=>`• ${x}`),"","Constraints",...brief.constraints.map(x=>`• ${x}`),"",`Timeline: ${brief.timeline}`,`Responsibilities: ${brief.responsibilities}`,`Acceptance criteria: ${brief.acceptance_criteria}`].join("\n")}
  function downloadBrief(){const blob=new Blob([briefAsText()],{type:"text/plain"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${brief?.project_title||"BriefReady-project-brief"}.txt`;a.click();URL.revokeObjectURL(url)}
  function reset(){setRequest("");setAnalysis(null);setBrief(null);setChecklist([]);setError("")}
  function generateReply(){
    if(!analysis)return;
    const questions=analysis.client_questions.length?analysis.client_questions.map((q,i)=>`${i+1}. ${q}`).join("\n"):
      "There are no outstanding clarification questions detected.";
    setReplyEmail(`Hello,\n\nThank you for sharing the project request. Before we proceed, could you please clarify the following points:\n\n${questions}\n\nOnce these details are confirmed, we will be able to prepare the scope and next steps accurately.\n\nKind regards,\n[Your Name]`);
  }
  const templates:Record<string,string[]>={
    "Website development":["Page and route count","Responsive behavior","Content ownership","CMS requirement","Analytics and acceptance criteria"],
    "Mobile applications":["Target platforms","Offline behavior","Authentication","App store ownership","Supported devices"],
    "E-commerce":["Product catalogue scale","Payment providers","Shipping regions","Tax and inventory rules","Checkout acceptance criteria"],
    "Software development":["User roles","Integrations","Data migration","Security requirements","Deployment responsibility"],
    "Graphic design":["Required formats","Brand assets","Review rounds","Print or digital usage","Delivery specifications"]
  };
  async function compareVersions(){
    if(versionOriginal.length<10||versionRevised.length<10){setError("Both request versions must contain at least 10 characters.");return;}
    setError("");
    try{const response=await fetch(`${API_URL}/api/compare`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({original:versionOriginal,revised:versionRevised})});if(!response.ok)throw new Error("Could not compare the two request versions.");setVersionChanges(await response.json());}catch(err){setError(err instanceof Error?err.message:"Version comparison failed.");}
  }
  function exportPDF(){
    if(!analysis)return;
    const pdf=new jsPDF({unit:"pt",format:"a4"});let y=48;
    const line=(text:string,bold=false,size=10)=>{pdf.setFont("helvetica",bold?"bold":"normal");pdf.setFontSize(size);const parts=pdf.splitTextToSize(text,500);pdf.text(parts,48,y);y+=parts.length*size*1.35+8;if(y>760){pdf.addPage();y=48;}};
    line("BriefReady — Project Review",true,18);line(`Project: ${analysis.project_title}`,true,12);line(`Human review: ${analysis.analysis_mode}`);
    line("Original request",true,13);line(request);
    line("Confirmed requirements",true,13);analysis.confirmed.forEach(x=>line(`Evidence: ${x.requirement}`));
    line("Unclear requirements",true,13);analysis.unclear.forEach(x=>line(`${x.phrase} — ${x.reason}`));
    line("Missing information",true,13);analysis.missing.forEach(x=>line(`${x.field} (${x.priority}) — ${x.reason}`));
    line("Project risks",true,13);(analysis.risks||[]).forEach(x=>line(`${x.title}: ${x.explanation} [${x.evidence_type}] — ${x.evidence}`));
    line("Scope gaps",true,13);(analysis.scope_gaps||[]).forEach(x=>line(`${x.decision} — ${x.status}`));
    line("Deliverables",true,13);analysis.deliverables.forEach(x=>line(`• ${x}`));
    line("Client questions",true,13);analysis.client_questions.forEach((x,i)=>line(`${i+1}. ${x}`));
    line("Readiness",true,13);line(analysis.readiness?.summary||"Further decisions remain unresolved.");
    pdf.save(`${analysis.project_title||"BriefReady"}-project-review.pdf`);
  }
  function highlightedRequest(){
    if(!highlightedEvidence||!request.includes(highlightedEvidence))return request;
    const index=request.indexOf(highlightedEvidence);
    return <>{request.slice(0,index)}<mark className="evidence-highlight">{highlightedEvidence}</mark>{request.slice(index+highlightedEvidence.length)}</>;
  }

  return <main>
    <header className="topbar"><div className="nav-shell"><button className="brand" onClick={()=>window.scrollTo({top:0,behavior:"smooth"})}><span className="brand-mark"><Check size={18} strokeWidth={3}/></span><span>Brief<span>Ready</span></span></button><nav className={mobileMenu?"nav-links nav-open":"nav-links"}><a href="#workspace" onClick={()=>setMobileMenu(false)}>Workspace</a><a href="#how-it-works" onClick={()=>setMobileMenu(false)}>How it works</a><button className="nav-button" onClick={()=>workspaceRef.current?.scrollIntoView({behavior:"smooth"})}><Plus size={16}/>Create new brief</button></nav><button className="menu-button" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Toggle menu">{mobileMenu?<X/>:<Menu/>}</button></div></header>
    <section className="hero"><div className="hero-glow"/><div className="hero-content"><div className="eyebrow"><Sparkles size={14}/> AI-assisted requirement review</div><h1>Turn vague requests into<br/><span>clear project briefs.</span></h1><p>Capture confirmed requirements, surface uncertainty, and ask better questions—without inventing details.</p></div></section>
    <section id="workspace" className="workspace" ref={workspaceRef}><div className="workspace-grid">
      <aside className="input-column"><div className="section-heading"><div><span className="step-number">1</span><h2>Project request</h2></div>{request&&<button className="clear-button" onClick={reset}><Trash2 size={14}/>Clear</button>}</div>
        <div className="request-card"><textarea value={request} onChange={e=>{setRequest(e.target.value.slice(0,30000));setError("")}} placeholder="Paste the client message or project request here..." aria-label="Project request"/><div className="textarea-footer"><button onClick={()=>setRequest(EXAMPLE)}><Lightbulb size={14}/>Use example</button><span>{characterCount.toLocaleString()} / 30,000</span></div></div>
        {error&&<div className="error-message"><CircleHelp size={16}/>{error}</div>}<button className="analyze-button" onClick={analyzeRequest} disabled={loading||characterCount<10}>{loading?<><LoaderCircle className="spin" size={18}/>Analyzing request...</>:<><SearchCheck size={18}/>Analyze request<ArrowRight size={16}/></>}</button><p className="privacy-note">Private by design. Requests are not stored or logged.</p>
      </aside>
      <section className="results-column">
        {!analysis?<div className="empty-state"><div className="empty-icon"><FileText size={28}/></div><h2>Your brief will appear here</h2><p>Paste a project request, then run an analysis to review requirements and create an editable brief.</p><div className="empty-steps"><div><span>1</span><b>Paste</b><small>Add the client message</small></div><div><span>2</span><b>Analyze</b><small>Review every detail</small></div><div><span>3</span><b>Clarify</b><small>Prepare better questions</small></div></div></div>:
        <div className="results-panel"><div className="results-header"><div><span className="review-label">Analysis complete</span><h2>Review your brief</h2></div><div className="mode-badge"><span/> {analysis.analysis_mode}</div></div>
          <div className="tabs">{"Analysis Brief Checklist Questions Readiness Risks Scope Templates Reply Versions".split(" ").map((tab)=>{const names:Record<string,string>={Analysis:"Analysis",Brief:"Project brief",Checklist:"Checklist",Questions:"Questions",Readiness:"Readiness",Risks:"Risks",Scope:"Scope gaps",Templates:"Templates",Reply:"Client reply",Versions:"Versions"};const label=names[tab];return <button key={label} className={activeTab===label?"active":""} onClick={()=>setActiveTab(label)}>{label}</button>})}</div>
          {activeTab=== "Analysis"&&<div className="tab-content"><div className="comparison"><div className="comparison-title"><FileText size={15}/>Original request</div><p>{highlightedRequest()}</p></div>
            <div className="analysis-section"><div className="analysis-heading"><h3>Confirmed requirements</h3><StatusPill type="confirmed">{analysis.confirmed.length}</StatusPill></div>{analysis.confirmed.length?analysis.confirmed.map((item,i)=><div className="finding confirmed-finding evidence-button" key={i} role="button" tabIndex={0} onClick={()=>setHighlightedEvidence(item.evidence)} onKeyDown={e=>{if(e.key==="Enter")setHighlightedEvidence(item.evidence)}}><div className="finding-icon"><Check size={14}/></div><div><b>{item.requirement}</b><blockquote>“{item.evidence}”</blockquote><small>Click to trace evidence in the original request</small></div></div>):<p className="no-findings">No explicitly confirmed requirements were found.</p>}</div>
            <div className="analysis-section"><div className="analysis-heading"><h3>Needs clarification</h3><StatusPill type="unclear">{analysis.unclear.length}</StatusPill></div>{analysis.unclear.length?analysis.unclear.map((item,i)=><div className="finding unclear-finding" key={i}><div className="finding-icon"><CircleHelp size={14}/></div><div><b>{item.phrase}</b><p>{item.reason}</p><small>Ask: {item.clarification_needed}</small></div></div>):<p className="no-findings">No vague language was detected.</p>}</div>
            <div className="analysis-section"><div className="analysis-heading"><h3>Missing information</h3><StatusPill type="missing">{analysis.missing.length}</StatusPill></div><div className="missing-grid">{analysis.missing.map((item,i)=><div className="missing-card" key={i}><div><b>{item.field}</b><span className={`priority priority-${item.priority}`}>{item.priority} priority</span></div><p>{item.reason}</p></div>)}</div></div>
            {analysis.vague_terms.length>0&&<div className="analysis-section"><div className="analysis-heading"><h3>Vague language</h3><span className="count">{analysis.vague_terms.length}</span></div><div className="vague-list">{analysis.vague_terms.map((v,i)=><div key={i}><mark>{v.term}</mark><span>{v.explanation}</span></div>)}</div></div>}
          </div>}
          {activeTab=== "Project brief"&&brief&&<div className="tab-content brief-editor"><div className="editor-toolbar"><div><Edit3 size={15}/>Editable brief</div><div><button onClick={()=>copyText(briefAsText(),"brief")}>{copied=== "brief"?<Check size={15}/>:<Clipboard size={15}/>} {copied=== "brief"?"Copied":"Copy"}</button><button onClick={downloadBrief}><Download size={15}/>TXT</button></div></div>
            <label>Project title<input value={brief.project_title} onChange={e=>setBrief({...brief,project_title:e.target.value})}/></label><label>Project overview<textarea value={brief.project_overview} onChange={e=>setBrief({...brief,project_overview:e.target.value})}/></label><div className="brief-grid"><label>Timeline<input value={brief.timeline} onChange={e=>setBrief({...brief,timeline:e.target.value})}/></label><label>Responsibilities<input value={brief.responsibilities} onChange={e=>setBrief({...brief,responsibilities:e.target.value})}/></label></div>
            {([["confirmed_objectives","Confirmed objectives"],["confirmed_scope","Confirmed scope"],["functional_requirements","Functional requirements"],["deliverables","Deliverables"],["constraints","Constraints"]] as const).map(([key,label])=><label key={key}>{label}<textarea value={brief[key].join("\n")} onChange={e=>setBrief({...brief,[key]:e.target.value.split("\n")})}/></label>)}<label>Acceptance criteria<textarea value={brief.acceptance_criteria} onChange={e=>setBrief({...brief,acceptance_criteria:e.target.value})}/></label>
          </div>}
          {activeTab=== "Checklist"&&<div className="tab-content checklist"><div className="editor-toolbar"><div><Check size={15}/>Deliverables checklist</div><button onClick={()=>copyText(checklist.map(x=>`${x.done?"☑":"☐"} ${x.text}`).join("\n"),"checklist")}>{copied=== "checklist"?<Check size={15}/>:<Clipboard size={15}/>}Copy checklist</button></div>{checklist.map((item,i)=><div className="checklist-row" key={i}><button className={item.done?"checkbox checked":"checkbox"} onClick={()=>setChecklist(checklist.map((v,j)=>j===i?{...v,done:!v.done}:v))}>{item.done&&<Check size={13}/>}</button><input value={item.text} onChange={e=>setChecklist(checklist.map((v,j)=>j===i?{...v,text:e.target.value}:v))}/><button className="row-delete" onClick={()=>setChecklist(checklist.filter((_,j)=>j!==i))}><Trash2 size={14}/></button></div>)}<button className="add-item" onClick={()=>setChecklist([...checklist,{text:"To be confirmed",done:false}])}><Plus size={14}/>Add checklist item</button></div>}
          {activeTab=== "Questions"&&<div className="tab-content questions"><div className="editor-toolbar"><div><CircleHelp size={15}/>Prioritized client questions</div><button onClick={()=>copyText(analysis.client_questions.map((q,i)=>`${i+1}. ${q}`).join("\n"),"questions")}>{copied=== "questions"?<Check size={15}/>:<Clipboard size={15}/>}Copy all</button></div>{analysis.client_questions.length?analysis.client_questions.map((question,i)=><div className="question-row" key={i}><span>{i+1}</span><p>{question}</p></div>):<p className="no-findings">No clarification questions were generated.</p>}<div className="human-review"><Lightbulb size={16}/><p><b>Human review recommended.</b> AI-assisted findings should be checked against the original request before sharing.</p></div></div>}
          {activeTab=== "Readiness"&&<div className="tab-content"><div className="analysis-section"><div className="analysis-heading"><h3>Readiness status</h3></div><p>{analysis.readiness?.summary||"No readiness information available."}</p></div></div>}
          {activeTab=== "Risks"&&<div className="tab-content"><div className="analysis-section"><div className="analysis-heading"><h3>Project risks</h3><StatusPill type="confirmed">{(analysis.risks||[]).length}</StatusPill></div>{(analysis.risks||[]).length?(analysis.risks||[]).map((risk,i)=><div className="risk-card" key={i}><b>{risk.title}</b><p>{risk.explanation}</p><small>{risk.evidence_type === "evidence" ? `Evidence: ${risk.evidence}` : `Inferred risk: ${risk.evidence}`}</small></div>):<p className="no-findings">No project risks were identified.</p>}</div></div>}
          {activeTab=== "Scope"&&<div className="tab-content"><div className="analysis-section"><div className="analysis-heading"><h3>Scope gaps</h3><StatusPill type="confirmed">{(analysis.scope_gaps||[]).length}</StatusPill></div>{(analysis.scope_gaps||[]).length?(analysis.scope_gaps||[]).map((gap,i)=><div className="gap-card" key={i}><b>{gap.decision}</b><p>{gap.status}</p></div>):<p className="no-findings">No scope gaps were found.</p>}</div></div>}
          {activeTab=== "Templates"&&<div className="tab-content"><div className="template-list">{Object.entries(templates).map(([key,fields])=><div className="template-card" key={key}><div className="template-header"><h3>{key}</h3></div><div className="template-fields">{fields.map((field,i)=><div className="field-item" key={i}><Check size={14}/> {field}</div>)}</div></div>)}</div></div>}
          {activeTab=== "Reply"&&<div className="tab-content"><div className="editor-toolbar"><div><CircleHelp size={15}/>Client reply</div><div><button onClick={()=>copyText(replyEmail,"reply")}>{copied=== "reply"?<Check size={15}/>:<Clipboard size={15}/>} {copied=== "reply"?"Copied":"Copy"}</button><button onClick={exportPDF}><Download size={15}/>Export PDF</button></div></div><textarea className="reply-editor" value={replyEmail} onChange={e=>setReplyEmail(e.target.value)} aria-label="Editable client clarification email"/><div className="reply-preview">{replyEmail}</div></div>}
          {activeTab=== "Versions"&&<div className="tab-content"><div className="editor-toolbar"><div><Edit3 size={15}/>Request versions</div><button onClick={compareVersions} disabled={versionOriginal.length<10||versionRevised.length<10}>Compare versions</button></div><div className="version-inputs"><label>Original request<textarea value={versionOriginal} onChange={e=>setVersionOriginal(e.target.value)} placeholder="Paste original request..."/></label><label>Revised request<textarea value={versionRevised} onChange={e=>setVersionRevised(e.target.value)} placeholder="Paste revised request..."/></label></div>{versionChanges&&<div className="version-changes"><h3>Changes summary</h3><p>Added: {versionChanges.added.length} · Removed: {versionChanges.removed.length} · Modified: {versionChanges.modified.length}</p>{versionChanges.added.map((x,i)=><div className="change-added" key={`a${i}`}><b>Added</b> {x}</div>)}{versionChanges.removed.map((x,i)=><div className="change-removed" key={`r${i}`}><b>Removed</b> {x}</div>)}{versionChanges.modified.map((x,i)=><div className="change-modified" key={`m${i}`}><b>Modified</b> {x.requirement}{x.previous&&<> · Previous: “{x.previous}”</>}</div>)}</div>}</div>}
        </div>}
      </section>
    </div></section>
    <section id="how-it-works" className="categories"><div><StatusPill type="confirmed">Confirmed</StatusPill><h3>Explicit requirements</h3><p>Statements directly supported by the client’s request.</p></div><div><StatusPill type="unclear">Unclear</StatusPill><h3>Ambiguous language</h3><p>Vague terms or statements that need measurable clarity.</p></div><div><StatusPill type="missing">Missing</StatusPill><h3>Information gaps</h3><p>Relevant details that were not provided in the request.</p></div></section>
  </main>
}
