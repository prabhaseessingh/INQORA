<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.png">
    <img alt="Infinity Copilot — hybrid on-device and cloud AI for GPU workspaces" src="assets/banner-dark.png" width="100%">
  </picture>
</p>

<p align="center">
  <b>Routine commands run free and private on your device. Only hard planning pays for the cloud.<br>And you can see exactly what left your machine.</b>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache_2.0-0A0A0E?style=flat-square"></a>
  <img alt="Firebase AI Logic" src="https://img.shields.io/badge/Firebase-AI_Logic-0A0A0E?style=flat-square&logo=firebase&logoColor=FFCA28">
  <img alt="Gemini Nano" src="https://img.shields.io/badge/Gemini_Nano-on--device-0A0A0E?style=flat-square&logo=googlegemini&logoColor=8A8AF0">
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Chrome_·_Android-0A0A0E?style=flat-square">
  <img alt="#BuildHybridAI" src="https://img.shields.io/badge/%23BuildHybridAI-2026-8A8AF0?style=flat-square">
</p>

<p align="center">
  <a href="#why">Why</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/">Docs</a>
</p>

---

## Why

AI agents now drive cloud GPU workspaces: Blender, Isaac Sim, VS Code, training rigs. That creates three problems nobody is handling well:

| Problem | What goes wrong today |
| --- | --- |
| **Cost** | Every tiny prompt — *"show GPU usage"* — is a paid cloud inference call, on top of paid GPU time. |
| **Safety** | An agent can delete a workspace or launch a 6-hour GPU job from one misread instruction, or from a prompt hidden in a log file. |
| **Privacy** | Scene files, source code and file names are sent to a cloud model with no record of what left the machine. |

**Infinity Copilot** is a hybrid AI control layer that sits in front of any GPU workspace. Short, structured work — parsing commands, scoring risk, redacting data, estimating cost — runs on **Gemini Nano on your device**. Only genuinely hard work — multi-step planning, long log analysis — goes to **Gemini in the cloud**, and only after redaction. Every decision is shown to you.

> Built for the **#BuildHybridAI 2026** hackathon on **Firebase AI Logic**. The project is free and open source under Apache 2.0. [ProjectX Infinity](https://projectx.cloud) is the reference GPU workspace; it sits behind a generic adapter, and the app runs fully against a free mock backend, so nothing here requires a paid product.

## How it works

```mermaid
flowchart LR
    U([You or an agent]) -->|text · voice · screenshot| R{{Router<br/>Gemini Nano}}
    R -->|confident + short| L[On-device answer<br/>free · instant · private]
    R -->|low confidence<br/>or long context| X[Redactor<br/>on-device]
    X --> C[Gemini in the cloud<br/>via Firebase AI Logic]
    L --> G{Safety gate}
    C --> G
    G -->|safe| B[(GPU workspace<br/>Infinity · Colab · RunPod · mock)]
    G -->|risky| A[Approve on web<br/>or Android]
    A --> B
    R -. every decision .-> LED[[Ledger<br/>what left your device]]
    C -. corrected parses .-> FS[(Firestore<br/>examples)]
    FS -. few-shot .-> R
```

1. **Understand on device.** Gemini Nano parses every request into strict JSON — intent, arguments and a **confidence score**.
2. **Escalate on uncertainty, not on failure.** If confidence is below a threshold set in Remote Config, or the input is too large for the on-device model, the request is redacted on device and sent to the cloud.
3. **Gate before acting.** Every agent action gets a local risk score, a plain-English preview and a credit estimate. Risky actions wait for your approval.
4. **Learn from the cloud.** When the cloud corrects a local parse, the correction is saved to Firestore and reused as a few-shot example. The local hit rate rises over a session.
5. **Show everything.** The ledger records where each prompt ran, why, what was redacted and what it cost.

Deep dive: [**docs/HYBRID_ROUTING.md**](docs/HYBRID_ROUTING.md)

## Features

### Hybrid intelligence

| | Feature | Runs on |
| --- | --- | --- |
| ◐ | **Confidence-based escalation** — Nano reports its own confidence; low-confidence parses go to the cloud | Device → Cloud |
| ↺ | **Cloud-teaches-local loop** — cloud corrections become Nano's few-shot examples, stored in Firestore | Device + Cloud |
| ⚙ | **Routing modes** — *Private*, *Balanced*, *Max Quality*; organizations can lock the mode via Remote Config | Device |
| ⌁ | **Multi-step planning** — "train, then render, then export" as a reviewable plan | Cloud |
| ≡ | **Long log debugging** — summaries and root causes for logs beyond the on-device context window | Cloud |

### Safety and privacy

| | Feature | Runs on |
| --- | --- | --- |
| ⛨ | **Agent safety gate** — local risk score for every action; risky ones need approval | Device |
| ⚠ | **Prompt-injection scan** — logs, files and pages are checked for hidden instructions before an agent acts on them | Device |
| ✎ | **Action preview** — one plain-English line: *"Stops render #3, discards 40 min of progress, ~12 credits lost."* | Device |
| ▢ | **Redaction** — file names, code, paths and scene data are masked before anything leaves | Device |
| ☰ | **"What left your device" ledger** — every prompt, where it ran, why, and what was redacted | Device |
| ⏵ | **Session replay** — a full audit timeline of commands, routes, approvals and costs | Firestore |

