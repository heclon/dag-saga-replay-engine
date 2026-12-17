import test from 'node:test';
import assert from 'node:assert/strict';
import { order, type Step } from '../src/dag.ts';
import { runSaga, Crash, type Event, type Handler } from '../src/saga.ts';

const steps: Step[] = [
  { id: 'a', deps: [] },
  { id: 'b', deps: ['a'] },
  { id: 'c', deps: ['a'] },
  { id: 'd', deps: ['b', 'c'] },
  { id: 'e', deps: ['d'] },
  { id: 'f', deps: ['e'] },
];

function handlers(effects: Set<string>, failOn?: string): Record<string, Handler> {
  const h: Record<string, Handler> = {};
  for (const s of steps) {
    h[s.id] = {
      run: (key) => {
        if (key === failOn) throw new Error('step failed');
        effects.add(`run:${key}`);
      },
      undo: (key) => effects.add(`undo:${key}`),
    };
  }
  return h;
}

test('order is deterministic and respects dependencies', () => {
  assert.deepEqual(order(steps), ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepEqual(order([...steps].reverse()), ['a', 'b', 'c', 'd', 'e', 'f']);
});

test('order rejects cycles and unknown dependencies', () => {
  assert.throws(() => order([{ id: 'x', deps: ['y'] }, { id: 'y', deps: ['x'] }]), /cycle/);
  assert.throws(() => order([{ id: 'x', deps: ['nope'] }]), /unknown/);
});

test('a failing step undoes the finished steps in reverse order', () => {
  const log = runSaga(steps, handlers(new Set(), 'e'), []);
  const undone = log.filter((e) => e.kind === 'undo_done').map((e) => e.step);
  assert.deepEqual(undone, ['d', 'c', 'b', 'a']);
  assert.equal(log.at(-1)!.kind, 'undo_done');
});

for (const failOn of [undefined, 'e']) {
  test(`a crash at every point of the log recovers to the same result (fail on ${failOn})`, () => {
    const expectedEffects = new Set<string>();
    const expected = runSaga(steps, handlers(expectedEffects, failOn), []);
    for (let k = 0; k < expected.length; k++) {
      const effects = new Set<string>();
      const log: Event[] = [];
      assert.throws(() => runSaga(steps, handlers(effects, failOn), log, { crashAfter: k }), Crash);
      assert.equal(log.length, k);
      runSaga(steps, handlers(effects, failOn), log);
      assert.deepEqual(log, expected, `crash after ${k} events`);
      assert.deepEqual([...effects].sort(), [...expectedEffects].sort());
    }
  });
}
