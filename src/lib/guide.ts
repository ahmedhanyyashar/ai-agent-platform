import { loader } from "fumadocs-core/source"
import { defineDocs } from "fumadocs-mdx/macro"

const guide = defineDocs({ dir: "content/guide" })

// The user guide: the pages under content/guide, served at /guide.
export const guideSource = loader(
  guide.toFumadocsSource(),
  {
    baseUrl: "/guide",
  }
)
