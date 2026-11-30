import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Wordmark } from "../components/Logo";
import { go } from "../main";
import { backend, workspaceOf } from "../lib/backend";
import { cfg, cfgJson, configured, ensureUser, loadRemoteConfig } from "../lib/firebase";
import { ledger, type LedgerEntry } from "../lib/ledger";
import { deviceAvailability, prepareDeviceModel, type DeviceState, type RoutingMode } from "../ai/models";
import { execute, handle, learnedCount, loadExamples, type Turn } from "../ai/engine";
import { GOLDEN, runBench, type BenchRow } from "../ai/bench";

const SUGGESTIONS = [
  "show GPU usage",
  "stop render 3",
  "explain the log for job 2",
  "what would 3 hours on an H100 cost",
  "train on the new data, then render, then export",
  "hand blender-studio to Priya",
];

type Tab = "console" | "savings" | "benchmark" | "policy";

function useLedger() {
  return useSyncExternalStore(ledger.subscribe, ledger.snapshot);
}
function useBackendTick() {
  const [, set] = useState(0);
  useEffect(() => backend.subscribe(() => set((x) => x + 1)), []);
}

function SrcChip({ s }: { s: string }) {
  const label = s === "on_device" ? "ON-DEVICE" : s === "in_cloud" ? "CLOUD" : "LOCAL RULES";
  const cls = s === "on_device" ? "device" : s === "in_cloud" ? "cloud" : "rules";
  return <span className={`src src-${cls}`}>{label}</span>;
}

