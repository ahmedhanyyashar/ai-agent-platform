# Recovery drills

**Development stack, not staging.** One database container and local worker processes, with the
deployed queue settings unless a drill says otherwise.

Run on 2026-12-09 with `pnpm drills`.

| Drill                                | Result |
| ------------------------------------ | ------ |
| Worker crash during a run            | passed |
| Lease expiry                         | passed |
| Lease expiry, one worker             | passed |
| Every interrupted run reaches an end | passed |
| Restore from a backup                | passed |

## Worker crash during a run

- A worker process took the run and was killed with the run running (heartbeat window 30 s).
- A second worker took the run after 79.20 s and the run ended completed.

## Lease expiry

- The job's active-time limit was set to 20 s for the drill (deployed: 960 s) and restored afterwards.
- 2 worker(s) held the job; it expired and was retried once (2 attempts in all); the run ended failed with reason service_error after 42.45 s.

## Lease expiry, one worker

- The job's active-time limit was set to 20 s for the drill (deployed: 960 s) and restored afterwards.
- 1 worker(s) held the job; it expired and was retried once (2 attempts in all); the run ended failed with reason service_error after 42.25 s.

## Every interrupted run reaches an end

- 12 runs queued, 5 worker processes each held one; 12 runs were running when all 5 were killed.
- Two replacement workers took the rest. Runs not yet ended after 87.07 s: 0.
- Final states of every run in the database: completed 13, failed 2.
- Limit in the target: every run ended within 20 minutes of starting; this drill ended all runs 87.07 s after the kill.

## Restore from a backup

- Backup of 136 KiB (custom format) took 0.38 s.
- Restore into a new, empty database took 0.57 s.
- Accounts, agents, runs and a checksum of every run and its state match between the source and the restored copy (15 accounts, 15 agents, 15 runs).
- This is a dump and restore on one container. It shows the data survives a restore; it does not measure the managed store's backup, point-in-time recovery or the loss window.

## Not run (need staging)

- Service continues through a failed instance of the web, worker or gateway service.
- Service continues through a failover of the managed store, with in-flight transactions retried and
  job heartbeats resuming.
- Availability of sign-in, dashboard and run start over a month (99.5% target).
- Backup and restore on the managed store, including the time to restore and the data loss window.
