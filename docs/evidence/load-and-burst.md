# Load and burst test

**Development stack, not staging.** One machine runs the database, the scheduler, the workers and
the dashboard reads, so these figures show how the code behaves under the planned load on a
single host. They are not evidence that the deployed service meets its targets.

Run on 2026-12-09 with `pnpm load:test`.

## Setup

- Planned scale: 10000 accounts, one scheduled agent each; all 10000 come due in the same minute
  (the planning burst is a tenth of 100,000 daily runs in one minute).
- Workers: 30 job queue clients on one shared pool, each taking up to 25 runs at once.
- The model call of a run is replaced by a wait of 1000 ms; everything else is the real path:
  the scheduler loop (15 s interval), run creation, the job queue, claiming the run and its
  completion write.
- Dashboard reads: 1000 accounts read their dashboard at once through the dashboard module,
  on a pool of 15 connections. This measures the data read, not the browser, network or rendering.
- Host: 24 logical CPUs, 16 GiB memory, Node v24.16.0, Postgres 18 in a container.
- Seeding 10000 accounts took 23.83 s.

## Figures against targets

| Target                                                                | Figure                                          | Result  |
| --------------------------------------------------------------------- | ----------------------------------------------- | ------- |
| At least 99% of scheduled runs start within 60 s of due time          | 0.0% (0 of 10000)                               | NOT MET |
| Dashboard content within 2 s, 95th percentile, 1,000 concurrent users | 2.75 s after the burst; 4.86 s during the burst | NOT MET |
| Both targets hold at the planned scale                                | punctuality NOT MET, dashboard NOT MET          | NOT MET |

## Claim lag (due time to the run being claimed by a worker)

| Figure                                                   | Seconds |
| -------------------------------------------------------- | ------- |
| Median                                                   | 197.10  |
| 95th percentile                                          | 254.42  |
| 99th percentile                                          | 259.55  |
| Longest                                                  | 260.80  |
| Median, due time to run created by the scheduler         | 131.19  |
| 95th percentile, run created to run claimed (queue wait) | 123.23  |

Runs never started: 0. Final states: completed 10000.
Burst finished: yes, 266.41 s after the due time.
Throughput: 38.3 runs started per second over the burst (planning figure at the peak: about 170 per second).
Scheduler errors during the test: 0.

## Findings

- Before this run (commit 8ee4750): median creation lag 181.79 s, median claim lag 516.16 s, 11.8 starts per second, burst finished after 853.79 s. The scheduler created runs one agent at a time and each worker took one run at a time. Now the scheduler claims the agents of an account in one transaction, works 8 accounts at once, and each worker client takes up to 25 runs at once.
- Target still not met. Measured limit: no run exists until +141 s. The scheduler tick in flight when the burst minute arrives opens one transaction for each of the 10000 scheduled agents, due or not (the worker role cannot read the account time zone, so due times cannot be found before the transaction), and finishes after about 130 s; only the next tick finds the due agents. Once runs exist, 10000 runs complete in about 125 s (about 80 per second, 75 to 85 running at once).
- Dashboard p95 during the burst rose from 1.86 s to 4.86 s with 340 of 1000 reads failed, because the burst now loads the one database host about three times harder per second; this target was met before only because the burst was slower.
- A failed target is reported as it is; nothing was tuned to pass.

## Dashboard latency

| When             | Users | Failed | Median (s) | 95th percentile (s) | Longest (s) |
| ---------------- | ----- | ------ | ---------- | ------------------- | ----------- |
| during the burst | 1000  | 340    | 2.66       | 4.86                | 5.12        |
| after the burst  | 1000  | 0      | 1.49       | 2.75                | 2.86        |

## Timeline (seconds after the due time)

- +10s no runs yet
- +20s no runs yet
- +30s no runs yet
- +40s no runs yet
- +50s no runs yet
- +60s no runs yet
- +70s no runs yet
- +80s no runs yet
- +90s no runs yet
- +100s no runs yet
- +110s no runs yet
- +120s no runs yet
- +130s no runs yet
- +141s completed 630, queued 3, running 79
- +156s completed 1647, queued 3, running 75
- +166s completed 2438, queued 1, running 83
- +176s completed 3237, queued 4, running 82
- +186s completed 4025, queued 1, running 85
- +196s completed 4826, queued 3, running 81
- +206s completed 5630, queued 5, running 79
- +216s completed 6414, queued 7, running 77
- +226s completed 7193, queued 2, running 76
- +236s completed 7986, queued 7, running 78
- +246s completed 8801, queued 3, running 75
- +256s completed 9579, queued 2, running 75
- +266s completed 10000