function fmtMs(ms: number) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`;
}

export default function Console() {
  const [tab, setTab] = useState<Tab>("console");
  const [mode, setMode] = useState<RoutingMode>("balanced");
  const [device, setDevice] = useState<DeviceState>("checking");
  const [progress, setProgress] = useState<number | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const entries = useLedger();
  useBackendTick();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      await loadRemoteConfig();
      setMode(cfg("routing_mode") as RoutingMode);
      const u = await ensureUser();
      ledger.uid = u?.uid ?? null;
      setUid(u?.uid ?? null);
      loadExamples();
      setDevice(await deviceAvailability());
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  const locked = configured && (cfg("routing_mode_locked") as boolean);

  async function submit(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    await handle(q, mode, uid, (t) =>
      setTurns((prev) => {
        const i = prev.findIndex((x) => x.id === t.id);
        if (i === -1) return [...prev, t];
        const next = [...prev];
        next[i] = t;
        return next;
      }),
    );
    setBusy(false);
  }

  function decide(turnId: string, approve: boolean) {
    setTurns((prev) =>
      prev.map((t) => {
        if (t.id !== turnId || !t.action) return t;
        const a = { ...t.action };
        if (approve) execute(a);
        else a.status = "rejected";
        return { ...t, action: a };
      }),
    );
  }

  function voice() {
    const SR = (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec; SpeechRecognition?: new () => SpeechRec }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!SR) return alertMsg("Voice input isn't supported in this browser.");
    const r = new SR();
    r.lang = "en-US";
    r.interimResults = false;
    r.onresult = (e) => {
      const t = e.results[0][0].transcript;
      submit(t);
    };
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  }

  async function prepare() {
    setProgress(0);
    try {
      await prepareDeviceModel((p) => setProgress(p));
    } catch {
      /* ignore */
    }
    setProgress(null);
    setDevice(await deviceAvailability());
  }

  return (
    <div className="console">
      <header className="topbar">
        <a href="/" onClick={(e) => { e.preventDefault(); go("/"); }}><Wordmark size={24} /></a>
        <nav className="tabs">
          {(["console", "savings", "benchmark", "policy"] as Tab[]).map((t) => (
            <button key={t} className={`tab ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <div className="topbar-right">
          <div className={`seg ${locked ? "locked" : ""}`} title={locked ? "Locked by your organization (Remote Config)" : "Routing mode"}>
            {(["private", "balanced", "max_quality"] as RoutingMode[]).map((m) => (
              <button key={m} className={mode === m ? "on" : ""} disabled={locked} onClick={() => setMode(m)}>
                {m === "max_quality" ? "Max quality" : m[0].toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
          <DevicePill state={device} />
        </div>
      </header>

      {!configured && (
        <div className="banner banner-warn">Firebase isn't configured for this build, so AI calls are disabled. See docs/FIREBASE_SETUP.md.</div>
      )}
      {configured && device !== "available" && device !== "checking" && (
        <div className="banner">
          {device === "downloadable" || device === "downloading" ? (
            <>
              <span>Gemini Nano can run on this device. Download it once to answer routine commands locally.</span>
              <button className="btn btn-sm" onClick={prepare} disabled={progress !== null}>
                {progress !== null ? `Downloading ${Math.round(progress * 100)}%` : "Prepare on-device model"}
              </button>
            </>
          ) : (
            <span>
              On-device model not available in this browser, so INQORA is using the <b>cloud fallback</b> and the ledger marks every call <b>CLOUD</b>.
              For Gemini Nano: Chrome desktop 139+, enable <code>chrome://flags/#prompt-api-for-gemini-nano-multimodal-input</code>, restart.
            </span>
          )}
        </div>
      )}

      {tab === "console" && (
        <div className="cgrid">
          <aside className="panel side">
            <div className="panel-title">Workspaces <span className="mono dim">{backend.name} backend</span></div>
            {backend.listWorkspaces().map((w) => {
              const u = backend.usage(w.id);
              return (
                <div className="ws" key={w.id}>
                  <div className="ws-top">
                    <span className={`status status-${w.status}`} />
                    <b>{w.name}</b>
                    <span className="mono dim">{w.gpu}</span>
                  </div>
                  <div className="ws-sub dim">{w.app}</div>
                  <div className="meter"><i style={{ width: `${u.gpuUtil}%` }} /></div>
                  <div className="ws-sub mono dim">GPU {u.gpuUtil}% · VRAM {u.vramGb}/{u.vramTotal} GB</div>
                </div>
              );
            })}
            <div className="panel-title" style={{ marginTop: 18 }}>Jobs</div>
            {backend.listJobs().map((j) => (
              <div className="job" key={j.id}>
                <div className="job-top">
                  <span className="mono">#{j.id}</span>
                  <span>{j.label}</span>
                </div>
                <div className="meter thin"><i style={{ width: `${j.progress * 100}%` }} className={j.status === "stopped" ? "stopped" : ""} /></div>
                <div className="ws-sub mono dim">{j.kind} · {workspaceOf(j)?.name} · {Math.round(j.progress * 100)}% · {j.status}</div>
              </div>
            ))}
            <div className="credits">
              <span className="dim">Session credits</span>
              <b className="mono">{backend.credits.toFixed(1)} / {cfg("credit_cap_session") as number}</b>
            </div>
          </aside>

          <main className="panel chat">
            <div className="turns">
              {turns.length === 0 && (
                <div className="empty">
                  <h2>What should your agents do?</h2>
                  <p className="dim">Commands are parsed by Gemini Nano on this device first. Watch the ledger on the right.</p>
                  <div className="sugs">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} className="sug" onClick={() => submit(s)} disabled={!ready || busy}>{s}</button>
                    ))}
                  </div>
                </div>
              )}
              {turns.map((t) => (
                <TurnView key={t.id} t={t} onDecide={decide} />
              ))}
              <div ref={endRef} />
            </div>
            <form className="composer" onSubmit={(e) => { e.preventDefault(); submit(input); }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={ready ? "Ask or command… e.g. “render frames 1–240 on blender-studio”" : "Connecting…"}
                disabled={!ready}
              />
              <button type="button" className={`icon-btn ${listening ? "rec" : ""}`} onClick={voice} title="Voice command" disabled={!ready}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </button>
              <button className="btn btn-primary btn-sm" disabled={!ready || busy || !input.trim()}>{busy ? "Working…" : "Run"}</button>
            </form>
            {turns.length > 0 && (
              <div className="sugs sugs-inline">
                {SUGGESTIONS.slice(0, 5).map((s) => (
                  <button key={s} className="sug sm" onClick={() => submit(s)} disabled={busy}>{s}</button>
                ))}
              </div>
            )}
          </main>

          <aside className="panel ledger">
            <div className="panel-title">What left your device <span className="mono dim">{entries.length}</span></div>
            <LedgerList entries={entries} />
          </aside>
        </div>
      )}

      {tab === "savings" && <Savings entries={entries} />}
      {tab === "benchmark" && <Benchmark device={device} />}
      {tab === "policy" && <Policy mode={mode} />}
    </div>
  );
}

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void;
  onend: () => void;
  start: () => void;
}
function alertMsg(m: string) {
  window.alert(m);
}

