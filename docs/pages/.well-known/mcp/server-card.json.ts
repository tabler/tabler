// MCP Server Card in the format of the first draft (SEP-1649), at the path that
// draft defined, for clients that still look there. The final spec (SEP-2127) has
// another format and another media type: its clients follow ai-catalog.json to the
// card that the server itself publishes.
import type { APIRoute } from 'astro'
import { mcpServer } from '@lib/mcp-server'

export const prerender = true

export const GET: APIRoute = () => {
  const { protocolVersion, serverInfo, description, iconUrl, websiteUrl, endpoint, capabilities } = mcpServer
  const body = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
    // version of the card format, not of the server
    version: '1.0',
    protocolVersion,
    serverInfo,
    description,
    iconUrl,
    documentationUrl: websiteUrl,
    // the draft shows a path here, but the server is on another host than the docs
    transport: { type: 'streamable-http', endpoint },
    capabilities,
  }

  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
