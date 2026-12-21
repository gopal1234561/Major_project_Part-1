import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleUserRound,
  Clock3,
  FileText,
  FlaskConical,
  FolderClosed,
  Grid2x2,
  LoaderCircle,
  LogOut,
  Plus,
  Radar,
  Rocket,
  Tags,
  X,
} from "lucide-react";
import Report from "./Report";

const fields = {
  name: ["Startup name", "e.g. HarvestLink"],
  industry: ["Industry", "e.g. Agriculture"],
  market: ["Target customers", "e.g. Independent restaurants"],
  location: ["Location", "e.g. Hyderabad, India"],
  product: ["Product or service", "e.g. A produce marketplace"],
  model: ["Business model", "e.g. Sales commission"],
  budget: ["Initial budget", "e.g. ₹50,000"],
  goal: ["Primary goal", "e.g. Win 10 paying customers"],
};
const blank = Object.fromEntries(
  ["idea", ...Object.keys(fields)].map((key) => [key, ""]),
);
const sample = {
  name: "HarvestLink",
  industry: "Agriculture",
  market: "Independent restaurants",
  location: "Hyderabad, India",
  product: "A farm-to-restaurant marketplace",
  model: "Commission per order",
  budget: "₹50,000",
  goal: "secure 10 recurring buyers",
  idea: "Connect small farmers directly with local restaurants. Chefs can reserve seasonal produce in advance, and farmers can plan deliveries around confirmed orders.",
};
const steps = [
  [
    "market_research",
    "Market research",
    "Customers, competitors and risks",
    Radar,
  ],
  [
    "pricing_strategy",
    "Pricing strategy",
    "Revenue model and pricing tiers",
    Tags,
  ],
  [
    "lean_canvas",
    "Lean Canvas",
    "Nine building blocks of your business",
    Grid2x2,
  ],
  [
    "go_to_market",
    "Go-to-market",
    "A 90-day launch plan with milestones",
    Rocket,
  ],
  ["summary", "Strategy report", "Key decisions and next steps", FileText],
];

