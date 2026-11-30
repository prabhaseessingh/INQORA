import { useEffect, useState } from "react";
import { Mark, Wordmark } from "../components/Logo";
import { go } from "../main";

const REPO = "https://github.com/prabhaseessingh/LogicAIFirebase";

const FEED = [
  { cmd: "show GPU usage", src: "device", tag: "show_usage · 0.97", ms: "180 ms" },
  { cmd: "stop render 3", src: "device", tag: "stop_job · high risk → approval", ms: "240 ms" },
  { cmd: "explain the log for job 2", src: "device", tag: "injection flagged · 1 line quarantined", ms: "410 ms" },
  { cmd: "train, then render, then export", src: "cloud", tag: "plan · 3 redactions", ms: "1.4 s" },
  { cmd: "what would 3h on an H100 cost", src: "device", tag: "estimate_cost · 42 credits", ms: "160 ms" },
  { cmd: "do the thing from yesterday but faster", src: "cloud", tag: "low confidence 0.41 → escalated", ms: "1.1 s" },
];

function LiveFeed() {
  const [n, setN] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setN((x) => (x >= FEED.length ? 1 : x + 1)), 1600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="feed glass">
      <div className="feed-head">
        <span className="dots"><i /><i /><i /></span>
        <span className="mono dim">inqora · routing ledger</span>
        <span className="pill pill-live"><span className="pulse" /> live</span>
      </div>
      <div className="feed-body">
        {FEED.slice(0, n).map((f, i) => (
          <div className="feed-row fade-in" key={i}>
            <span className={`src src-${f.src}`}>{f.src === "device" ? "ON-DEVICE" : "CLOUD"}</span>
            <span className="feed-cmd">{f.cmd}</span>
            <span className="feed-tag mono">{f.tag}</span>
            <span className="feed-ms mono dim">{f.ms}</span>
          </div>
        ))}
      </div>
      <div className="feed-foot mono dim">Illustrative timings. Real numbers appear in your own ledger.</div>
    </div>
  );
}

const FEATURES = [
  ["Routes on uncertainty", "Gemini Nano scores its own confidence. Below your threshold, the request is redacted and escalated — not before."],
  ["Agent safety gate", "Every action gets a risk score, a plain-English preview and a credit estimate. Risky ones wait for you."],
  ["Prompt-injection scan", "Logs, files and pages are checked on device for hidden instructions before an agent reads them."],
  ["What-left-your-device ledger", "Every call: on device or in the cloud, why, what was masked, latency and cost."],
  ["Learns from the cloud", "Cloud corrections become few-shot examples. The local hit rate climbs as you work."],
  ["Credit guardrails", "Prices and caps live in Remote Config. See the cost before a GPU spins up."],
  ["Private by default", "Private mode never leaves the machine. Built for labs, hospitals and regulated teams."],
  ["Any GPU backend", "One adapter for Infinity, Colab, RunPod — and a free mock so anyone can try it."],
];

