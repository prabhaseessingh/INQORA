# Hybrid routing

Most hybrid apps route on availability: *use the device model if it exists, otherwise the cloud.* Infinity Copilot routes on **difficulty and uncertainty**. The on-device model is the first reader of every request and decides for itself whether it is good enough.

## 1. Structured parse with self-reported confidence

The router asks Gemini Nano for strict JSON that matches a schema:

```ts
import { Schema } from "firebase/ai";

export const CommandSchema = Schema.object({
  properties: {
    intent: Schema.enumString({
      enum: [
        "show_usage", "start_job", "stop_job", "render", "train", "export",
        "handoff", "estimate_cost", "explain_log", "plan", "unknown",
      ],
    }),
    args: Schema.object({ properties: {}, optionalProperties: [] }),
    confidence: Schema.number({ description: "0 to 1: how sure you are of this parse" }),
    needs_planning: Schema.boolean(),
  },
});
```

```ts
const result = await deviceModel.generateContent({
  contents: [{ role: "user", parts: [{ text: buildRouterPrompt(input, examples) }] }],
  generationConfig: { responseMimeType: "application/json", responseSchema: CommandSchema },
});
```

## 2. The routing decision

```ts
export function route(parse: Command, input: Input, cfg: RoutingConfig): Route {
  if (cfg.mode === "private") return "device";                    // never leaves
  if (cfg.mode === "max_quality") return "cloud";
  if (input.tokens > cfg.deviceTokenLimit) return "cloud";        // context too long
  if (parse.needs_planning) return "cloud";                       // open-ended
  if (parse.intent === "unknown") return "cloud";
  if (parse.confidence < cfg.routingThreshold) return "cloud";    // unsure → escalate
  return "device";
}
```

Every branch writes a **reason** to the ledger (`confident`, `low_confidence`, `long_context`, `needs_planning`, `unknown_intent`, `mode_private`, `mode_max_quality`). The ledger answers "why did this go to the cloud?" for every request.

### Calibration

Self-reported confidence from a small model is noisy. The threshold is not hard-coded: it lives in Remote Config (`routing_threshold`) and is tuned with the [benchmark](BENCHMARK.md). We choose the lowest threshold where on-device accuracy above the threshold matches the cloud on the golden set.

## 3. Routing modes

| Mode | Behaviour | Typical user |
| --- | --- | --- |
| **Private** | `ONLY_ON_DEVICE`. Nothing leaves the machine. Unsupported tasks are refused with an explanation. | Defence, healthcare, finance, air-gapped labs |
| **Balanced** (default) | Confidence-based escalation as above | Most users |
| **Max Quality** | `ONLY_IN_CLOUD` for parsing and planning; redaction still runs locally | Demos, complex pipelines |

Organizations can lock the mode by setting `routing_mode_locked` in Remote Config with a condition on the user's org claim.

## 4. The cloud-teaches-local loop

```mermaid
flowchart LR
    A[Nano parse<br/>low confidence] --> B[Redact]
    B --> C[Gemini parse]
    C --> D{Differs from<br/>Nano parse?}
    D -- yes --> E[(Firestore<br/>examples/)]
    D -- no --> F[Confidence was<br/>too cautious]
    E --> G[Top-k similar examples<br/>packed into next<br/>router prompt]
    G --> A
```

- A correction is stored only in **redacted** form: the input with placeholders, plus the cloud's parse.
- The router pulls the most similar examples (keyword overlap plus intent match, computed locally) into its prompt, up to `fewshot_max_examples`.
- The dashboard plots the **local hit rate** — the share of requests answered on device without escalation — over the session.

Because the on-device model is single-turn, examples are written into the same prompt rather than sent as chat history.

## 5. What runs where

| Task | Route | Reason |
| --- | --- | --- |
| Parse short commands | Device | Instant, free, works offline |
| Risk-check agent actions | Device | Private, no cost per check |
| Action preview | Device | One sentence, short context |
| Prompt-injection scan | Device | Untrusted content should not be sent anywhere first |
| Redaction | Device | Must happen before anything leaves |
| Screenshot questions | Device first | Image input is supported on device |
| Credit estimate | Device (deterministic) | Prices from Remote Config |
| Multi-step planning | Cloud | Needs a stronger model |
| Long logs and large files | Cloud | Beyond the on-device context window |
| Handoff briefing | Device draft, cloud for long histories | Mixed |
