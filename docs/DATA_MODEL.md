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

### `users/{uid}/approvals/{approvalId}`
`commandId`, `preview`, `risk`, `estCredits`, `createdAt`, `decision` (`pending`, `approved`, `rejected`), `decidedAt`, `decidedOn` (`web`, `android`).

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

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {

    function signedIn() { return request.auth != null; }
    function owner(uid) { return signedIn() && request.auth.uid == uid; }

    match /users/{uid}/{document=**} {
      allow read, write: if owner(uid);
    }

    match /examples/{id} {
      allow read: if signedIn();
      allow create: if signedIn()
        && request.resource.data.createdBy == request.auth.uid
        && request.resource.data.input.size() < 2000;
      allow update, delete: if false;
    }
  }
}
```
