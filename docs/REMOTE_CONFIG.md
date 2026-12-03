# Remote Config

Every threshold, policy and price is live-tunable without a redeploy.

## Parameters

| Key | Type | Default | Purpose |
| --- | --- | --- | --- |
| `routing_mode` | string | `balanced` | `private`, `balanced` or `max_quality` |
| `routing_mode_locked` | boolean | `false` | Stops users from changing the mode |
| `routing_threshold` | number | `0.75` | Minimum on-device confidence before escalating |
| `device_token_limit` | number | `8000` | Inputs above this go to the cloud (on-device maximum is about 9,216) |
| `fewshot_max_examples` | number | `6` | Examples packed into each router prompt |
| `cloud_model` | string | *(SDK default)* | Overrides the cloud fallback model |
| `risk_policy` | JSON | see below | Risk level per action |
| `approval_required_at` | string | `high` | Lowest risk level that needs approval |
| `long_job_hours` | number | `2` | Jobs longer than this count as high risk |
| `gpu_price_table` | JSON | see below | Credits per hour per GPU type |
| `credit_cap_session` | number | `50` | Per-session cap |
| `credit_warn_ratio` | number | `0.8` | Warn at this share of the cap |
| `cloud_cost_per_call` | number | `0.0004` | USD, for the savings dashboard |
| `usd_to_inr` | number | `84` | Currency display |
| `injection_scan_enabled` | boolean | `true` | Scan untrusted content |
| `regional_languages_enabled` | JSON | `["hi","pa"]` | Languages detected on device and routed to the cloud |
| `education_mode` | boolean | `false` | Applies classroom presets |

`gpu_price_table` and `cloud_cost_per_call` defaults are placeholders for the mock backend. Set them to your provider's real prices.

### `risk_policy` default

```json
{
  "show_usage": "low",
  "estimate_cost": "low",
  "explain_log": "low",
  "render": "medium",
  "export": "medium",
  "train": "medium",
  "start_job": "medium",
  "stop_job": "high",
  "delete_files": "high",
  "delete_workspace": "high"
}
```

### `gpu_price_table` default

```json
{ "T4": 1, "L4": 2, "A10G": 3, "A100": 8, "H100": 14 }
```

## Conditions and presets

| Condition | Overrides |
| --- | --- |
| `org == "classroom"` | `education_mode=true`, `routing_mode=private`, `routing_mode_locked=true`, `credit_cap_session=10`, `approval_required_at=medium` |
| `org == "regulated"` | `routing_mode=private`, `routing_mode_locked=true` |
| `auth.anonymous == true` | `credit_cap_session=10` |

## Reading config in the app

```ts
import { getRemoteConfig, fetchAndActivate, getValue } from "firebase/remote-config";

const rc = getRemoteConfig(app);
rc.settings.minimumFetchIntervalMillis = 60_000;
rc.defaultConfig = defaults; // same values as the table above
await fetchAndActivate(rc);

export const routingThreshold = () => getValue(rc, "routing_threshold").asNumber();
```
