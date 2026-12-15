// The Tabler MCP server, as the docs advertise it to agents. The server is a
// separate project at mcp.tabler.io and publishes its own card, which follows the
// final spec (SEP-2127, https://modelcontextprotocol.io/seps/2127-mcp-server-cards).
// `version`, `protocolVersions` and `capabilities` repeat what that server reports:
// update them when it changes.
const origin = 'https://mcp.tabler.io'

export const mcpServer = {
  name: 'io.tabler/mcp',
  title: 'Tabler MCP',
  description: 'Search Tabler Icons, Tabler Avatars and the docs of the Tabler UI kit.',
  version: '0.1.0',
  /** the server's name and title in the `initialize` response, not the ones of the card */
  runtimeName: 'tabler',
  runtimeTitle: 'Tabler',
  websiteUrl: origin,
  endpoint: `${origin}/mcp`,
  cardUrl: `${origin}/mcp/server-card`,
  protocolVersions: ['2025-11-25', '2025-06-18', '2025-03-26'],
  capabilities: { tools: { listChanged: true }, resources: { listChanged: true } },
}