function DevicePill({ state }: { state: DeviceState }) {
  const map: Record<DeviceState, [string, string]> = {
    checking: ["Checking model…", "rules"],
    available: ["Gemini Nano ready", "device"],
    downloadable: ["Nano downloadable", "rules"],
    downloading: ["Nano downloading", "rules"],
    unavailable: ["Cloud fallback", "cloud"],
    unsupported: ["Cloud fallback", "cloud"],
  };
  const [label, cls] = map[state];
  return <span className={`pill pill-${cls}`}><span className={`dot dot-${cls}`} /> {label}</span>;
}

function TurnView({ t, onDecide }: { t: Turn; onDecide: (id: string, ok: boolean) => void }) {
  return (
    <div className="turn fade-in">
      <div className="q">{t.input}</div>
      <div className="trace">
        {t.steps.map((s, i) => (
          <div className="trace-row" key={i}>
            <SrcChip s={s.source} />
            <span className="trace-label">{s.label}</span>
            <span className="trace-detail mono dim">{s.detail}</span>
          </div>
        ))}
        {t.status === "thinking" && <div className="trace-row"><span className="spinner" /> <span className="dim">thinking…</span></div>}
      </div>
      {t.redacted && t.redacted !== t.input && (
        <div className="redacted mono"><span className="dim">sent to cloud as:</span> {t.redacted}</div>
      )}
      {t.findings && t.findings.length > 0 && (
        <div className="alert">
          <b>Prompt injection quarantined</b>
          {t.findings.map((f, i) => (
            <div key={i} className="mono quarantine">{f.line.trim()}</div>
          ))}
          <span className="dim">These lines were removed before the model read the log. No action was taken.</span>
        </div>
      )}
      {t.answer && <div className="a">{t.answer}</div>}
      {t.plan && t.plan.length > 0 && (
        <ol className="plan">
          {t.plan.map((p, i) => (
            <li key={i}>
              <span>{p.step}</span>
              <span className={`risk risk-${p.risk}`}>{p.risk}</span>
              <span className="mono dim">{p.credits} cr</span>
            </li>
          ))}
        </ol>
      )}
      {t.action && (
        <div className={`action action-${t.action.risk}`}>
          <div className="action-top">
            <span className={`risk risk-${t.action.risk}`}>{t.action.risk} risk</span>
            <span className="mono">{t.action.command.intent}</span>
            {t.action.credits > 0 && <span className="mono dim">~{t.action.credits} credits</span>}
          </div>
          {t.action.preview && <div className="action-preview">{t.action.preview}</div>}
          {t.action.status === "pending" && (
            <div className="action-btns">
              <button className="btn btn-sm btn-danger" onClick={() => onDecide(t.id, true)}>Approve</button>
              <button className="btn btn-sm btn-ghost" onClick={() => onDecide(t.id, false)}>Reject</button>
            </div>
          )}
          {t.action.status === "rejected" && <div className="dim">Rejected. Nothing ran.</div>}
          {t.action.status === "done" && <div className="ok">✓ {t.action.result}</div>}
        </div>
      )}
      {t.error && <div className="err">{t.error}</div>}
    </div>
  );
}

