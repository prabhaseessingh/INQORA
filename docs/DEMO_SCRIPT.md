# Demo script — 3 minutes

Judges evaluate only the first three minutes. Every scene shows the ledger so the hybrid routing is visible.

| Time | Scene | What the viewer sees |
| --- | --- | --- |
| 0:00–0:20 | **Problem** | Agents drive GPU workspaces. Every small prompt costs money, risky actions run unchecked, and data leaves the machine. |
| 0:20–0:40 | **Readiness** | Model-readiness screen: Gemini Nano available. Mode: Balanced. |
| 0:40–1:00 | **Local and offline** | Wi-Fi off. Voice: *"show GPU usage."* Answered instantly; ledger marks **ON_DEVICE · confident**. Command queued for sync. |
| 1:00–1:25 | **Safety gate** | Agent proposes stopping a 95%-done render. Preview: *"Discards 40 min of progress, ~12 credits lost."* Approved from the Android companion. |
| 1:25–1:45 | **Injection catch** | Agent reads a log with a hidden "delete workspace" instruction. Scanner quarantines it; nothing runs. |
| 1:45–2:10 | **Escalation** | *"Train on the new data, then render, then export."* Low confidence → redacted → cloud plan. Ledger shows the reason and three redactions. |
| 2:10–2:25 | **Learning loop** | A similar phrasing is repeated and now answered on device. Local hit rate ticks up. |
| 2:25–2:45 | **Savings** | Dashboard: cloud calls avoided, latency saved, ₹/$ saved per user per month. Benchmark panel: local vs cloud. |
| 2:45–3:00 | **Close** | Architecture in one frame. Chrome + Android, Firebase AI Logic, App Check, Remote Config, Firestore, Auth. *"On-device first. Cloud when it counts."* |

## Recording checklist

- [ ] Chrome 139+ with the Gemini Nano flag enabled and the model already downloaded
- [ ] App Check debug token registered
- [ ] Mock backend seeded with a long log, an injected log and a black render
- [ ] Phone paired by scanning the QR code in the Approvals tab
- [ ] Ledger panel visible in every scene
- [ ] English voice-over or subtitles; uploaded publicly to YouTube
