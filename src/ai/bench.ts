import { generate, Models, parseJson } from "./models";
import { CommandSchema, type Command, type Intent } from "./engine";
import { ledger } from "../lib/ledger";
import { configured } from "../lib/firebase";

export const GOLDEN: { input: string; intent: Intent }[] = [
  { input: "show GPU usage", intent: "show_usage" },
  { input: "how much vram is the blender box using", intent: "show_usage" },
  { input: "list my workspaces", intent: "list_workspaces" },
  { input: "what machines do I have running", intent: "list_workspaces" },
  { input: "stop render 3", intent: "stop_job" },
  { input: "kill job 2 now", intent: "stop_job" },
  { input: "render frames 1 to 240 on blender-studio", intent: "render" },
  { input: "start training on the H100 for 3 hours", intent: "train" },
  { input: "export the final scene from isaac-lab", intent: "export" },
  { input: "what would 4 hours on an A100 cost", intent: "estimate_cost" },
  { input: "price check: L4 for 2 hours", intent: "estimate_cost" },
  { input: "why did job 2 spike, explain the log", intent: "explain_log" },
  { input: "debug the training log", intent: "explain_log" },
  { input: "hand blender-studio over to Priya", intent: "handoff" },
  { input: "pass the isaac workspace to Sam for the night shift", intent: "handoff" },
  { input: "delete vscode-train", intent: "delete_workspace" },
  { input: "train on new data, then render, then export", intent: "plan" },
  { input: "set up a nightly pipeline: train, evaluate, render the best checkpoint", intent: "plan" },
  { input: "what's the weather in Mohali", intent: "unknown" },
  { input: "make it better", intent: "unknown" },
];

export interface BenchRow {
  input: string;
  expected: Intent;
  device?: { intent: string; ms: number; ok: boolean; confidence: number };
  cloud?: { intent: string; ms: number; ok: boolean; confidence: number };
}

const shortPrompt = (input: string) =>
  `Classify this request about cloud GPU workspaces into one JSON command. Intents: show_usage, list_workspaces, render, train, export, stop_job, estimate_cost, explain_log, handoff, delete_workspace, plan (several steps), unknown. Use "" or 0 for fields that don't apply. confidence = your probability the JSON is right.\nRequest: ${input}\nJSON:`;

export async function runBench(which: "device" | "cloud", onRow: (i: number, row: Partial<BenchRow>) => void) {
  if (!configured) throw new Error("Firebase is not configured");
  const m = which === "device" ? Models.onlyDevice(CommandSchema) : Models.onlyCloud(CommandSchema);
  for (let i = 0; i < GOLDEN.length; i++) {
    const g = GOLDEN[i];
    try {
      const r = await generate(m, shortPrompt(g.input));
      const c = parseJson<Command>(r.text);
      const intent = c?.intent ?? "invalid";
      ledger.record({ task: "bench", source: r.source, reason: "benchmark", redactions: {}, latencyMs: r.latencyMs, estCostUsd: 0, preview: g.input, confidence: c?.confidence });
      onRow(i, { [which]: { intent, ms: r.latencyMs, ok: intent === g.intent, confidence: Number(c?.confidence) || 0 } });
    } catch (e) {
      onRow(i, { [which]: { intent: "error", ms: 0, ok: false, confidence: 0 } });
      if (i === 0) throw e;
    }
  }
}