function LedgerList({ entries }: { entries: LedgerEntry[] }) {
  if (!entries.length) return <div className="dim small">Every model call will appear here with where it ran and why.</div>;
  return (
    <div className="lg">
      {entries.slice(0, 80).map((e) => (
        <div className="lg-row fade-in" key={e.id}>
          <div className="lg-top">
            <SrcChip s={e.source} />
            <span className="mono">{e.task}</span>
            <span className="mono dim right">{fmtMs(e.latencyMs)}</span>
          </div>
          <div className="lg-sub mono dim">
            {e.reason.replace(/_/g, " ")}
            {e.confidence !== undefined && ` · conf ${e.confidence.toFixed(2)}`}
            {Object.keys(e.redactions).length > 0 && ` · masked ${Object.entries(e.redactions).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(", ")}`}
            {e.preview && ` · ${e.preview}`}
          </div>
        </div>
      ))}
    </div>
  );
}

function Savings({ entries }: { entries: LedgerEntry[] }) {
  const s = useMemo(() => ledger.stats(), [entries]);
  const cost = cfg("cloud_cost_per_call") as number;
  const inr = cfg("usd_to_inr") as number;
  const saved = s.device * cost;
  const perMonth = s.total ? (s.device / Math.max(1, s.total)) * 3000 * cost : 0;
  const pct = s.total ? Math.round((s.device / s.total) * 100) : 0;
  return (
    <div className="page">
      <h2>Savings</h2>
      <p className="dim">Live from this session's ledger. Cloud cost per call comes from Remote Config.</p>
      <div className="stats">
        <Stat label="Model calls" value={String(s.total)} />
        <Stat label="Answered on device" value={`${pct}%`} sub={`${s.device} of ${s.total}`} />
        <Stat label="Cloud calls avoided" value={String(s.device)} sub={`$${saved.toFixed(4)} · ₹${(saved * inr).toFixed(3)}`} />
        <Stat label="Median latency" value={s.deviceMedianMs ? fmtMs(s.deviceMedianMs) : "—"} sub={`on device · cloud ${s.cloudMedianMs ? fmtMs(s.cloudMedianMs) : "—"}`} />
        <Stat label="Items redacted" value={String(s.redactions)} sub="before leaving the device" />
        <Stat label="Local hit rate" value={`${Math.round(s.localHitRate * 100)}%`} sub={`${s.parses} parses · ${learnedCount()} learned examples`} />
      </div>
      <div className="bars">
        <div className="bar-row"><span>On device</span><div className="bar"><i className="b-device" style={{ width: `${pct}%` }} /></div><span className="mono">{s.device}</span></div>
        <div className="bar-row"><span>Cloud</span><div className="bar"><i className="b-cloud" style={{ width: `${100 - pct}%` }} /></div><span className="mono">{s.cloud}</span></div>
      </div>
      <p className="dim small">Projection: at 3,000 commands per user per month with this session's on-device share, a user avoids about ${perMonth.toFixed(2)} (₹{(perMonth * inr).toFixed(0)}) of cloud inference per month.</p>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="stat">
      <div className="dim small">{label}</div>
      <div className="stat-v">{value}</div>
      {sub && <div className="mono dim small">{sub}</div>}
    </div>
  );
}

