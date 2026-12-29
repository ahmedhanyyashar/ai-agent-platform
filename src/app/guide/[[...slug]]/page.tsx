import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page"
import defaultComponents, {
  createRelativeLink,
} from "fumadocs-ui/mdx"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CodeTour } from "@/components/code-tour/code-tour"
import { guideSource } from "@/lib/guide"

type Props = { params: Promise<{ slug?: string[] }> }

async function guidePage({ params }: Props) {
  const page = guideSource.getPage((await params).slug)
  if (!page) notFound()
  return page
}

export default async function GuidePage(props: Props) {
  const page = await guidePage(props)
  const { body: Body, toc } = await page.data.load()
  return (
    <DocsPage toc={toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>
        {page.data.description}
      </DocsDescription>
      <DocsBody>
        <Body
          components={{
            ...defaultComponents,
            CodeTour,
            a: createRelativeLink(guideSource, page),
          }}
        />
      </DocsBody>
    </DocsPage>
  )
}

export const dynamicParams = false

export function generateStaticParams() {
  return guideSource.generateParams()
}

export async function generateMetadata(
  props: Props
): Promise<Metadata> {
  const { data } = await guidePage(props)
  return {
    title: data.title,
    description: data.description,
  }
}