async function api(path, body) {
  const response = await fetch(
    "/api/" + path,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw Error(data?.error || "Check the VentureMind server and try again.");
  return data;
}

function Diagram() {
  return (
    <svg className="diagram" viewBox="0 0 430 167" aria-hidden="true">
      <defs>
        <pattern id="mesh" width="40" height="20" patternUnits="userSpaceOnUse">
          <path
            d="M0 10L20 0L40 10L20 20Z"
            fill="none"
            stroke="#a6acd4"
            strokeOpacity=".15"
          />
        </pattern>
        <linearGradient id="plate">
          <stop stopColor="#7266ff" />
          <stop offset="1" stopColor="#bba6ff" />
        </linearGradient>
      </defs>
      <rect width="430" height="167" fill="url(#mesh)" />
      <g fill="none" stroke="#ab9dff" strokeWidth="1.2">
        <path
          d="M215 17V2M215 148V164M127 93L82 70H38M303 93L348 70H392M130 111L85 134H58M300 111L345 134H372"
          strokeDasharray="4 4"
        />
        {[38, 392, 58, 372].map((x, i) => (
          <circle key={x} cx={x} cy={i < 2 ? 70 : 134} r="3" fill="#ddd3ff" />
        ))}
        {[65, 44, 23, 2].map((y, i) => (
          <g key={y} transform={"translate(215 " + y + ")"}>
            <path
              d="M-88 45V50Q-88 54 -82 57L-9 93Q0 98 9 93L82 57Q88 54 88 50V45"
              fill="#36315e"
            />
            <path
              d="M-82 39L-9 3Q0 -1 9 3L82 39Q94 45 82 51L9 87Q0 91 -9 87L-82 51Q-94 45 -82 39Z"
              fill={i === 3 ? "url(#plate)" : "#302b55"}
              stroke={i === 3 ? "#e6dcff" : "#a498ff"}
            />
            <path
              d="M-67 61L-59 65M-54 67L-51 69"
              stroke="white"
              strokeWidth="2"
            />
          </g>
        ))}
        <path
          d="M215 26L226 42L257 47L226 52L215 68L204 52L173 47L204 42Z"
          fill="white"
          stroke="none"
        />
      </g>
    </svg>
  );
}

function Team({ stage }) {
  const current = steps.findIndex(([id]) => stage === id);
  return (
    <aside>
      <Diagram />
      <div className="team">
        <h2>{stage ? "Analysis progress" : "Your strategy team"}</h2>
        {steps
          .slice(0, stage ? 5 : 4)
          .map(([id, title, detail, Icon], index) => (
            <div
              className={"agent " + (stage && index > current ? "waiting" : "")}
              key={id}
            >
              <span className="tile">
                <Icon size={20} />
              </span>
              <div>
                <strong>{title}</strong>
                <small>{detail}</small>
              </div>
              {stage &&
                (index < current ? (
                  <Check size={17} />
                ) : (
                  index === current && (
                    <LoaderCircle className="spin" size={18} />
                  )
                ))}
            </div>
          ))}
      </div>
    </aside>
  );
}

function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export default function App() {
  const [form, setForm] = useState(blank);
  const [extra, setExtra] = useState(false);
  const [account, setAccount] = useState(null);
  const [health, setHealth] = useState(null);
  const [modal, setModal] = useState("");
  const [projects, setProjects] = useState([]);
  const [job, setJob] = useState(null);
  const [stage, setStage] = useState("");
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let live = true;
    api("session")
      .then((a) => {
        if (live) setAccount(a);
      })
      .catch((e) => setError(e.message));
    api("health")
      .then(setHealth)
      .catch((e) => setError(e.message));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!job) return;
    let live = true,
      timer;
    async function poll() {
      try {
        const status = await api("analyze/" + job.id + "/status");
        if (!live) return;
        if (status.status === "failed") throw Error(status.error);
        if (status.status === "completed") {
          const data = await api("reports/" + job.id);
          if (live) {
            setReport(data);
            setJob(null);
            window.scrollTo(0, 0);
          }
        } else {
          setStage(status.stage);
          timer = setTimeout(poll, 1000);
        }
      } catch (e) {
        if (live) {
          setError(e.message);
          setJob(null);
        }
      }
    }
    poll();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [job]);

  function reset(data = blank) {
    setForm(data);
    setExtra(Boolean(data.product || data.goal || data.model || data.budget));
    setJob(null);
    setError("");
    setReport(null);
    setModal("");
    setStage("");
    window.scrollTo(0, 0);
  }
  async function analyze(e) {
    e.preventDefault();
    if (form.idea.trim().length < 20)
      return setError("Describe your idea in at least 20 characters.");
    setBusy(true);
    setError("");
    setStage("validation");
    try {
      const info = await api("health");
      setHealth(info);
      if (!account) setAccount(await api("session"));
      const analysis = await api("analyze", form);
      setJob(analysis);
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function history() {
    setAuthError("");
    setModal("Projects");
    setProjects(null);
    try {
      setProjects(await api("projects"));
    } catch (e) {
      setAuthError(e.message);
    }
  }
  async function auth(action, body) {
    setAuthError("");
    setBusy(true);
    try {
      setAccount(await api(action, body));
      reset();
    } catch (e) {
      setAuthError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function input(key) {
    const [label, hint] = fields[key];
    return (
      <label key={key}>
        {label}
        <input
          maxLength={180}
          placeholder={hint}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      </label>
    );
  }
  const working = !!job || busy;
  const ai = health?.mode === "ai";
  return (
    <>
      <nav>
        <div className="wrap row">
          <button
            className="brand"
            onClick={() => reset()}
            aria-label="VentureMind home"
            disabled={busy}
          >
            <svg width="33" height="33" viewBox="0 0 36 36" aria-hidden="true">
              <rect width="36" height="36" rx="10" fill="#6246e8" />
              <path fill="white" d="M5 10h7l6 12 6-12h7L20 29h-4Z" />
              <path fill="#cfc6ff" d="M15 8h7l-3.5 7Z" />
            </svg>
            VentureMind<span>AI</span>
          </button>
          <div className="actions">
            <button onClick={history} disabled={busy}>
              <FolderClosed size={17} />
              Projects
            </button>
            <button
              className="outline"
              disabled={busy}
              onClick={() => {
                setAuthError("");
                setModal(account?.email ? "Account" : "Sign in");
              }}
            >
              <CircleUserRound size={17} />
              {account?.email ? "Account" : "Sign in"}
            </button>
          </div>
        </div>
      </nav>
      <main className="wrap">
        {report ? (
          <Report
            report={report}
            steps={steps}
            edit={() => reset(form)}
            fresh={() => reset()}
          />
        ) : (
          <>
            <header>
              <div className="kicker">
                <span />
                {job ? "ANALYSIS IN PROGRESS" : "STRATEGY WORKSPACE"}
              </div>
              <h1>
                {job ? (
                  "Building your strategy…"
                ) : (
                  <>
                    From idea to <em>strategy.</em>
                  </>
                )}
              </h1>
              <p>
                {job
                  ? "You can reopen this run from Projects."
                  : "Describe your startup and get a market analysis, pricing plan, Lean Canvas and launch roadmap."}
              </p>
            </header>
            <div className={job ? "workspace working" : "workspace"}>
              <form className="panel" onSubmit={analyze}>
                <div className="row">
                  <h2>Startup brief</h2>
                  {!working && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setForm(sample);
                        setExtra(false);
                      }}
                    >
                      <FlaskConical size={16} />
                      Use example
                    </button>
                  )}
                </div>
                <fieldset disabled={working}>
                  <div className="grid">
                    {input("name")}
                    {input("industry")}
                  </div>
                  <label className="idea">
                    Business idea <b>*</b>
                    <small>{form.idea.length} / 5000</small>
                    <textarea
                      placeholder="What problem are you solving, how does your solution work, and who will benefit?"
                      required
                      minLength={20}
                      maxLength={5000}
                      value={form.idea}
                      onChange={(e) =>
                        setForm({ ...form, idea: e.target.value })
                      }
                    />
                  </label>
                  <div className="grid">
                    {input("market")}
                    {input("location")}
                  </div>
                  <button
                    className="more"
                    type="button"
                    aria-expanded={extra}
                    onClick={() => setExtra(!extra)}
                  >
                    {extra ? <ChevronDown size={16} /> : <Plus size={16} />}{" "}
                    More details{" "}
                    <span>
                      {[form.product, form.model, form.budget, form.goal].some(
                        Boolean,
                      )
                        ? "Included"
                        : "Optional"}
                    </span>
                  </button>
                  {extra && (
                    <div className="grid extra">
                      {Object.keys(fields).slice(4).map(input)}
                    </div>
                  )}
                  <button className="primary" disabled={working}>
                    {working ? (
                      <>
                        <LoaderCircle className="spin" size={18} />
                        Analyzing…
                      </>
                    ) : (
                      <>
                        Generate strategy <ArrowRight size={19} />
                      </>
                    )}
                  </button>
                </fieldset>
                {error && <p role="alert">{error}</p>}
                <p className="notice">
                  {health
                    ? ai
                      ? "Your brief goes to Groq." +
                        (health.web
                          ? " Search terms go to Tavily."
                          : " Web search is off.")
                      : "Demo mode · Template report without live AI or web search."
                    : "Checking AI service…"}
                </p>
              </form>
              <Team stage={job ? stage : ""} />
            </div>
          </>
        )}
        <footer>
          VentureMind AI{" "}
          <span>
            {account?.email
              ? "Saved to your account"
              : "Guest access lasts up to 7 days in this browser."}
          </span>
        </footer>
      </main>
      {modal && (
        <Modal title={modal} close={() => setModal("")}>
          {modal === "Projects" ? (
            <>
              <button className="link" onClick={() => reset()}>
                <Plus size={17} />
                New analysis
              </button>
              {!projects ? (
                <p>Loading…</p>
              ) : projects.length === 0 ? (
                <p>Your first analysis will appear here.</p>
              ) : (
                projects.map((p) => (
                  <button
                    className="project"
                    key={p.id}
                    onClick={() => {
                      reset(p.startup);
                      if (p.analysisId) {
                        setStage("validation");
                        setJob({ id: p.analysisId });
                      }
                    }}
                  >
                    <Clock3 size={18} />
                    <span>
                      {p.startup.name || p.startup.idea.slice(0, 55)}
                      <small>{new Date(p.created).toLocaleString()}</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                ))
              )}
            </>
          ) : modal === "Account" ? (
            <>
              <p>{account.email}</p>
              <button onClick={() => auth("logout", {})}>
                <LogOut size={16} />
                Sign out
              </button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                auth(
                  modal === "Sign in" ? "login" : "register",
                  Object.fromEntries(new FormData(e.target)),
                );
              }}
            >
              <p>
                Sign in before starting to save work across devices. Switching
                to an account ends access to guest projects.
              </p>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  minLength={10}
                  maxLength={128}
                  required
                  placeholder="At least 10 characters"
                  autoComplete={
                    modal === "Sign in" ? "current-password" : "new-password"
                  }
                />
              </label>
              <button className="primary" disabled={busy}>
                {modal}
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setAuthError("");
                  setModal(modal === "Sign in" ? "Create account" : "Sign in");
                }}
              >
                {modal === "Sign in" ? "Create account" : "Sign in"}
              </button>
            </form>
          )}
          {authError && <p role="alert">{authError}</p>}
        </Modal>
      )}
    </>
  );
}
