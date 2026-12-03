import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAuth, signInAnonymously, onAuthStateChanged, type User } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";
import { getRemoteConfig, fetchAndActivate, getValue, type RemoteConfig } from "firebase/remote-config";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import { firebaseConfig, recaptchaSiteKey } from "../config";

// Firebase web config is public by design; access is protected by App Check,
// Authentication and Firestore security rules.

export const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export let app: FirebaseApp;
export let ai: AI;
export let db: Firestore;
export let rc: RemoteConfig;

export const DEFAULTS = {
  routing_mode: "balanced",
  routing_mode_locked: false,
  routing_threshold: 0.75,
  device_token_limit: 8000,
  fewshot_max_examples: 6,
  cloud_model: "gemini-3.5-flash-lite",
  approval_required_at: "high",
  long_job_hours: 2,
  credit_cap_session: 50,
  credit_warn_ratio: 0.8,
  cloud_cost_per_call: 0.0004,
  usd_to_inr: 84,
  injection_scan_enabled: true,
  regional_languages_enabled: JSON.stringify(["hi", "pa"]),
  gpu_price_table: JSON.stringify({ T4: 1, L4: 2, A10G: 3, A100: 8, H100: 14 }),
  risk_policy: JSON.stringify({
    show_usage: "low", estimate_cost: "low", explain_log: "low", list_workspaces: "low",
    render: "medium", export: "medium", train: "medium", start_job: "medium",
    handoff: "medium", stop_job: "high", delete_files: "high", delete_workspace: "high",
  }),
};

if (configured) {
  app = initializeApp(firebaseConfig);

  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  if (recaptchaSiteKey) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  ai = getAI(app, { backend: new GoogleAIBackend() });
  db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  rc = getRemoteConfig(app);
  rc.settings.minimumFetchIntervalMillis = 60_000;
  rc.defaultConfig = DEFAULTS as unknown as Record<string, string | number | boolean>;
}

export async function loadRemoteConfig() {
  if (!configured) return;
  try {
    await fetchAndActivate(rc);
  } catch {
    /* defaults stay active */
  }
}

export function cfg<K extends keyof typeof DEFAULTS>(key: K): (typeof DEFAULTS)[K] {
  if (!configured) return DEFAULTS[key];
  const v = getValue(rc, key);
  const d = DEFAULTS[key];
  if (typeof d === "number") return v.asNumber() as never;
  if (typeof d === "boolean") return v.asBoolean() as never;
  return (v.asString() || d) as never;
}

export function cfgJson<T>(key: "gpu_price_table" | "risk_policy"): T {
  try {
    return JSON.parse(cfg(key) as string) as T;
  } catch {
    return JSON.parse(DEFAULTS[key]) as T;
  }
}

export function ensureUser(): Promise<User | null> {
  if (!configured) return Promise.resolve(null);
  const auth = getAuth(app);
  return new Promise((resolve) => {
    const off = onAuthStateChanged(auth, async (u) => {
      if (u) {
        off();
        resolve(u);
      } else {
        try {
          await signInAnonymously(auth);
        } catch {
          off();
          resolve(null);
        }
      }
    });
  });
}
