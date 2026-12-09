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
- Seeding 10000 accounts took 13.72 s.

## Figures against targets

| Target                                                                | Figure                                          | Result  |
| --------------------------------------------------------------------- | ----------------------------------------------- | ------- |
| At least 99% of scheduled runs start within 60 s of due time          | 0.0% (0 of 10000)                               | NOT MET |
| Dashboard content within 2 s, 95th percentile, 1,000 concurrent users | 1.59 s after the burst; 1.86 s during the burst | met     |
| Both targets hold at the planned scale                                | punctuality NOT MET, dashboard met              | NOT MET |

## Claim lag (due time to the run being claimed by a worker)

| Figure                                                   | Seconds |
| -------------------------------------------------------- | ------- |
| Median                                                   | 516.16  |
| 95th percentile                                          | 816.77  |
| 99th percentile                                          | 842.80  |
| Longest                                                  | 850.75  |
| Median, due time to run created by the scheduler         | 181.79  |
| 95th percentile, run created to run claimed (queue wait) | 634.98  |

Runs never started: 0. Final states: completed 10000.
Burst finished: yes, 853.79 s after the due time.
Throughput: 11.8 runs started per second over the burst (planning figure at the peak: about 170 per second).
Scheduler errors during the test: 0.

## Findings

- The scheduler creates runs one agent at a time: the median run was created 181.79 s after its due time, before any worker could claim it.
- Each worker queue client takes one run at a time and fetches on the queue polling interval: 0.39 runs per second per worker for runs of 1000 ms. Reaching the planning peak of about 170 starts per second needs a different per-worker concurrency or far more workers; the capacity model needs this measured figure.
- A failed target is reported as it is; nothing was tuned to pass.

## Dashboard latency

| When             | Users | Failed | Median (s) | 95th percentile (s) | Longest (s) |
| ---------------- | ----- | ------ | ---------- | ------------------- | ----------- |
| during the burst | 1000  | 0      | 0.98       | 1.86                | 1.94        |
| after the burst  | 1000  | 0      | 0.85       | 1.59                | 1.65        |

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
- +140s no runs yet
- +150s no runs yet
- +160s no runs yet
- +170s no runs yet
- +180s no runs yet
- +190s completed 97, queued 361, running 30
- +202s completed 277, queued 803, running 30
- +212s completed 427, queued 1231, running 30
- +222s completed 577, queued 1648, running 30
- +232s completed 727, queued 2086, running 30
- +242s completed 877, queued 2547, running 30
- +252s completed 1027, queued 3001, running 30
- +263s completed 1177, queued 3454, running 30
- +273s completed 1327, queued 3928, running 30
- +283s completed 1477, queued 4389, running 30
- +293s completed 1627, queued 4835, running 30
- +303s completed 1777, queued 5255, running 30
- +313s completed 1927, queued 5688, running 30
- +323s completed 2077, queued 6146, running 30
- +333s completed 2228, queued 6597, running 29
- +343s completed 2378, queued 7052, running 29
- +353s completed 2528, queued 7435, running 29
- +363s completed 2677, queued 7293, running 30
- +373s completed 2827, queued 7143, running 30
- +383s completed 2978, queued 6993, running 29
- +393s completed 3128, queued 6843, running 29
- +403s completed 3278, queued 6693, running 29
- +413s completed 3428, queued 6543, running 29
- +423s completed 3578, queued 6393, running 29
- +433s completed 3728, queued 6243, running 29
- +443s completed 3878, queued 6093, running 29
- +453s completed 4028, queued 5943, running 29
- +463s completed 4178, queued 5793, running 29
- +473s completed 4328, queued 5643, running 29
- +483s completed 4478, queued 5493, running 29
- +493s completed 4628, queued 5343, running 29
- +503s completed 4778, queued 5193, running 29
- +513s completed 4927, queued 5043, running 30
- +523s completed 5077, queued 4893, running 30
- +533s completed 5230, queued 4743, running 27
- +543s completed 5380, queued 4593, running 27
- +553s completed 5530, queued 4443, running 27
- +563s completed 5680, queued 4293, running 27
- +573s completed 5830, queued 4143, running 27
- +583s completed 5980, queued 3993, running 27
- +593s completed 6127, queued 3843, running 30
- +603s completed 6277, queued 3693, running 30
- +613s completed 6427, queued 3543, running 30
- +623s completed 6577, queued 3393, running 30
- +633s completed 6727, queued 3243, running 30
- +643s completed 6877, queued 3093, running 30
- +653s completed 7027, queued 2943, running 30
- +663s completed 7177, queued 2793, running 30
- +673s completed 7327, queued 2643, running 30
- +683s completed 7485, queued 2493, running 22
- +693s completed 7635, queued 2343, running 22
- +703s completed 7785, queued 2193, running 22
- +713s completed 7935, queued 2043, running 22
- +723s completed 8085, queued 1893, running 22
- +734s completed 8227, queued 1743, running 30
- +744s completed 8385, queued 1593, running 22
- +754s completed 8535, queued 1443, running 22
- +764s completed 8685, queued 1293, running 22
- +774s completed 8835, queued 1143, running 22
- +784s completed 8985, queued 993, running 22
- +794s completed 9135, queued 843, running 22
- +804s completed 9286, queued 693, running 21
- +814s completed 9436, queued 543, running 21
- +824s completed 9586, queued 393, running 21
- +834s completed 9736, queued 243, running 21
- +844s completed 9886, queued 93, running 21
- +854s completed 10000
