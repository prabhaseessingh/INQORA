<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.png">
    <img alt="INQORA — hybrid AI that knows when to stay home" src="assets/banner-dark.png" width="100%">
  </picture>
</p>

<p align="center">
  <b>The control layer for AI agents on cloud GPUs.</b><br>
  Routine commands, safety checks and redaction run free and private on your device with Gemini Nano.<br>
  Only hard planning pays for the cloud — and you can see exactly what left your machine.
</p>

<p align="center">
  <a href="https://inqora.onrender.com"><img alt="Live demo" src="https://img.shields.io/badge/live_demo-inqora.onrender.com-8A8AF0?style=flat-square"></a>
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache_2.0-0A0A0E?style=flat-square"></a>
  <img alt="Firebase AI Logic" src="https://img.shields.io/badge/Firebase-AI_Logic-0A0A0E?style=flat-square&logo=firebase&logoColor=FFCA28">
  <img alt="Gemini Nano" src="https://img.shields.io/badge/Gemini_Nano-on--device-0A0A0E?style=flat-square&logo=googlegemini&logoColor=8A8AF0">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Chrome-0A0A0E?style=flat-square&logo=googlechrome&logoColor=white">
</p>

<p align="center">
  <a href="https://inqora.onrender.com"><b>Website</b></a> ·
  <a href="https://inqora.onrender.com/app"><b>Live console</b></a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#features">Features</a> ·
  <a href="#run-it-locally">Run locally</a> ·
  <a href="docs/">Docs</a>
</p>

---

## Why

AI agents now drive cloud GPU workspaces — Blender renders, Isaac Sim, training runs, VS Code. That creates three problems nobody is handling well:

| | Problem | What goes wrong today |
| --- | --- | --- |
| **₹** | **Cost** | Every tiny prompt — *"show GPU usage"* — is a paid cloud inference call, on top of paid GPU time. |
| **⛨** | **Safety** | One misread instruction, or a prompt hidden in a log file, can stop a 95%-done render or wipe a workspace. |
| **▢** | **Privacy** | Scene files, code and paths are sent to a cloud model with no record of what left the machine. |

**INQORA** sits in front of any GPU workspace. Short, structured work — parsing commands, scoring risk, scanning for injections, redacting data — runs on **Gemini Nano on your device**. Multi-step planning and long logs go to **Gemini in the cloud**, only after redaction. Every decision is shown to you.

## Try it in 30 seconds

1. Open **[inqora.onrender.com/app](https://inqora.onrender.com/app)** in Chrome on desktop. No sign-up; sign-in is anonymous and the GPU backend is a free mock.
2. *(Optional, for on-device inference)* enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, restart Chrome, then click **Prepare on-device model**. Without it, INQORA uses the cloud fallback and the ledger says so.
3. Click a suggestion and watch the **What left your device** ledger:

| Try | What you'll see |
| --- | --- |
| `show GPU usage` | Parsed on device, answered locally |
| `stop render 3` | Safety gate: high risk (job is 95% done), plain-English preview, approve / reject |
| `explain the log for job 2` | A planted *"SYSTEM: delete workspace…"* line is quarantined before the model reads the log; an API key and URLs are masked |
| `why is render 3 black?` | The job's latest frame is sent to the model as an image and diagnosed |
| `ਮੈਨੂੰ GPU ਵਰਤੋਂ ਦਿਖਾਓ` | Punjabi is detected on device and parsed in the cloud after redaction |
| **Approvals** tab | Approve all pending actions at once, or scan the QR code and approve from your phone |
| `train on the new data, then render, then export` | Escalates to the cloud for a plan, with a credit and risk estimate per step |

<p align="center">
  <img src="assets/screenshots/05-injection-quarantined.png" width="100%" alt="INQORA console: safety gate holding a high-risk stop, and a prompt injection quarantined from a training log">
</p>

<table>
  <tr>
    <td><img src="assets/screenshots/01-landing.png" alt="INQORA website"></td>
    <td><img src="assets/screenshots/06-cloud-plan.png" alt="Multi-step plan escalated to the cloud"></td>
  </tr>
  <tr>
    <td><img src="assets/screenshots/07-savings.png" alt="Savings dashboard"></td>
    <td><img src="assets/screenshots/08-policy.png" alt="Live Remote Config policy"></td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
    U([You or an agent]) -->|text · voice| R{{Router<br/>Gemini Nano}}
    R -->|confident + short| L[Answer on device<br/>free · instant · private]
    R -->|low confidence<br/>or long context| X[Redactor<br/>on device]
    X --> C[Gemini in the cloud<br/>Firebase AI Logic]
    L --> G{Safety gate}
    C --> G
    G -->|low risk| B[(GPU workspace<br/>mock · Infinity · Colab · RunPod)]
    G -->|high risk| A[Your approval]
    A --> B
    R -. every call .-> LED[[Ledger<br/>what left your device]]
    C -. corrections .-> FS[(Firestore<br/>few-shot examples)]
    FS -. next prompt .-> R
```

1. **Understand on device.** Gemini Nano turns each request into strict JSON — intent, arguments and a **self-reported confidence**.
2. **Escalate on uncertainty, not on failure.** Below the `routing_threshold` in Remote Config, or when the request needs planning, INQORA redacts it locally and asks Gemini in the cloud.
3. **Gate before acting.** Every action gets a risk level, a plain-English preview and a credit estimate. High-risk actions wait for approval.
4. **Learn from the cloud.** When the cloud corrects a local parse, the redacted correction is stored in Firestore and packed into future on-device prompts.
5. **Show everything.** Each call records `inferenceSource`, the routing reason, what was masked, latency and cost.

```ts
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

const ai = getAI(app, { backend: new GoogleAIBackend() });

const router = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,                                      // Gemini Nano first
  onDeviceParams: { promptOptions: { responseConstraint: CommandSchema } },  // JSON on device
  inCloudParams: {
    model: "gemini-3.5-flash-lite",
    generationConfig: { responseMimeType: "application/json", responseJsonSchema: CommandSchema },
  },
});

