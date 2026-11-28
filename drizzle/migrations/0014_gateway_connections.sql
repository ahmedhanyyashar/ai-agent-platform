-- The gateway reads a connection to find the credential it must read from the
-- vault; it never writes one.
GRANT SELECT ON connections TO platform_gateway;
--> statement-breakpoint
CREATE POLICY gateway_access ON connections FOR SELECT TO platform_gateway USING (true);
