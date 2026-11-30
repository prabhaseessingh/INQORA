# GPU backends

Infinity Copilot controls GPU workspaces through one adapter interface. The app ships with a **free mock backend**, so it is fully usable without any paid service.

## Interface

```ts
export type GpuType = "T4" | "L4" | "A10G" | "A100" | "H100";

export interface Workspace {
  id: string;
  app: "blender" | "isaac-sim" | "vscode" | "jupyter" | string;
  gpu: GpuType;
  status: "starting" | "running" | "idle" | "stopped";
}

export interface Job {
  id: string;
  workspaceId: string;
  kind: "render" | "train" | "export" | "custom";
  progress: number;          // 0–1
  startedAt: number;
  estHours: number;
}

export interface GpuBackend {
  readonly name: string;
  listWorkspaces(): Promise<Workspace[]>;
  usage(workspaceId: string): Promise<{ gpuUtil: number; vramGb: number; creditsUsed: number }>;
  startJob(workspaceId: string, spec: Omit<Job, "id" | "progress" | "startedAt">): Promise<Job>;
  stopJob(jobId: string): Promise<void>;
  logs(jobId: string, opts?: { tail?: number }): Promise<string>;
  screenshot(workspaceId: string): Promise<Blob>;    // PNG
  handoff(workspaceId: string, toUser: string): Promise<void>;
}
```

## Adapters

| Adapter | Status | Notes |
| --- | --- | --- |
| `mock` | Default | Simulated workspaces, jobs, logs (including injected malicious lines for testing) and usage. Free. |
| `infinity` | Planned | Waiting for ProjectX's public developer API, which is listed as coming soon |
| `colab` | Planned | Via a notebook-side helper |
| `runpod` | Planned | Via RunPod's REST API with the user's own key, stored only in the browser |

Select a backend with `VITE_GPU_BACKEND`.

## The mock backend

The mock exists so that every demo path can be shown honestly:

- Jobs progress in real time and consume simulated credits from `gpu_price_table`.
- `logs()` can return long logs (to force cloud routing) and logs with planted injection attempts (to show the scanner).
- `screenshot()` returns sample renders, including a black frame for the "why is this render black?" demo.

## Adding an adapter

1. Implement `GpuBackend` in `src/backends/<name>.ts`.
2. Register it in `src/backends/index.ts`.
3. Never store provider keys in Firestore; keep them in browser storage and send them only to the provider.
