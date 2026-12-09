# Load and burst test

**Development stack, not staging.** One machine runs the database, the scheduler, the workers and
the dashboard reads, so these figures show how the code behaves under the planned load on a
single host. They are not evidence that the deployed service meets its targets.

Run on 2026-12-09 with `pnpm load:test`.

## Setup

- Planned scale: 10000 accounts, one scheduled agent each; all 10000 come due in the same minute
  (the planning burst is a tenth of 100,000 daily runs in one minute).
- Workers: 30 job queue clients on one shared pool, each handling one run at a time.
- The model call of a run is replaced by a wait of 1000 ms; everything else is the real path:
  the scheduler loop (15 s interval), run creation, the job queue, claiming the run and its
  completion write.
- Dashboard reads: 1000 accounts read their dashboard at once through the dashboard module,
  on a pool of 15 connections. This measures the data read, not the browser, network or rendering.
- Host: 24 logical CPUs, 16 GiB memory, Node v24.16.0, Postgres 18 in a container.
- Seeding 10000 accounts took 23.43 s.

## Figures against targets

| Target                                                                | Figure                                          | Result  |
| --------------------------------------------------------------------- | ----------------------------------------------- | ------- |
| At least 99% of scheduled runs start within 60 s of due time          | 0.0% (0 of 10000)                               | NOT MET |
| Dashboard content within 2 s, 95th percentile, 1,000 concurrent users | 2.77 s after the burst; 4.87 s during the burst | NOT MET |
| Both targets hold at the planned scale                                | punctuality NOT MET, dashboard NOT MET          | NOT MET |

## Claim lag (due time to the run being claimed by a worker)

| Figure                                                   | Seconds |
| -------------------------------------------------------- | ------- |
| Median                                                   | 146.71  |
| 95th percentile                                          | 204.84  |
| 99th percentile                                          | 209.97  |
| Longest                                                  | 211.24  |
| Median, due time to run created by the scheduler         | 79.37   |
| 95th percentile, run created to run claimed (queue wait) | 125.48  |

Runs never started: 0. Final states: completed 10000.
Burst finished: yes, 216.19 s after the due time.
Throughput: 47.3 runs started per second over the burst (planning figure at the peak: about 170 per second).
Scheduler errors during the test: 0.

## Findings

- Before and after (the script and scale are unchanged between the three runs):

  | Figure                                  | Commit 8ee4750 | After batching (fd67819) | After stored next due time |
  | --------------------------------------- | -------------- | ------------------------ | -------------------------- |
  | Punctuality within 60 s                 | 0.0%           | 0.0%                     | 0.0%                       |
  | Median, due time to run created         | 181.79 s       | 131.19 s                 | 79.37 s                    |
  | Median claim lag                        | 516.16 s       | 197.10 s                 | 146.71 s                   |
  | Runs started per second                 | 11.8           | 38.3                     | 47.3                       |
  | Burst finished after                    | 853.79 s       | 266.41 s                 | 216.19 s                   |
  | Dashboard p95 during the burst          | 1.86 s         | 4.86 s                   | 4.87 s                     |
  | Dashboard failed reads during the burst | not recorded   | 340 of 1000              | 337 of 1000                |

- Target still not met. The scheduler now finds the due agents through an index on the stored next due time, so the 130 s sweep of all 10000 scheduled agents is gone. The first run appears at about +75 s, so even the first run is later than 60 s. The 10000 runs are created in one transaction per account (each account has one agent, so no batch holds more than one), 8 accounts at a time on a scheduler pool of 10 connections, while 1000 dashboard reads and 30 workers use the same database host. The measured limit is run creation at about 80 per second on this host; which of the connection cap and the shared host is the larger part was not isolated, and nothing was tuned to find out.
- Dashboard p95 during the burst stays at 4.87 s with 337 of 1000 reads failed: the burst still loads the one database host while the reads run. The target was met only in the first run, when the burst was slower.
- A failed target is reported as it is; nothing was tuned to pass.

## Dashboard latency

| When             | Users | Failed | Median (s) | 95th percentile (s) | Longest (s) |
| ---------------- | ----- | ------ | ---------- | ------------------- | ----------- |
| during the burst | 1000  | 337    | 2.71       | 4.87                | 5.09        |
| after the burst  | 1000  | 0      | 1.54       | 2.77                | 2.90        |

## Timeline (seconds after the due time)

- +10s no runs yet
- +20s no runs yet
- +30s no runs yet
- +40s no runs yet
- +50s no runs yet
- +60s no runs yet
- +70s no runs yet
- +80s queued 16, running 40
- +95s completed 984, queued 4, running 81
- +105s completed 1762, queued 1, running 77
- +116s completed 2514, queued 9, running 85
- +126s completed 3291, queued 8, running 74
- +136s completed 4064, queued 4, running 79
- +146s completed 4854, queued 5, running 73
- +156s completed 5635, queued 3, running 75
- +166s completed 6403, queued 4, running 72
- +176s completed 7172, queued 1, running 79
- +186s completed 7947, queued 5, running 77
- +196s completed 8729, queued 2, running 87
- +206s completed 9521, queued 5, running 82
- +216s completed 10000
