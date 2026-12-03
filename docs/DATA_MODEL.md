# Data model

Cloud Firestore. Everything user-specific lives under `users/{uid}`.

```
users/{uid}
├── sessions/{sessionId}
│   ├── ledger/{entryId}
│   └── commands/{commandId}
├── handoffs/{handoffId}
├── queue/{commandId}
└── approvals/{approvalId}
examples/{exampleId}            # redacted few-shot examples, shared
pairs/{pairId}/approvals/{id}   # approval queue shared by a console and its paired phones
```

## Collections

### `users/{uid}/sessions/{sessionId}`
| Field | Type | Notes |
| --- | --- | --- |
| `startedAt` | timestamp | |
| `backend` | string | `mock`, `infinity`, `colab`, `runpod` |
| `routingMode` | string | |
| `creditsUsed` | number | |
| `cloudCallsAvoided` | number | Rolled up for the dashboard |

### `…/ledger/{entryId}`
| Field | Type | Notes |
| --- | --- | --- |
| `at` | timestamp | |
| `task` | string | `parse`, `redact`, `risk`, `preview`, `scan`, `plan`, `log` |
| `source` | string | `on_device`, `in_cloud` or `local_rules`, from `response.inferenceSource` |
| `reason` | string | `confident`, `low_confidence`, `long_context`, … |
| `confidence` | number | Router confidence, if any |
| `redactions` | map | Counts per category, never the original values |
| `latencyMs` | number | |
| `estCostUsd` | number | 0 for on-device |

### `…/commands/{commandId}`
`intent`, `args`, `risk`, `preview`, `estCredits`, `status` (`queued`, `awaiting_approval`, `running`, `done`, `rejected`, `failed`), `approvedBy`, `result`.

### `pairs/{pairId}/approvals/{id}`
`intent`, `risk`, `preview`, `credits`, `input`, `status` (`pending`, `approved`, `rejected`, `done`), `decidedOn` (`console`, `phone`), `decidedAt`, `result`, `createdAt`. The pair ID is a 28-character random value shared only through the console's QR code or link.

### `users/{uid}/queue/{commandId}`
Offline commands, written while offline and drained when connectivity returns.

### `users/{uid}/handoffs/{handoffId}`
`summary`, `openJobs`, `lastCommands`, `createdAt`, `source`.

### `examples/{exampleId}`
| Field | Type | Notes |
| --- | --- | --- |
| `input` | string | **Redacted** request text |
| `parse` | map | Cloud parse |
| `devicePrediction` | map | What Nano answered |
| `keywords` | array | For local similarity lookup |
| `createdBy` | string | uid |

## Security rules

The deployed rules are in [`firestore.rules`](../firestore.rules). In short: user documents are owner-only; `examples/` is create-only with size limits; approval queues accept only status changes and only from signed-in devices holding the pair ID.
