// Offline command queue. When the network is down (or offline is simulated
// from the Policy tab), commands are stored on this device and replayed in
// order when the connection returns. Each one passes the safety gate again
// when it runs.

type Listener = () => void;

const KEY = "inqora.offlineQueue";

export interface Queued {
  id: string;
  input: string;
  at: number;
}

class OfflineQueue {
  simulated = false;
  private listeners = new Set<Listener>();
  items: Queued[] = [];

  constructor() {
    try {
      this.items = JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      this.items = [];
    }
    window.addEventListener("online", () => this.emit());
    window.addEventListener("offline", () => this.emit());
  }

  get offline() {
    return this.simulated || !navigator.onLine;
  }

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  snapshot = () => `${this.offline}:${this.items.length}`;

  private save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.items));
    } catch {
      /* storage unavailable */
    }
    this.emit();
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }

  setSimulated(v: boolean) {
    this.simulated = v;
    this.emit();
  }

  add(input: string): Queued {
    const q = { id: crypto.randomUUID(), input, at: Date.now() };
    this.items = [...this.items, q];
    this.save();
    return q;
  }

  /** Remove and return everything queued, oldest first. */
  drain(): Queued[] {
    const out = this.items;
    this.items = [];
    this.save();
    return out;
  }
}

export const offlineQueue = new OfflineQueue();