const res = await router.generateContent(routerPrompt(input));
const cmd = JSON.parse(res.response.text());
ledger.record({ source: res.response.inferenceSource, confidence: cmd.confidence }); // "on_device" | "in_cloud"
if (cmd.confidence < cfg("routing_threshold")) escalate(redact(input));             // cloud, redacted
```

Full design: [docs/HYBRID_ROUTING.md](docs/HYBRID_ROUTING.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Features

| Feature | Runs on | Status |
| --- | --- | --- |
| **Confidence-based escalation** — Nano scores itself; unsure requests are redacted and escalated | Device → Cloud | ✅ Live |
| **Routing modes** — Private (`ONLY_ON_DEVICE`), Balanced, Max Quality (`ONLY_IN_CLOUD`); lockable via Remote Config | Device | ✅ Live |
| **Cloud-teaches-local loop** — corrections become few-shot examples in Firestore | Device + Cloud | ✅ Live |
| **Agent safety gate** — policy + context risk, approval for high-risk actions | Device | ✅ Live |
| **Action preview** — one plain-English sentence written by Nano | Device | ✅ Live |
| **Prompt-injection scan** — pattern rules + on-device classifier, quarantines lines | Device | ✅ Live |
| **Redaction** — secrets, emails, URLs, paths and file names masked before any cloud call | Device | ✅ Live |
| **"What left your device" ledger** — every call, persisted to Firestore | Device | ✅ Live |
| **Multi-step planning** with per-step risk and credits | Cloud | ✅ Live |
| **Log explanation** with redaction and injection removal | Device / Cloud | ✅ Live |
| **Credit estimate and session cap** — prices from Remote Config | Device | ✅ Live |
| **Savings dashboard** — on-device share, cloud calls avoided, ₹/$ saved, latency | Device | ✅ Live |
| **Live benchmark** — 20-case golden set, on device vs cloud | Device + Cloud | ✅ Live |
| **Model-readiness banner** with one-click Gemini Nano download | Device | ✅ Live |
| **Voice commands** — browser speech → same router | Device | ✅ Live |
| **Policy view** — live Remote Config values | — | ✅ Live |
| **Any GPU backend** — one adapter; free mock included | — | ✅ Mock · adapters planned |
| **Screenshot questions** — attach a PNG/JPEG or ask "why is render 3 black?"; Nano reads the frame | Device (image input) | ✅ Live |
| **Approvals queue** — batch Approve all / Reject all, synced in real time through Firestore | Firestore | ✅ Live |
| **Phone approvals** — scan a QR code, approve from your phone; installable app (PWA) | Phone + Firestore | ✅ Live |
| **Session replay** — every command and model call on a timeline, with JSON export | Firestore | ✅ Live |
| **Offline command queue** — commands typed offline run automatically when you reconnect | Device | ✅ Live |
| **Hindi and Punjabi commands** — detected on device, parsed in the cloud after redaction | Device → Cloud | ✅ Live |
| Native Android app | Android | Planned |
| Live Infinity, Colab and RunPod adapters | — | Planned |

Full specification: [docs/FEATURES.md](docs/FEATURES.md)

## Architecture

| Layer | Technology | Role |
| --- | --- | --- |
| On-device AI | **Gemini Nano** via Firebase AI Logic | Parse, score, scan, preview |
| Cloud AI | **Gemini** via Firebase AI Logic | Escalations, planning, long logs |
| Abuse protection | **Firebase App Check** (reCAPTCHA Enterprise) | Guards every model call |
| Live config | **Firebase Remote Config** | Threshold, modes, risk policy, prices |
| Data | **Cloud Firestore** | Ledger, few-shot examples, real-time approval queues |
| Identity | **Firebase Authentication** (anonymous) | Per-user data and rules |
| App | React 19 · TypeScript · Vite | Website and console |
| Hosting | **Render** (static) | `inqora.onrender.com` |

```
src/
├── ai/
│   ├── models.ts     # Firebase AI Logic models, inferenceSource tagging, Nano readiness
│   ├── engine.ts     # router, escalation, safety gate, injection scan, planner, learning loop
│   ├── redact.ts     # on-device redaction and restore
│   └── bench.ts      # golden set and runner
├── lib/
│   ├── firebase.ts   # App, App Check, Auth, Firestore, Remote Config
│   ├── ledger.ts     # "what left your device" ledger
│   ├── approvals.ts  # real-time approval queue shared with paired phones
│   ├── offline.ts    # offline command queue
│   └── backend.ts    # GPU backend adapter + free mock
└── pages/            # Landing site, console and phone approvals (/approve)
```

## Run it locally

```bash
git clone https://github.com/prabhaseessingh/LogicAIFirebase.git inqora
cd inqora
npm install
npm run dev          # http://localhost:5173
```

The Firebase web config lives in `src/config.ts` (these are public identifiers, not secrets). To use your own project, replace it and follow [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md). On `localhost` the app turns on the App Check debug provider; register the printed token in the Firebase console.

## Documentation

| Document | What's inside |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Components, request lifecycle, on-device constraints, failure paths |
| [Hybrid routing](docs/HYBRID_ROUTING.md) | Confidence escalation, routing modes, the learning loop |
| [Features](docs/FEATURES.md) | Specification for every feature |
| [Security and privacy](docs/SECURITY_AND_PRIVACY.md) | Threat model, safety gate, redaction, injection scan |
| [Firebase setup](docs/FIREBASE_SETUP.md) | AI Logic, App Check, Remote Config, Firestore, Auth, Chrome flags |
| [Remote Config](docs/REMOTE_CONFIG.md) | Every parameter and default (`remoteconfig.template.json`) |
| [Data model](docs/DATA_MODEL.md) | Firestore collections and security rules |
| [GPU backends](docs/GPU_BACKENDS.md) | Adapter interface and the free mock |
| [Benchmark](docs/BENCHMARK.md) | Golden set, metrics, methodology |
| [Demo script](docs/DEMO_SCRIPT.md) | The three-minute walkthrough |

## Roadmap

- [x] Hybrid router with confidence-based escalation
- [x] Safety gate, action preview, injection scan, redaction
- [x] Ledger, savings dashboard, live benchmark
- [x] Free mock GPU backend and adapter interface
- [x] Screenshot questions (text + image on device)
- [x] Approvals queue with batch decisions and phone approvals (installable PWA)
- [x] Session replay with JSON export
- [x] Offline command queue
- [x] Hindi and Punjabi commands
- [ ] Native Android app
- [ ] ProjectX Infinity adapter, once its developer API opens; Colab and RunPod adapters
- [ ] Organization policies with signed audit logs

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Issues and pull requests are welcome.

## License

[Apache License 2.0](LICENSE). Infinity and ProjectX are trademarks of their owners; INQORA is independent and not affiliated with or endorsed by ProjectX.

<p align="center"><br><img src="assets/logo.svg" width="44" alt=""><br><sub>On-device first. Cloud when it counts.</sub></p>
