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
