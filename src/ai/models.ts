import { getGenerativeModel, InferenceMode, type GenerativeModel } from "firebase/ai";
import { ai, cfg, configured } from "../lib/firebase";
import { ledger, type Source, type Task } from "../lib/ledger";

export type RoutingMode = "private" | "balanced" | "max_quality";

const cache = new Map<string, GenerativeModel>();

function model(key: string, mode: (typeof InferenceMode)[keyof typeof InferenceMode], schema?: object): GenerativeModel {
  const k = `${key}:${mode}:${cfg("cloud_model")}:${schema ? JSON.stringify(schema) : "text"}`;
  let m = cache.get(k);
  if (!m) {
    m = getGenerativeModel(ai, {
      mode,
      onDeviceParams: {
        createOptions: { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] },
        ...(schema ? { promptOptions: { responseConstraint: schema } } : {}),
      },
      inCloudParams: {
        model: cfg("cloud_model"),
        generationConfig: schema
          ? { responseMimeType: "application/json", responseJsonSchema: schema as never, temperature: 0.1 }
          : { temperature: 0.3 },
      },
    });
    cache.set(k, m);
  }
  return m;
}

export const Models = {
  /** Device first, cloud fallback — short structured jobs. */
  preferDevice: (schema?: object) => model("dev", InferenceMode.PREFER_ON_DEVICE, schema),
  /** Never leaves the device — Private mode and benchmarks. */
  onlyDevice: (schema?: object) => model("only-dev", InferenceMode.ONLY_ON_DEVICE, schema),
  /** Cloud — planning, long context, escalations. */
  onlyCloud: (schema?: object) => model("cloud", InferenceMode.ONLY_IN_CLOUD, schema),
};

const visionCache = new Map<string, GenerativeModel>();

/** Text + image model. On device, Gemini Nano accepts JPEG/PNG images; the cloud handles anything else. */
export function visionModel(mode: RoutingMode): GenerativeModel {
  const im = mode === "private" ? InferenceMode.ONLY_ON_DEVICE : mode === "max_quality" ? InferenceMode.ONLY_IN_CLOUD : InferenceMode.PREFER_ON_DEVICE;
  const k = `${im}:${cfg("cloud_model")}`;
  let m = visionCache.get(k);
  if (!m) {
    m = getGenerativeModel(ai, {
      mode: im,
      onDeviceParams: {
        createOptions: {
          expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }],
          expectedOutputs: [{ type: "text", languages: ["en"] }],
        },
      },
      inCloudParams: { model: cfg("cloud_model"), generationConfig: { temperature: 0.3 } },
    });
    visionCache.set(k, m);
  }
  return m;
}

/** One multimodal call (text + one image), timed and tagged with where it ran. */
export async function generateWithImage(m: GenerativeModel, prompt: string, image: { mimeType: string; data: string }): Promise<CallResult> {
  if (!configured) throw new Error("Firebase is not configured");
  const t0 = performance.now();
  const res = await m.generateContent([prompt, { type: "inlineData", inlineData: image }]);
  const latencyMs = Math.round(performance.now() - t0);
  const source: Source = res.response.inferenceSource === "on_device" ? "on_device" : "in_cloud";
  return { text: res.response.text(), source, latencyMs };
}

export function modelFor(mode: RoutingMode, schema?: object) {
  if (mode === "private") return Models.onlyDevice(schema);
  if (mode === "max_quality") return Models.onlyCloud(schema);
  return Models.preferDevice(schema);
}

export interface CallResult {
  text: string;
  source: Source;
  latencyMs: number;
}

/** One Firebase AI Logic call, timed and tagged with where it actually ran. */
export async function generate(m: GenerativeModel, prompt: string): Promise<CallResult> {
  if (!configured) throw new Error("Firebase is not configured");
  const t0 = performance.now();
  const res = await m.generateContent(prompt);
  const latencyMs = Math.round(performance.now() - t0);
  const source: Source = res.response.inferenceSource === "on_device" ? "on_device" : "in_cloud";
  return { text: res.response.text(), source, latencyMs };
}

export function parseJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]) as T;
    } catch {
      return null;
    }
  }
}

export function record(
  task: Task,
  r: CallResult,
  reason: string,
  extra: { confidence?: number; redactions?: Record<string, number>; preview?: string } = {},
) {
  return ledger.record({
    task,
    source: r.source,
    reason,
    confidence: extra.confidence,
    redactions: extra.redactions ?? {},
    latencyMs: r.latencyMs,
    estCostUsd: r.source === "in_cloud" ? (cfg("cloud_cost_per_call") as number) : 0,
    preview: extra.preview ?? "",
  });
}

// ---------- On-device model readiness ----------

export type DeviceState = "checking" | "available" | "downloadable" | "downloading" | "unavailable" | "unsupported";

declare global {
  interface Window {
    LanguageModel?: { availability: (o?: object) => Promise<string> };
  }
}

export async function deviceAvailability(): Promise<DeviceState> {
  const LM = window.LanguageModel;
  if (!LM) return "unsupported";
  try {
    const a = await LM.availability({ expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] });
    if (a === "available" || a === "readily") return "available";
    if (a === "downloadable" || a === "after-download") return "downloadable";
    if (a === "downloading") return "downloading";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

export async function prepareDeviceModel(onProgress: (p: number) => void) {
  await Models.preferDevice().initializeDeviceModel(onProgress);
}
