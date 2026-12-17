# Load and burst test: analysis

Written by hand; no script writes this file. The figures are in the generated
[load-and-burst.md](load-and-burst.md), which is rewritten by every `pnpm load:test` run.

## Run of 2026-12-09

This reading describes the run of 2026-12-09 (10000 accounts, 30 workers, runs of 1000 ms). After a
later run, check it against the new figures and add a dated section instead of editing this one.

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
- Each worker queue client takes one run at a time and fetches on the queue polling interval, so a worker handles about 1.6 runs per second for runs of 1000 ms. Reaching the planning peak of about 170 starts per second needs a different per-worker concurrency or far more workers; the capacity model needs this measured figure.
- A failed target is reported as it is; nothing was tuned to pass.

## Run of 2026-12-17

Rerun on the same script, scale and code as the last run above, on the development stack.

- Punctuality moved from 0.0% to 17.2% (1715 of 10000 within 60 s); the target of 99% is still not met.
- Median due time to run created 41.30 s (was 79.37 s); median claim lag 92.27 s (was 146.71 s); 70.4 runs started per second (was 47.3); burst finished after 145.61 s (was 216.19 s).
- Dashboard p95 after the burst 1.66 s (target 2 s, met in that phase); during the burst 4.77 s (target not met).
- The code did not change between the two runs, so the difference is host load on the shared machine. Single-host figures vary this much between runs; they cannot be read as a deployed result.

## Cause of the missed targets (2026-12-17, measured)

Same script, scale (10000 accounts, 30 workers, runs of 1000 ms) and code; nothing was tuned in the committed code. All other containers were stopped; only the test database container ran.

- Theory, workers: 30 queue clients x 25 runs per fetch, polled every 0.5 s, each run 1 s, is 30 x 25 / 1 s = 750 runs per second. The queue was never the limit: during the burst the timeline shows 4 to 13 runs queued and about 110 running.
- Theory, scheduler: 8 accounts at once, one transaction each (one agent per account); 10000 / 8 = 1250 transactions in sequence per slot. At the measured 82 runs per second that is about 98 ms per transaction. The target needs 10000 runs created and started in 60 s, which is 167 per second, twice the measured rate.
- Idle host (run A): 37.0% within 60 s, 82.3 runs per second, median created 22.23 s after due time, median claim lag 72.55 s, burst done at 125.51 s, dashboard p95 4.72 s during and 1.61 s after the burst. The 17.2% of the earlier run (70.4 per second) and the 0.0% of 2026-12-09 were slower runs of the same code; 70 to 82 per second is the spread of this host.
- Sampled host (run B, `docker stats` and the Windows CPU counter every few seconds): database container 52 to 62% of one core during the burst (about 0.6 of 24 logical CPUs; one peak of 250% while the 1000 dashboard reads ran), whole host 21% on average and 42% at most. Neither the database nor the host is saturated. The sampling itself slowed that run (9.6% within 60 s, 66.6 per second).
- Node process (run on 4000 accounts, process CPU every 5 s): the one test process, which holds the scheduler, the 30 queue clients and the dashboard reads, ran at 101 to 108% of one core for the whole burst. It is single-threaded and saturated. At 80 runs per second that is about 12.5 ms of JavaScript per run (create, queue, claim, complete).
- Raising the scheduler to 32 accounts at once on a pool of 40 (run C, reverted) gave 74.4 runs per second and 22.1% within 60 s, so connections and concurrency are not the limit either.
- The dashboard p95 during the burst is the same saturation: the reads share the event loop with the burst work (and with 1000 reads at once, 655 failed in run C). After the burst the same reads give 1.61 s. In a deployment the web process is separate, so this figure over-states the dashboard cost; that is not shown by this test.

Verdict: the design, not host load, sets the rate: one worker process creates and runs about 80 runs per second, because its single JavaScript thread is the limit. The 60 s target at 10000 runs needs 167 per second, about 2.1 such processes, with the real model call (which the test replaces by a wait) adding more. No small safe change reaches it: batch size, concurrency and indexes are not the limit, and a cheaper per-run path or several scheduler and worker processes is a design change. The deployment keeps one backend instance with a database pool of 3, which is below even the tested pool.

Capacity measured: about 80 runs per second per process on this host, so the 99% within 60 s target holds for a burst of about 4800 runs a minute per process (about 5000 accounts due in one minute), not 10000.

Proposed change, not made (the target table is not edited here): either state the target as 99% within 60 s at up to 4800 runs due in one minute per worker process, with the 10000-run burst needing at least 3 processes, or keep the target and add worker processes before launch. A second, separate measure for the dashboard (web process apart from the burst) is needed before its 2 s target during the burst can be judged.
