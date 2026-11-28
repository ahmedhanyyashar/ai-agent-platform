-- BR-11: an account deletes the rows of its own agent: the agent, its
-- versions, runs, events and results. Finished runs and results stay
-- unchangeable; only deletion is added.
GRANT DELETE ON agents, agent_versions, runs, run_events, results TO platform_account;
--> statement-breakpoint
CREATE POLICY account_delete ON results FOR DELETE TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
