# Recovery drills

**Development stack, not staging.** One database container and local worker processes, with the
deployed queue settings unless a drill says otherwise.

Run on 2026-12-09 with `pnpm drills`.

| Drill                                | Result |
| ------------------------------------ | ------ |
| Worker crash during a run            | passed |
| Lease expiry                         | passed |
| Every interrupted run reaches an end | passed |
| Restore from a backup                | passed |

## Worker crash during a run

- A worker process took the run and was killed with the run running (heartbeat window 30 s).
- A second worker took the run after 82.43 s and the run ended completed.

## Lease expiry

- The job's active-time limit was set to 20 s for the drill (deployed: 960 s) and restored afterwards.
- The held job expired and was retried once (2 attempts in all); the run ended failed with reason service_error after 42.19 s.

## Every interrupted run reaches an end

- 12 runs queued, 5 worker processes each held one; 5 runs were running when all 5 were killed.
- Two replacement workers took the rest. Runs not yet ended after 86.72 s: 0.
- Final states of every run in the database: completed 13, failed 1.
- Limit in the target: every run ended within 20 minutes of starting; this drill ended all runs 86.72 s after the kill.

## Restore from a backup

- Backup of 136 KiB (custom format) took 0.36 s.
- Restore into a new, empty database took 0.55 s.
- Accounts, agents, runs and a checksum of every run and its state match between the source and the restored copy (14 accounts, 14 agents, 14 runs).
- This is a dump and restore on one container. It shows the data survives a restore; it does not measure the managed store's backup, point-in-time recovery or the loss window.

## Not run (need staging)

- Service continues through a failed instance of the web, worker or gateway service.
- Service continues through a failover of the managed store, with in-flight transactions retried and
  job heartbeats resuming.
- Availability of sign-in, dashboard and run start over a month (99.5% target).
- Backup and restore on the managed store, including the time to restore and the data loss window.
