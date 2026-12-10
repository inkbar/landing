// The rendering comparison as Markdown, at /rendering.md, for agents.
import resultsFile from '../data/rendering/results.json'
import shownFile from '../data/rendering/shown.json'
import { agentNote, siteUrl } from '../lib/markdown-twin'
import { markdown, type Results, type ShownFile } from '../lib/rendering'

import type { APIRoute, ImageMetadata } from 'astro'

const pictures = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/rendering/**/*.webp',
  { eager: true }
)
/** Where the built site serves a picture the export wrote, as the page links it. */
function picture(name: string): { src: string; width: number } {
  const file = pictures[`../assets/rendering/${name}`]
  if (!file) throw new Error(`missing picture: src/assets/rendering/${name}`)
  return { src: file.default.src, width: file.default.width }
}

export const GET: APIRoute = () => {
  const site = siteUrl(import.meta.env.BASE_URL)
  const text = markdown(resultsFile as Results, shownFile as ShownFile, {
    site,
    note: agentNote(site),
    picture,
  })
  return new Response(text, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
