// MCP Server Card at the well-known path of the first draft (SEP-1649), for clients
// that still look there. The final spec (SEP-2127) finds the card through
// ai-catalog.json instead. The top part is a valid card of the final spec; the
// last three fields are the ones the draft asked for. On Vercel this is a static
// file: its content type and CORS headers come from vercel.json.
import type { APIRoute } from 'astro'
import { mcpServer } from '@lib/mcp-server'

export const prerender = true

export const GET: APIRoute = () => {
  const { name, version, title, description, websiteUrl, endpoint, protocolVersions, capabilities, runtimeName, runtimeTitle } = mcpServer
  const body = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name,
    version,
    title,
    description,
    websiteUrl,
    remotes: [{ type: 'streamable-http', url: endpoint, supportedProtocolVersions: protocolVersions }],
    serverInfo: { name: runtimeName, title: runtimeTitle, version },
    transport: { type: 'streamable-http', endpoint },
    capabilities,
  }

  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    headers: { 'Content-Type': 'application/mcp-server-card+json; charset=utf-8' },
  })
}
