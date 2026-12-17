import { useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const sections = [
  ["market_research", "Market research", "Understand customers, competitors and market assumptions."],
  ["pricing_strategy", "Pricing strategy", "Explore a value-based pricing model and experiments."],
  ["lean_canvas", "Lean canvas", "Structure the nine building blocks of the business."],
  ["go_to_market", "Go-to-market", "Plan launch activities, milestones and KPIs."]
];

export default function App() {
  const [form, setForm] = useState({ idea: "", industry: "", market: "", budget: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState("market_research");
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function analyze(e) {
    e.preventDefault(); setLoading(true); setError(""); setResult(null);
    try {
      const response = await fetch(`${API}/api/analyze`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || data.detail || "Analysis failed");
      setResult(data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  function downloadReport() {
    if (!result) return;
    const body = sections.map(([key, title]) => `## ${title}\n\n${result[key]}\n`).join("\n");
    const blob = new Blob([`# VentureMind AI Strategy Report\n\nStartup idea: ${form.idea}\n\n${body}\n> ${result.disclaimer}\n`], { type: "text/markdown" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "venturemind-strategy.md"; a.click(); URL.revokeObjectURL(url);
  }

  const selected = sections.find(([key]) => key === active);
  return <main className="shell">
    <nav className="nav"><a className="brand" href="#"><span className="brand-mark">V</span> VentureMind <b>AI</b></a><span className="nav-note">AUTONOMOUS STARTUP CONSULTANT</span></nav>
    <section className="hero"><div className="eyebrow">YOUR IDEA, WITH A STRATEGY</div><h1>Turn your startup idea into<br/><span>a plan worth building.</span></h1><p>Four specialized AI consultants work together to shape your market strategy, pricing, business model and launch plan.</p></section>
    <section className="workspace">
      <form className="panel form-panel" onSubmit={analyze}>
        <div className="panel-heading"><div><span className="step">01 / INPUT</span><h2>Tell us about your idea</h2></div><span className="spark">✳</span></div>
        <label>Startup idea <span>REQUIRED</span></label><textarea name="idea" value={form.idea} onChange={update} minLength={20} maxLength={5000} required placeholder="Describe the problem, your proposed solution and who you want to help..." />
        <div className="field-grid"><div><label>Industry</label><input name="industry" value={form.industry} onChange={update} placeholder="e.g. HealthTech"/></div><div><label>Target market</label><input name="market" value={form.market} onChange={update} placeholder="e.g. India, SMBs"/></div></div>
        <label>Available budget</label><input name="budget" value={form.budget} onChange={update} placeholder="e.g. ₹5 lakh / bootstrapped"/>
        <button className="primary" disabled={loading}>{loading ? "Consultants are working..." : "Generate my strategy"} <span>↗</span></button>
        {error && <p className="error">{error}</p>}
        <p className="privacy">Your idea is sent to the configured AI service for analysis.</p>
      </form>
      <div className="panel output-panel"><div className="panel-heading"><div><span className="step">02 / STRATEGY</span><h2>Your strategy workspace</h2></div><span className="live"><i/> {result ? "READY" : "AWAITING INPUT"}</span></div>
        {!result ? <div className="empty"><div className="orbit">✳</div><h3>Your strategy starts here</h3><p>Submit your idea to generate a coordinated startup strategy.</p><div className="agent-list">{sections.map(([key, title], i) => <div className="agent" key={key}><span>0{i+1}</span>{title}<small>AI SPECIALIST</small></div>)}</div></div> :
        <><div className="tabs">{sections.map(([key, title]) => <button type="button" className={active === key ? "tab active" : "tab"} key={key} onClick={() => setActive(key)}>{title}</button>)}</div><article className="result"><h3>{selected[1]}</h3><p className="result-desc">{selected[2]}</p><pre>{result[active]}</pre></article><div className="report-actions"><button type="button" className="secondary" onClick={downloadReport}>↓ Download full report</button></div>
        {result.sources?.length > 0 && <div className="sources"><h3>Research sources</h3>{result.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noreferrer">{s.title || s.url} ↗</a>)}</div>}<p className="disclaimer">{result.disclaimer}</p></>}
      </div>
    </section>
    <footer>VENTUREMIND AI <span>Multi-agent strategy intelligence</span></footer>
  </main>;
}