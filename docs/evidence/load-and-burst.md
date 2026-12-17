# Load and burst test

**Development stack, not staging.** One machine runs the database, the scheduler, the workers and
the dashboard reads, so these figures show how the code behaves under the planned load on a
single host. They are not evidence that the deployed service meets its targets.

Run on 2026-12-17 with `pnpm load:test`. This file is generated and rewritten by every run;
the interpretation of the figures is in [load-and-burst-analysis.md](load-and-burst-analysis.md).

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
- Seeding 10000 accounts took 26.89 s.

## Figures against targets

| Target                                                                                                                                                               | Figure                                          | Result  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------- |
| At least 99% of scheduled runs start within 60 s of due time, at up to 4800 runs a minute per worker process (the 10000-run burst needs at least 3 worker processes) | 17.2% (1715 of 10000, one worker process)       | NOT MET |
| Dashboard content within 2 s, 95th percentile, 1,000 concurrent users                                                                                                | 1.66 s after the burst; 4.77 s during the burst | NOT MET |
| Both targets hold at the planned scale                                                                                                                               | punctuality NOT MET, dashboard NOT MET          | NOT MET |

## Claim lag (due time to the run being claimed by a worker)

| Figure                                                   | Seconds |
| -------------------------------------------------------- | ------- |
| Median                                                   | 92.27   |
| 95th percentile                                          | 137.14  |
| 99th percentile                                          | 141.13  |
| Longest                                                  | 142.10  |
| Median, due time to run created by the scheduler         | 41.30   |
| 95th percentile, run created to run claimed (queue wait) | 95.84   |

Runs never started: 0. Final states: completed 10000.
Burst finished: yes, 145.61 s after the due time.
Throughput: 70.4 runs started per second over the burst (planning figure at the peak: about 170 per second).
Scheduler errors during the test: 0.

## Findings

- Measured: the median run was created 41.30 s after its due time, before any worker could claim it.
- Measured: 2.35 runs per second per worker, for runs of 1000 ms.
- A failed target is reported as it is. What the figures mean is in [load-and-burst-analysis.md](load-and-burst-analysis.md).

## Dashboard latency

| When             | Users | Failed | Median (s) | 95th percentile (s) | Longest (s) |
| ---------------- | ----- | ------ | ---------- | ------------------- | ----------- |
| during the burst | 1000  | 0      | 2.54       | 4.77                | 4.99        |
| after the burst  | 1000  | 0      | 0.89       | 1.66                | 1.75        |

## Timeline (seconds after the due time)

- +10s no runs yet
- +20s no runs yet
- +30s no runs yet
- +40s no runs yet
- +50s completed 768, queued 4, running 109
- +65s completed 2142, queued 5, running 106
- +75s completed 3167, queued 6, running 106
- +85s completed 4198, queued 1, running 105
- +95s completed 5206, queued 8, running 95
- +105s completed 6194, queued 8, running 98
- +115s completed 7199, queued 7, running 106
- +126s completed 8212, queued 2, running 107
- +136s completed 9236, queued 3, running 106
- +146s completed 10000
