import React, { useState } from "react";
import { ArrowLeft, Download, ExternalLink, Plus, Printer } from "lucide-react";

const label = (key) => key[0].toUpperCase() + key.slice(1).replaceAll("_", " ");
const safe = (url) => /^https?:\/\//i.test(url);
const periods = ["Days 1–14", "Days 15–30", "Days 31–60", "Days 61–90"];

function details(data) {
  return Object.entries(data)
    .filter(([key, value]) => key !== "evidence_ids" && value)
    .map(([key, value]) => (
      <div key={key}>
        <h3>{label(key)}</h3>
        {Array.isArray(value) ? (
          <ul>
            {value.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
        ) : (
          <p>{value}</p>
        )}
      </div>
    ));
}
function content(key, data) {
  if (key === "lean_canvas")
    return <div className="canvas">{details(data)}</div>;
  if (key === "pricing_strategy") {
    const { tiers, ...rest } = data;
    return (
      <>
        {details(rest)}
        <div className="canvas">
          {tiers.map((t, i) => (
            <div key={i}>
              <h3>{t.name}</h3>
              <strong>{t.price}</strong>
              <p>{t.offer}</p>
            </div>
          ))}
        </div>
      </>
    );
  }
  if (key === "go_to_market")
    return Object.entries(data).map(([phase, v], i) => (
      <div className="phase" key={phase}>
        <small>{periods[i]}</small>
        <h3>
          {label(phase)} · {v.objective}
        </h3>
        <p>{v.action}</p>
        <p>Measure — {v.metric}</p>
      </div>
    ));
  return details(data);
}
function download() {
  const sections = document.querySelectorAll(".paper");
  const lines = [...sections].map((node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll("a").forEach((a) => a.append(" (" + a.href + ")"));
    return [...copy.querySelectorAll("h1,h2,h3,li,p,small,strong,blockquote,a")]
      .map((el) => {
        const prefix =
          { H1: "# ", H2: "## ", H3: "### ", LI: "- ", BLOCKQUOTE: "> " }[
            el.tagName
          ] || "";
        const text = el.textContent
          .replace(/\s+/g, " ")
          .replace(/[\\`*_{}[\]()#+.!<>|~-]/g, "\\$&");
        return prefix + text;
      })
      .join("\n\n");
  });
  const url = URL.createObjectURL(
    new Blob([lines.join("\n\n")], { type: "text/markdown;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "venturemind-strategy.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
export default function Report({ report: r, steps, edit, fresh }) {
  const tabs = [steps[4], ...steps.slice(0, 4)];
  const [active, setActive] = useState("summary");
  return (
    <section className="report">
      <div className="row toolbar">
        <button onClick={edit}>
          <ArrowLeft size={16} />
          Edit brief
        </button>
        <div className="actions">
          <button onClick={fresh}>
            <Plus size={17} />
            New
          </button>
          <button onClick={() => window.print()}>
            <Printer size={17} />
            Print / PDF
          </button>
          <button className="outline" onClick={download}>
            <Download size={17} />
            Markdown
          </button>
        </div>
      </div>
      <div className="paper">
        <small>
          {r.mode === "demo"
            ? "Demo report · Template guidance only"
            : "AI recommendations · Verify assumptions before spending"}
        </small>
        <h1>{r.startup.name || "Startup strategy"}</h1>
        {r.warnings.map((w) => (
          <p className="warning" key={w}>
            {w}
          </p>
        ))}
      </div>
      <div className="tabs">
        {tabs.map(([id, title, , Icon]) => (
          <button
            key={id}
            aria-pressed={id === active}
            onClick={() => setActive(id)}
          >
            <Icon size={16} />
            {title}
          </button>
        ))}
      </div>
      {tabs.map(([id, title]) => (
        <article className="panel paper" hidden={id !== active} key={id}>
          <h2>{title}</h2>
          {id === "summary" && (
            <>
              <h3>Startup brief</h3>
              <p>{r.startup.idea}</p>
              <p>
                {Object.entries(r.startup)
                  .filter(([key, v]) => v && !["idea", "name"].includes(key))
                  .map(([k, v]) => label(k) + " — " + v)
                  .join(" · ")}
              </p>
            </>
          )}
          {content(id, r[id])}
          {r[id].evidence_ids?.length > 0 && (
            <p>
              Supporting sources{" "}
              {r[id].evidence_ids.map((n) => "[" + n + "]").join(" ")}
            </p>
          )}
        </article>
      ))}
      <section className="panel paper">
        <h2>Research sources</h2>
        {!r.sources.length && (
          <p>No web evidence was retrieved for this report.</p>
        )}
        {r.sources.map((s) => (
          <div className="source" key={s.id}>
            {safe(s.url) && (
              <a href={s.url} target="_blank" rel="noreferrer">
                [{s.id}] {s.title} <ExternalLink size={14} />
              </a>
            )}
            <small>
              {label(s.agent)} · Retrieved{" "}
              {new Date(s.retrieved_at).toLocaleString()}
            </small>
            <blockquote>{s.excerpt}</blockquote>
          </div>
        ))}
      </section>
    </section>
  );
}
