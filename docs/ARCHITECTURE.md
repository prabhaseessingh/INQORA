# Architecture

INQORA is a client-heavy web app (Chrome) with an Android companion. All AI runs through **Firebase AI Logic**, which chooses between **Gemini Nano on the device** and **Gemini in the cloud**. There is no custom AI server.

## System overview

```mermaid
flowchart TB
    subgraph Client["Chrome web app"]
        UI[UI · command bar · voice · screenshots]
        RT[Router]
        RD[Redactor]
        SG[Safety gate]
        IS[Injection scanner]
        CE[Cost estimator]
        LG[Ledger]
        OQ[Offline queue]
    end

    subgraph Firebase
        AIL[Firebase AI Logic]
        AC[App Check]
        RC[Remote Config]
        FS[(Cloud Firestore)]
        AU[Authentication]
    end

    subgraph Models
        NANO[Gemini Nano · on-device]
        GEM[Gemini · cloud]
    end

    subgraph Backends["GPU backends (adapter)"]
        INF[Infinity]
        COL[Colab]
        RP[RunPod]
        MOCK[Mock · free]
    end

    AND[Android companion]

    UI --> RT --> AIL
    AIL --> NANO
    AIL --> GEM
    AC -. guards .-> AIL
    RT --> RD --> AIL
    RT --> SG --> Backends
    IS --> SG
    CE --> SG
    RC -. thresholds · prices · policy .-> RT & SG & CE
    LG --> FS
    OQ --> FS
    AU --> FS
    AND <-->|approvals| FS
```

## Components

| Component | Responsibility | Model |
| --- | --- | --- |
| **Router** | Turns text, voice transcripts or screenshots into a typed `Command` with a confidence score, then decides where the request runs | Nano (structured output) |
| **Redactor** | Masks file names, paths, code identifiers, emails, keys and scene data before any cloud call; keeps a reversible map on the device | Nano + deterministic rules |
| **Injection scanner** | Checks untrusted content (logs, files, web pages) for embedded instructions before an agent consumes it | Nano + pattern rules |
| **Safety gate** | Scores the risk of each agent action against the Remote Config policy and holds risky actions for approval | Nano + policy table |
| **Action previewer** | Writes a one-line, plain-English description of the effect of an action | Nano |
| **Cost estimator** | Estimates credits from GPU type, duration and the Remote Config price table | Deterministic |
| **Planner** | Breaks multi-step goals into an ordered, reviewable plan | Cloud |
| **Log analyst** | Summarises long logs and finds root causes | Cloud |
| **Ledger** | Appends a record for every model call: source, reason, redactions, latency, cost | — |
| **Example store** | Saves cloud corrections and serves them as few-shot examples to the router | Firestore |
| **Backend adapter** | One interface over Infinity, Colab, RunPod and the mock backend | — |

## Request lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant U as User / agent
    participant R as Router (Nano)
    participant X as Redactor
    participant C as Gemini (cloud)
    participant G as Safety gate
    participant B as GPU backend
    participant L as Ledger

    U->>R: "render frames 1–240 on an A100"
    R->>R: parse → {intent, args, confidence}
    alt confidence ≥ threshold and input fits on device
        R-->>L: ON_DEVICE · reason: confident
    else low confidence or long context
        R->>X: raw input
        X->>C: redacted input
        C-->>R: corrected parse
        R-->>L: IN_CLOUD · reason · redactions
        R->>R: store correction as example
    end
    R->>G: Command
    G->>G: risk score · preview · credit estimate
    alt risk below policy
        G->>B: execute
    else risky
        G-->>U: approval request (web or Android)
        U->>G: approve
        G->>B: execute
    end
    B-->>L: result · credits used
```

## Model configuration

```ts
import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

const app = initializeApp(firebaseConfig);

initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
  isTokenAutoRefreshEnabled: true,
});

const ai = getAI(app, { backend: new GoogleAIBackend() });

// Short, structured tasks: device first, cloud as fallback.
export const deviceModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  onDeviceParams: { createOptions: { temperature: 0.1, topK: 3 } },
});

// Long or open-ended tasks: always cloud.
export const cloudModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
});

// "Private" routing mode: never leaves the device.
export const privateModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_ON_DEVICE,
});
```

Every response exposes `response.inferenceSource` (`"on_device"` or `"in_cloud"`, the `InferenceSource` constants), which is what the ledger records.

## On-device constraints we design around

| Constraint | Design response |
| --- | --- |
| Single-turn only, no multi-turn chat | Each router call is self-contained; few-shot examples are packed into one prompt |
| Text, or text plus JPEG/PNG image | Voice is transcribed by the browser first; screenshots are captured as PNG |
| About 9,216 tokens per request | Long logs and files are routed straight to the cloud |
| No tools or function calling | Nano returns JSON; the app executes it |
| Model downloads on first use | Model-readiness screen; cloud fallback until the download finishes |

## Failure paths

| Situation | Behaviour |
| --- | --- |
| Device has no on-device model | Every request uses the cloud; the readiness screen and ledger say so |
| Model still downloading | Cloud fallback with live download progress |
| Offline | Router still parses on device; commands go to the offline queue and sync later |
| Router returns invalid JSON | One retry on device, then escalate to the cloud |
| App Check token missing | Model calls are refused; the UI shows a clear setup error |
| Backend unreachable | Action stays queued; nothing is retried without the user knowing |
| Private mode with no model | Request is refused rather than silently sent to the cloud |
