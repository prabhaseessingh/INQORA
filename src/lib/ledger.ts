import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { configured, db } from "./firebase";

export type Source = "on_device" | "in_cloud" | "local_rules";
export type Task = "parse" | "redact" | "risk" | "preview" | "scan" | "plan" | "log" | "answer" | "bench" | "vision";

export interface LedgerEntry {
  id: string;
  at: number;
  task: Task;
  source: Source;
  reason: string;
  confidence?: number;
  redactions: Record<string, number>;
  latencyMs: number;
  estCostUsd: number;
  preview: string;
}

type Listener = () => void;

class Ledger {
  entries: LedgerEntry[] = [];
  uid: string | null = null;
  sessionId = `s-${Date.now().toString(36)}`;
  private listeners = new Set<Listener>();

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  snapshot = () => this.entries;

  record(e: Omit<LedgerEntry, "id" | "at">) {
    const entry: LedgerEntry = { ...e, id: crypto.randomUUID(), at: Date.now() };
    this.entries = [entry, ...this.entries].slice(0, 300);
    this.listeners.forEach((l) => l());
    if (configured && this.uid) {
      try {
        const doc = Object.fromEntries(Object.entries({ ...entry, preview: entry.preview.slice(0, 160) }).filter(([, v]) => v !== undefined));
        addDoc(collection(db, "users", this.uid, "sessions", this.sessionId, "ledger"), { ...doc, at: serverTimestamp() }).catch(() => {});
      } catch {
        /* the ledger must never break a request */
      }
    }
    return entry;
  }

  stats() {
    const models = this.entries.filter((e) => e.source !== "local_rules" && e.task !== "bench");
    const device = models.filter((e) => e.source === "on_device");
    const cloud = models.filter((e) => e.source === "in_cloud");
    const med = (xs: number[]) => {
      if (!xs.length) return 0;
      const s = [...xs].sort((a, b) => a - b);
      return s[Math.floor(s.length / 2)];
    };
    const redactions = this.entries.reduce((n, e) => n + Object.values(e.redactions).reduce((a, b) => a + b, 0), 0);
    const parses = this.entries.filter((e) => e.task === "parse");
    const localParses = parses.filter((e) => e.source === "on_device" && e.reason === "confident");
    return {
      total: models.length,
      device: device.length,
      cloud: cloud.length,
      deviceMedianMs: med(device.map((e) => e.latencyMs)),
      cloudMedianMs: med(cloud.map((e) => e.latencyMs)),
      cloudSpendUsd: cloud.reduce((n, e) => n + e.estCostUsd, 0),
      redactions,
      localHitRate: parses.length ? localParses.length / parses.length : 0,
      parses: parses.length,
    };
  }
}

export const ledger = new Ledger();
