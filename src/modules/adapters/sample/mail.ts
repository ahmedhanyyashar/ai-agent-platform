import { defineSample } from "./define"
import { mailbox } from "./seed"

export const sampleMail = defineSample({
  app: "mail",
  name: "Mail (sample)",
  actions: [
    {
      id: "read_mail",
      description: "Read the messages in the inbox",
      kind: "read",
      permission: "mail.read",
      run: () => mailbox,
    },
    {
      id: "send_mail",
      description: "Send a message",
      kind: "write",
      permission: "mail.send",
      run: (args) => ({
        sent: true,
        simulated: true,
        to: String(args.to ?? ""),
        subject: String(args.subject ?? ""),
      }),
    },
  ],
})