export default function Landing() {
  return (
    <div className="landing">
      <div className="bg-grid" />
      <div className="bg-glow" />

      <nav className="nav">
        <a href="/" onClick={(e) => { e.preventDefault(); go("/"); }}><Wordmark size={26} /></a>
        <div className="nav-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#privacy">Privacy</a>
          <a href={REPO} target="_blank" rel="noreferrer">GitHub</a>
          <button className="btn btn-sm" onClick={() => go("/app")}>Open console</button>
        </div>
      </nav>

      <header className="hero">
        <div className="eyebrow"><span className="dot-device" /> Gemini Nano on device <span className="sep" /> <span className="dot-cloud" /> Gemini in the cloud</div>
        <h1>
          Hybrid AI that knows
          <br />
          <span className="grad">when to stay home.</span>
        </h1>
        <p className="lede">
          INQORA is the control layer for AI agents on cloud GPUs. Routine commands, safety checks and redaction run free and private on your device.
          Only hard planning pays for the cloud — and you see exactly what left your machine.
        </p>
        <div className="cta">
          <button className="btn btn-primary" onClick={() => go("/app")}>Try the live console <span aria-hidden>→</span></button>
          <a className="btn btn-ghost" href={REPO} target="_blank" rel="noreferrer">View source</a>
        </div>
        <div className="hero-note mono dim">Free · open source · no sign-up · built on Firebase AI Logic</div>
        <LiveFeed />
      </header>

      <section className="section" id="problem">
        <div className="kicker">The problem</div>
        <h2>Agents now drive GPUs. Nobody is watching the meter, the blast radius or the data.</h2>
        <div className="grid3">
          <div className="card"><div className="card-num mono">01</div><h3>Every prompt costs</h3><p>“Show GPU usage” is a paid cloud call — on top of paid GPU time.</p></div>
          <div className="card"><div className="card-num mono">02</div><h3>One bad line, one lost render</h3><p>A misread instruction, or a prompt hidden in a log, can stop a job or wipe a workspace.</p></div>
          <div className="card"><div className="card-num mono">03</div><h3>Data leaves silently</h3><p>Scene files, code and paths go to a cloud model, with no record of what was sent.</p></div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="kicker">How it works</div>
        <h2>On-device first. Cloud when it counts.</h2>
        <div className="flow">
          {[
            ["Understand", "Nano parses every request into strict JSON with a confidence score.", "device"],
            ["Decide", "Confident and short? Answer locally. Unsure or long? Redact, then escalate.", "device"],
            ["Gate", "Risk score, plain-English preview and credit estimate before anything runs.", "device"],
            ["Escalate", "Gemini in the cloud plans multi-step work and reads long logs — redacted.", "cloud"],
            ["Learn", "Corrections are stored as examples, so next time it stays on device.", "both"],
          ].map(([t, d, s], i) => (
            <div className="flow-step" key={t}>
              <div className={`flow-badge src-${s}`}>{i + 1}</div>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="features">
        <div className="kicker">Features</div>
        <h2>Everything an agent needs before it touches a GPU.</h2>
        <div className="grid4">
          {FEATURES.map(([t, d]) => (
            <div className="card card-sm" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="privacy">
        <div className="kicker">Routing modes</div>
        <h2>You decide what is allowed to leave.</h2>
        <div className="grid3">
          <div className="card mode"><span className="src src-device">PRIVATE</span><h3>Never leaves the device</h3><p>ONLY_ON_DEVICE. Planning is refused rather than silently sent out.</p></div>
          <div className="card mode mode-on"><span className="src src-both">BALANCED</span><h3>Escalate on uncertainty</h3><p>PREFER_ON_DEVICE with confidence-based escalation and redaction. The default.</p></div>
          <div className="card mode"><span className="src src-cloud">MAX QUALITY</span><h3>Cloud for everything</h3><p>ONLY_IN_CLOUD for parsing and planning. Redaction still runs locally.</p></div>
        </div>
      </section>

      <section className="section" id="stack">
        <div className="kicker">Built on</div>
        <div className="stack">
          {["Firebase AI Logic", "Gemini Nano", "Gemini", "App Check", "Remote Config", "Cloud Firestore", "Authentication"].map((s) => (
            <span className="chip" key={s}>{s}</span>
          ))}
        </div>
      </section>

      <section className="section final">
        <Mark size={56} />
        <h2>Stop paying the cloud to read “show GPU usage”.</h2>
        <div className="cta">
          <button className="btn btn-primary" onClick={() => go("/app")}>Open the console <span aria-hidden>→</span></button>
          <a className="btn btn-ghost" href={REPO} target="_blank" rel="noreferrer">Star on GitHub</a>
        </div>
      </section>

      <footer className="footer">
        <Wordmark size={20} />
        <span className="dim">Open source under Apache 2.0 · Built for #BuildHybridAI 2026 · Not affiliated with ProjectX.</span>
      </footer>
    </div>
  );
}
