import { defineSample } from "./define"
import { documents } from "./seed"

export const sampleDocuments = defineSample({
  app: "documents",
  name: "Documents (sample)",
  actions: [
    {
      id: "list_documents",
      description: "List the documents",
      kind: "read",
      permission: "documents.read",
      run: () =>
        documents.map(({ id, title }) => ({ id, title })),
    },
    {
      id: "read_document",
      description: "Read one document",
      kind: "read",
      permission: "documents.read",
      run: (args) =>
        documents.find((d) => d.id === args.id) ?? null,
    },
    {
      id: "create_document",
      description: "Create a document",
      kind: "write",
      permission: "documents.write",
      run: (args) => ({
        created: true,
        simulated: true,
        title: String(args.title ?? ""),
        url: "https://sample.invalid/documents/new",
      }),
    },
  ],
})
