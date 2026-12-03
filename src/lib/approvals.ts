import {
  collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch, type Unsubscribe,
} from "firebase/firestore";
import { configured, db } from "./firebase";

// Approvals live under pairs/{pairId}/approvals. The pair ID is a long random
// value held by the console and shared to a phone through a link or QR code,
// so any signed-in device holding the link can review the same queue.

export type ApprovalStatus = "pending" | "approved" | "rejected" | "done";

export interface Approval {
  id: string;
  intent: string;
  risk: string;
  preview: string;
  credits: number;
  input: string;
  command?: Record<string, unknown>;
  status: ApprovalStatus;
  decidedOn?: "console" | "phone";
  result?: string;
  createdAt?: { seconds: number };
}

const KEY = "inqora.pairId";

export function pairId(): string {
  const fromUrl = new URLSearchParams(location.search).get("pair");
  if (fromUrl && /^[A-Za-z0-9_-]{20,64}$/.test(fromUrl)) {
    try { localStorage.setItem(KEY, fromUrl); } catch { /* storage unavailable */ }
    return fromUrl;
  }
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) return stored;
  } catch { /* storage unavailable */ }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 28);
  try { localStorage.setItem(KEY, id); } catch { /* storage unavailable */ }
  return id;
}

const col = (pair: string) => collection(db, "pairs", pair, "approvals");

export async function createApproval(pair: string, a: Omit<Approval, "status">) {
  if (!configured) return;
  await setDoc(doc(col(pair), a.id), { ...a, status: "pending", createdAt: serverTimestamp() });
}

export async function decide(pair: string, ids: string[], status: "approved" | "rejected", on: "console" | "phone") {
  if (!configured || !ids.length) return;
  const b = writeBatch(db);
  ids.forEach((id) => b.update(doc(col(pair), id), { status, decidedOn: on, decidedAt: serverTimestamp() }));
  await b.commit();
}

export async function markDone(pair: string, id: string, result: string) {
  if (!configured) return;
  await updateDoc(doc(col(pair), id), { status: "done", result });
}

export function watchApprovals(pair: string, cb: (list: Approval[]) => void): Unsubscribe {
  if (!configured) return () => {};
  return onSnapshot(query(col(pair), orderBy("createdAt", "desc")), (snap) => {
    cb(snap.docs.map((d) => ({ ...(d.data() as Approval), id: d.id })));
  });
}

export function phoneLink(pair: string) {
  return `${location.origin}/approve?pair=${pair}`;
}
