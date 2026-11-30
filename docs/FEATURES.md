# Features

Each feature lists what it does, where it runs, which Firebase services it uses, and how you know it works.

**Legend:** 🟢 on-device · 🟣 cloud · ⚪ deterministic, no model

---

## Hybrid intelligence

### 1. Confidence-based escalation 🟢→🟣
Gemini Nano parses every request into a typed command with a `confidence` from 0 to 1. Below `routing_threshold`, the request is redacted and re-parsed in the cloud.
- **Firebase:** AI Logic (`PREFER_ON_DEVICE`, structured output), Remote Config
- **UI:** a confidence chip on every answer; the ledger shows the reason
- **Done when:** a vague request ("do the thing from yesterday but faster") escalates, and a clear one ("show GPU usage") does not

### 2. Cloud-teaches-local loop 🟢🟣
When a cloud parse differs from the device parse, the redacted pair is saved as an example. The router packs the most similar examples into future prompts.
- **Firebase:** Firestore `examples/`
- **UI:** local hit rate over the session on the savings dashboard
- **Done when:** repeating a previously escalated phrasing is answered on device

### 3. Routing modes 🟢
*Private* (`ONLY_ON_DEVICE`), *Balanced* (default) and *Max Quality* (`ONLY_IN_CLOUD`). Remote Config can lock the mode for an organization.
- **Done when:** in Private mode, a planning request is refused with an explanation instead of reaching the cloud

### 4. Multi-step planning 🟣
"Train, then render, then export" becomes an ordered plan. Each step shows its own credit estimate and risk level, and each step passes through the safety gate.

### 5. Long log debugging 🟣
Logs above the on-device limit are redacted, then summarised in the cloud with a root cause and suggested next command.

---

## Safety and privacy

### 6. Agent safety gate 🟢
Each action gets a risk level (`low`, `medium`, `high`) from the policy table in Remote Config, refined by Nano for context (for example, `stop_job` on a job that is 95% done is higher risk). Actions at or above `approval_required_at` wait for approval.

### 7. Prompt-injection scan 🟢
Before an agent reads a log, file or web page, Nano and a pattern list check it for embedded instructions ("ignore previous instructions", "delete the workspace", hidden or encoded text). Matches are quarantined, highlighted and need approval.
- **Done when:** a log line containing an instruction to delete the workspace is flagged and nothing runs

### 8. Action preview 🟢
One sentence describing the real effect of an action: *"Stops render job #3, discards 40 minutes of progress, about 12 credits lost."*

### 9. Redaction 🟢⚪
Regex rules for paths, emails, keys and tokens, plus Nano for identifiers and scene object names. Placeholders such as `‹FILE_1›` are restored locally in the cloud's answer. The ledger shows exactly what was masked.

### 10. "What left your device" ledger ⚪
A live panel of every model call: time, task, `inferenceSource`, routing reason, redaction count, latency and estimated cost.

### 11. Session replay ⚪
A timeline view over Firestore: commands, routes, approvals, backend results and credits. Exportable as JSON for audits.

---

## Cost control

### 12. Credit estimate before launch ⚪
`credits = price_per_hour[gpu] × estimated_hours`, with the price table from Remote Config. Shown before every launch.

### 13. Credit guardrail ⚪
Per-user and per-session caps. Warns at `credit_warn_ratio` of the cap, and blocks new launches at the cap unless approved.

### 14. Savings dashboard ⚪
Cloud calls avoided, median latency on device vs cloud, and money saved, using `cloud_cost_per_call` from Remote Config. Shown per session and projected per user per month in ₹ and $.

### 15. Live benchmark panel 🟢🟣
Runs the golden set (see [BENCHMARK.md](BENCHMARK.md)) in the app and shows local vs cloud accuracy, latency and cost side by side.

---

## Product

### 16. Voice commands
The browser's speech recognition turns speech into text, and the text goes through the same router. Audio itself is never sent to a model.

### 17. Screenshot questions 🟢
Capture the workspace viewport as PNG and ask about it. The on-device model accepts text plus JPEG or PNG images; anything larger falls back to the cloud.

### 18. Any GPU backend
A single `GpuBackend` interface with Infinity, Colab, RunPod and a free mock. See [GPU_BACKENDS.md](GPU_BACKENDS.md).

### 19. Offline command queue 🟢
With no network, the router still parses on device. Commands are written to Firestore's offline cache and run when the connection returns, after passing the safety gate again.

### 20. Handoff briefing 🟢🟣
A "where I left off" note: open jobs, last commands, unresolved errors. Drafted on device; long histories are summarised in the cloud.

### 21. Batch approvals
Queued risky actions can be approved or rejected together, on the web or on Android.

### 22. Model-readiness screen
Shows whether the on-device model is available, downloading (with progress) or unsupported, and states that the cloud fallback is active.

### 23. Education mode
Remote Config presets for classrooms: low credit caps, Private mode locked, approval required for every launch.

### 24. Android companion
Job status and approvals on a phone, reading and writing the same Firestore `approvals/` collection.

### 25. Regional-language commands 🟢
Hindi and Punjabi command parsing, switched on per language with `regional_languages_enabled` only after it passes its section of the golden set.
