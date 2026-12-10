// The rendering comparison's full results, at /rendering/results.json: the verdict for every
// pair of drawings of every page, as the comparison tool wrote them.
import results from '../../data/rendering/results.json'

import type { APIRoute } from 'astro'

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(results, null, 2)}\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
