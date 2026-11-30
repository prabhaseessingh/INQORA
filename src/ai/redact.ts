// Deterministic redaction that runs before anything leaves the device.
// Placeholders are restored locally in the cloud's answer.

export interface Redaction {
  text: string;
  map: Map<string, string>;
  counts: Record<string, number>;
}

const RULES: { kind: string; re: RegExp }[] = [
  { kind: "SECRET", re: /\b(?:sk|pk|rk|wb|ghp|gho|xox[abp])[-_][A-Za-z0-9_-]{8,}\b|\bAIza[0-9A-Za-z_-]{20,}\b|\b(?:api[_-]?key|token|secret)\s*[=:]\s*\S+/gi },
  { kind: "EMAIL", re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { kind: "URL", re: /\b(?:https?|s3|gs):\/\/[^\s"')]+/gi },
  { kind: "PATH", re: /(?:~|\/(?:home|Users|mnt|data|opt|var|srv|workspace))\/[^\s"')]+|[A-Za-z]:\\[^\s"')]+/g },
  { kind: "FILE", re: /\b[\w-]+\.(?:blend|usd|usda|fbx|obj|py|ipynb|yaml|yml|json|ckpt|pt|safetensors|exr|png|jpg|mp4|csv|parquet)\b/gi },
];

export function redact(input: string): Redaction {
  const map = new Map<string, string>();
  const counts: Record<string, number> = {};
  const seen = new Map<string, string>();
  let text = input;
  for (const { kind, re } of RULES) {
    text = text.replace(re, (m) => {
      if (/^‹[A-Z]+_\d+›$/.test(m)) return m;
      const existing = seen.get(m);
      if (existing) return existing;
      counts[kind] = (counts[kind] ?? 0) + 1;
      const ph = `‹${kind}_${counts[kind]}›`;
      map.set(ph, m);
      seen.set(m, ph);
      return ph;
    });
  }
  return { text, map, counts };
}

export function restore(text: string, map: Map<string, string>) {
  let out = text;
  map.forEach((orig, ph) => {
    out = out.split(ph).join(orig);
  });
  return out;
}

export function countOf(counts: Record<string, number>) {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}
