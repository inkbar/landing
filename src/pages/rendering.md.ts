// The rendering comparison as Markdown, at /rendering.md, for agents.
import resultsFile from '../data/rendering/results.json'
import shownFile from '../data/rendering/shown.json'
import { agentNote, siteUrl } from '../lib/markdown-twin'
import { markdown, type Results, type ShownFile } from '../lib/rendering'

import type { APIRoute } from 'astro'

export const GET: APIRoute = () => {
  const site = siteUrl(import.meta.env.BASE_URL)
  const text = markdown(resultsFile as Results, shownFile as ShownFile, {
    site,
    note: agentNote(site),
  })
  return new Response(text, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
