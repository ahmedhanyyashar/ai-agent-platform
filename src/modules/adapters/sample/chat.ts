import { defineSample } from "./define"
import { channel } from "./seed"

export const sampleChat = defineSample({
  app: "chat",
  name: "Chat (sample)",
  actions: [
    {
      id: "read_messages",
      description: "Read the messages in the channel",
      kind: "read",
      permission: "chat.read",
      run: () => channel,
    },
    {
      id: "post_message",
      description: "Post a message to the channel",
      kind: "write",
      permission: "chat.write",
      run: (args) => ({
        posted: true,
        simulated: true,
        text: String(args.text ?? ""),
      }),
    },
  ],
})
