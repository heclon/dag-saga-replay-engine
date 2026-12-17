# DAG Saga Replay Engine

A workflow engine for long running business processes made of steps with dependencies and undo actions. It keeps an append only log, recovers after a crash by replaying it, and can run a recorded workflow again under different rules. All workflows and data are made up.

**Status: early scaffold.** The deterministic step ordering, the saga runner with undo actions, crash recovery from the log and the first tests exist.

## The hard part

The process can die at any point, including between a step's effect and the entry that records it. After a restart the engine must finish the workflow with every effect applied once and the same final log as a run that never crashed.

## Planned scale

10,000 workflows of 50 steps each, with 200 running at the same time, and at least 20,000 log entries per second on one core. TypeScript on Node with no database server.

## Milestones

| # | Milestone | Hours (estimate) |
|---|---|---|
| 1 | Step ordering, saga runner and log | 3 |
| 2 | Retries with logical time and timeouts | 4 |
| 3 | Parallel steps and limits on concurrency | 5 |
| 4 | Durable log file with batched fsync and recovery | 5 |
| 5 | Crash tests at every log position | 4 |
| 6 | Replay tool that runs a log under different policies | 5 |
| 7 | Comparison report and benchmarks | 3 |
| 8 | Small status page and tests | 2 |

## Done when

- A crash at every log position of 1,000 generated workflows recovers to the same final log.
- No effect is applied twice, checked with idempotency keys.
- Replaying a log twice under the same policy gives byte identical output.
- The engine reaches 20,000 log entries per second on one core.

## Run

```
npm test
```
