import type { Route } from "next"
import Link from "next/link"

import { parameters } from "@/lib/config"

export const metadata = { title: "Privacy and terms" }

// Readable without signing in.
export default function PrivacyPage() {
  return (
    <main className="flex max-w-prose flex-col gap-3 [&_h2]:mt-6 [&_h2]:text-base [&_h3]:mt-2">
      <div>
        <h1 className="text-xl">Privacy and terms</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Applies to the demonstration of Agent Platform
        </p>
      </div>

      <h2>Privacy notice</h2>
      <h3>What is processed</h3>
      <p>
        This release processes sample data only. The demo
        workspace holds simulated mail, documents and chat
        messages that are the same for every visitor and
        belong to nobody. Do not enter personal or
        confidential information into agents, prompts or
        chat.
      </p>
      <h3>The model service</h3>
      <p>
        Agents reason with a language model service on a
        free tier. Prompts, instructions and the content an
        agent reads are sent to that service to produce
        answers, and its provider may keep them and use them
        under the terms of its free tier. Credentials for
        connected apps are never sent to it.
      </p>
      <h3>Retention and deletion</h3>
      <p>
        Runs, their results and chat messages are removed{" "}
        {parameters.runHistoryRetentionDays} days after they
        end. Agent drafts that were never saved are removed
        after {parameters.unsavedSessionRetentionDays} days.
        A demo account and everything in it is removed{" "}
        {parameters.demoAccountLifetimeHours} hours after it
        is created. You can delete your account at any time
        from the account page; it ends your sessions,
        cancels running work and removes all your agents,
        runs, results, chats and stored app access within{" "}
        {parameters.expiredDataPurgeDelayHours} hours.
        Backup copies age out within{" "}
        {parameters.accountDeletionDeadlineDays} days.
      </p>

      <h2>Terms</h2>
      <h3>Use of the demonstration</h3>
      <p>
        The platform is offered as a demonstration, as it
        is, without a promise of availability or of the
        accuracy of what agents produce. Check results
        before you rely on them. Plans carry limits on
        agents and runs, and the service may pause new
        sign-ups or suspend an account that abuses it. Do
        not use the platform to break the law or to attack
        other people or services.
      </p>

      <h2 id="help">Help</h2>
      <p>
        Plans carry limits on agents and runs, and the plan
        and account page shows your usage. To remove your
        data, delete your account from that page. The{" "}
        <Link href={"/guide" as Route}>user guide</Link>{" "}
        covers the rest.
      </p>

      <p>
        <Link href="/sign-in">Back to sign-in</Link>
      </p>
    </main>
  )
}
