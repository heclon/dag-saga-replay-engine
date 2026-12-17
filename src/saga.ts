import { order, type Step } from './dag.ts';

export type Kind = 'started' | 'done' | 'failed' | 'undo_started' | 'undo_done';
export type Event = { seq: number; kind: Kind; step: string };
export type Handler = { run: (key: string) => void; undo: (key: string) => void };

/** Thrown by the engine itself to simulate the process dying. */
export class Crash extends Error {}

export type Options = { crashAfter?: number };

/**
 * Runs the steps in dependency order and appends every decision to `log`.
 * Called again with the same log after a crash, it continues where the log stops.
 * Handlers receive the step id as an idempotency key, so a step whose effect
 * happened before its `done` entry was written can safely run twice.
 */
export function runSaga(
  steps: Step[],
  handlers: Record<string, Handler>,
  log: Event[],
  opts: Options = {},
): Event[] {
  const plan = order(steps);
  let budget = opts.crashAfter ?? Infinity;
  const emit = (kind: Kind, step: string) => {
    if (budget-- <= 0) throw new Crash('simulated crash');
    log.push({ seq: log.length + 1, kind, step });
  };
  const has = (kind: Kind, step: string) => log.some((e) => e.kind === kind && e.step === step);

  const doneOrder = log.filter((e) => e.kind === 'done').map((e) => e.step);
  let failed = log.some((e) => e.kind === 'failed');

  if (!failed) {
    for (const id of plan) {
      if (doneOrder.includes(id)) continue;
      if (!has('started', id)) emit('started', id);
      try {
        handlers[id].run(id);
      } catch (err) {
        if (err instanceof Crash) throw err;
        emit('failed', id);
        failed = true;
        break;
      }
      emit('done', id);
      doneOrder.push(id);
    }
  }

  if (failed) {
    for (const id of [...doneOrder].reverse()) {
      if (has('undo_done', id)) continue;
      if (!has('undo_started', id)) emit('undo_started', id);
      handlers[id].undo(id);
      emit('undo_done', id);
    }
  }
  return log;
}