### Cost control

| | Feature | Runs on |
| --- | --- | --- |
| ₹ | **Credit estimate before launch** — price table comes from Remote Config | Device |
| ▲ | **Credit guardrail** — spending caps with early warnings when a job is on track to exceed them | Device |
| ◎ | **Savings dashboard** — cloud calls avoided, latency saved and money saved, per user per month | Device |
| ▤ | **Live benchmark panel** — local vs cloud accuracy, latency and cost on a 50–100 case golden set | Device + Cloud |

### Product

| | Feature | Runs on |
| --- | --- | --- |
| ◉ | **Voice commands** — "render frame 240", hands-free | Browser speech → Device |
| ▣ | **Screenshot questions** — "why is this render black?" | Device (image input) |
| ⇄ | **Any GPU backend** — Infinity, Colab, RunPod or the free local mock, behind one adapter | — |
| ⏸ | **Offline command queue** — parse locally, queue, sync when the network returns | Device + Firestore |
| ✉ | **Handoff briefing** — "where I left off" notes for teammates | Device + Cloud |
| ☑ | **Batch approvals** — approve or reject queued agent actions together | Web + Android |
| ▦ | **Model-readiness screen** — shows on-device model status and makes the cloud fallback explicit | Device |
| 🎓 | **Education mode** — classroom presets: credit caps, files kept local | Remote Config |
| 📱 | **Android companion** — watch jobs and approve actions from your phone | Android |
| अ | **Regional-language commands** — enabled per language after quality testing | Device |

Full specification for every feature: [**docs/FEATURES.md**](docs/FEATURES.md)

## Architecture

| Layer | Technology | Role |
| --- | --- | --- |
| On-device AI | **Gemini Nano** via Firebase AI Logic (`PREFER_ON_DEVICE`) | Parse, classify, score risk, redact, scan, preview |
| Cloud AI | **Gemini** via Firebase AI Logic | Planning, long-context analysis, corrections |
| Abuse protection | **Firebase App Check** | Required for AI Logic; protects every model call |
| Live config | **Firebase Remote Config** | Thresholds, routing modes, risk policy, credit prices, presets |
| Data | **Cloud Firestore** | Ledger, sessions, handoffs, offline queue, few-shot examples |
| Identity | **Firebase Authentication** | Sign-in, per-user quotas and policies |
| Clients | Chrome web app · Android companion | Workspace control and approvals |

```ts
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

const ai = getAI(app, { backend: new GoogleAIBackend() });

const router = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  generationConfig: { responseMimeType: "application/json", responseSchema: CommandSchema },
});

const result = await router.generateContent(buildRouterPrompt(input, examples));
const parse  = JSON.parse(result.response.text()) as Command;

ledger.record({ source: result.response.inferenceSource, parse }); // ON_DEVICE | IN_CLOUD
if (parse.confidence < remoteConfig.routingThreshold) return escalateToCloud(redact(input));
```

Full design: [**docs/ARCHITECTURE.md**](docs/ARCHITECTURE.md)

## Quick start

**Requirements:** Node.js 20+, a Firebase project, and Chrome desktop 139+ for on-device inference.

```bash
git clone https://github.com/prabhaseessingh/LogicAIFirebase.git
cd LogicAIFirebase
npm install
cp .env.example .env.local      # add your Firebase web config
npm run dev
```

Then enable the on-device model in Chrome:

1. Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, set it to **Enabled**, and restart Chrome.
2. In the app, click **Prepare on-device model**. The model downloads once; until it is ready, requests use the cloud automatically.

Step-by-step Firebase setup (AI Logic, App Check, Remote Config, Firestore, Auth): [**docs/FIREBASE_SETUP.md**](docs/FIREBASE_SETUP.md)

## Documentation

| Document | What's inside |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Components, request lifecycle, failure paths |
| [Hybrid routing](docs/HYBRID_ROUTING.md) | Confidence escalation, routing modes, the learning loop |
| [Features](docs/FEATURES.md) | Specification for every feature |
| [Security and privacy](docs/SECURITY_AND_PRIVACY.md) | Safety gate, injection scan, redaction, threat model |
| [Firebase setup](docs/FIREBASE_SETUP.md) | Console steps, App Check debug tokens, deployment |
| [Remote Config](docs/REMOTE_CONFIG.md) | Every parameter, default and preset |
| [Data model](docs/DATA_MODEL.md) | Firestore collections and security rules |
| [GPU backends](docs/GPU_BACKENDS.md) | The adapter interface and the mock backend |
| [Benchmark](docs/BENCHMARK.md) | Golden set, metrics and methodology |
| [Demo script](docs/DEMO_SCRIPT.md) | The three-minute walkthrough |

## Roadmap

- [x] Product design and documentation
- [ ] Router, redactor and safety gate on Gemini Nano
- [ ] Ledger, savings dashboard and benchmark panel
- [ ] Mock GPU backend and adapter interface
- [ ] Android companion for approvals
- [ ] Infinity adapter, once ProjectX opens its developer API
- [ ] Organization policies and an exportable audit log

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[Apache License 2.0](LICENSE). Infinity and ProjectX are trademarks of their owners; this project is independent and not affiliated with or endorsed by ProjectX.

<p align="center"><br><img src="assets/logo.svg" width="44" alt=""><br><sub>On-device first. Cloud when it counts.</sub></p>
