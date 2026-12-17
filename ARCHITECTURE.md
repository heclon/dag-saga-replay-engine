# Architecture

Planned design. `src/dag.ts` and `src/saga.ts` exist today.

```
workflow definition (DAG of steps with undo actions)
        |
        v
engine -> append only log (batched fsync) -> recovery: replay the log, continue
        |                                    |
        v                                    v
   step handlers (idempotency key)     replay tool: same log, different policy, diff of outcomes
```

- The log is the only source of truth. A step counts as started or done only when its entry is on disk.
- Ordering is deterministic: ties are broken by step id, and time comes from a logical clock, never from the wall clock.
- Handlers receive an idempotency key, so a step whose effect happened before its `done` entry can run again safely.
- A failed step triggers undo actions in reverse completion order.
- A separate and simpler model of the workflow checks the engine.
