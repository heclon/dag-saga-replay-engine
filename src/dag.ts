export type Step = { id: string; deps: string[] };

/** Deterministic topological order. Ties are broken by step id. */
export function order(steps: Step[]): string[] {
  const ids = new Set(steps.map((s) => s.id));
  if (ids.size !== steps.length) throw new Error('duplicate step id');
  const indegree = new Map<string, number>();
  const next = new Map<string, string[]>();
  for (const s of steps) {
    indegree.set(s.id, s.deps.length);
    next.set(s.id, []);
  }
  for (const s of steps) {
    for (const d of s.deps) {
      if (!ids.has(d)) throw new Error(`unknown dependency ${d} of ${s.id}`);
      next.get(d)!.push(s.id);
    }
  }
  const ready = [...indegree].filter(([, n]) => n === 0).map(([id]) => id).sort();
  const result: string[] = [];
  while (ready.length > 0) {
    const id = ready.shift()!;
    result.push(id);
    for (const n of next.get(id)!) {
      const left = indegree.get(n)! - 1;
      indegree.set(n, left);
      if (left === 0) {
        ready.push(n);
        ready.sort();
      }
    }
  }
  if (result.length !== steps.length) throw new Error('cycle in steps');
  return result;
}