function Benchmark({ device }: { device: DeviceState }) {
  const [rows, setRows] = useState<BenchRow[]>(GOLDEN.map((g) => ({ input: g.input, expected: g.intent })));
  const [running, setRunning] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function run(which: "device" | "cloud") {
    setRunning(which);
    setErr(null);
    try {
      await runBench(which, (i, r) => setRows((prev) => prev.map((x, j) => (j === i ? { ...x, ...r } : x))));
    } catch (e) {
      setErr(which === "device" ? "On-device model isn't available in this browser." : String(e));
    }
    setRunning(null);
  }
  const agg = (k: "device" | "cloud") => {
    const xs = rows.map((r) => r[k]).filter(Boolean) as NonNullable<BenchRow["device"]>[];
    if (!xs.length) return null;
    const ms = xs.map((x) => x.ms).sort((a, b) => a - b);
    return { acc: Math.round((xs.filter((x) => x.ok).length / xs.length) * 100), med: ms[Math.floor(ms.length / 2)], n: xs.length };
  };
  const d = agg("device");
  const c = agg("cloud");
  return (
    <div className="page">
      <h2>Benchmark</h2>
      <p className="dim">A {GOLDEN.length}-case golden set for command parsing, run against Gemini Nano (ONLY_ON_DEVICE) and Gemini in the cloud (ONLY_IN_CLOUD).</p>
      <div className="bench-actions">
        <button className="btn btn-sm" onClick={() => run("device")} disabled={!!running || device !== "available"}>{running === "device" ? "Running on device…" : "Run on device"}</button>
        <button className="btn btn-sm" onClick={() => run("cloud")} disabled={!!running}>{running === "cloud" ? "Running in cloud…" : "Run in cloud"}</button>
        {device !== "available" && <span className="dim small">On-device run needs Gemini Nano in this browser.</span>}
      </div>
      {err && <div className="err">{err}</div>}
      <div className="stats">
        <Stat label="On-device accuracy" value={d ? `${d.acc}%` : "—"} sub={d ? `median ${fmtMs(d.med)} · ${d.n} cases` : "not run"} />
        <Stat label="Cloud accuracy" value={c ? `${c.acc}%` : "—"} sub={c ? `median ${fmtMs(c.med)} · ${c.n} cases` : "not run"} />
        <Stat label="Cloud cost of this run" value={c ? `$${(c.n * (cfg("cloud_cost_per_call") as number)).toFixed(4)}` : "—"} sub="on device: $0" />
      </div>
      <table className="tbl">
        <thead><tr><th>Request</th><th>Expected</th><th>On device</th><th>Cloud</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.input}</td>
              <td className="mono">{r.expected}</td>
              <td className={`mono ${r.device ? (r.device.ok ? "okc" : "badc") : "dim"}`}>{r.device ? `${r.device.intent} · ${fmtMs(r.device.ms)}` : "—"}</td>
              <td className={`mono ${r.cloud ? (r.cloud.ok ? "okc" : "badc") : "dim"}`}>{r.cloud ? `${r.cloud.intent} · ${fmtMs(r.cloud.ms)}` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Policy({ mode }: { mode: RoutingMode }) {
  const risk = cfgJson<Record<string, string>>("risk_policy");
  const prices = cfgJson<Record<string, number>>("gpu_price_table");
  const rows: [string, string][] = [
    ["routing_mode (active)", mode],
    ["routing_mode_locked", String(cfg("routing_mode_locked"))],
    ["routing_threshold", String(cfg("routing_threshold"))],
    ["device_token_limit", String(cfg("device_token_limit"))],
    ["fewshot_max_examples", String(cfg("fewshot_max_examples"))],
    ["cloud_model", String(cfg("cloud_model"))],
    ["approval_required_at", String(cfg("approval_required_at"))],
    ["long_job_hours", String(cfg("long_job_hours"))],
    ["credit_cap_session", String(cfg("credit_cap_session"))],
    ["injection_scan_enabled", String(cfg("injection_scan_enabled"))],
  ];
  return (
    <div className="page">
      <h2>Policy</h2>
      <p className="dim">Live values from Firebase Remote Config. Change them in the console and the app picks them up without a redeploy.</p>
      <div className="grid2">
        <table className="tbl"><tbody>{rows.map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td className="mono">{v}</td></tr>)}</tbody></table>
        <div>
          <table className="tbl"><thead><tr><th>Action</th><th>Risk</th></tr></thead><tbody>{Object.entries(risk).map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td><span className={`risk risk-${v}`}>{v}</span></td></tr>)}</tbody></table>
          <table className="tbl" style={{ marginTop: 16 }}><thead><tr><th>GPU</th><th>Credits / hour</th></tr></thead><tbody>{Object.entries(prices).map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td className="mono">{v}</td></tr>)}</tbody></table>
        </div>
      </div>
    </div>
  );
}
