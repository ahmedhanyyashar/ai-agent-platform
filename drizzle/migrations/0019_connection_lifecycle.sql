-- FR-29: an account removes its own connection when it disconnects an app.
GRANT DELETE ON connections TO platform_account;
--> statement-breakpoint
-- FR-86, BR-31: the gateway marks a connection expired when the app rejects
-- its credential; it changes the status and nothing else.
GRANT UPDATE (status) ON connections TO platform_gateway;
--> statement-breakpoint
CREATE POLICY gateway_expiry ON connections FOR UPDATE TO platform_gateway USING (true) WITH CHECK (true);
