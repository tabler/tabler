// The Tabler MCP server, as the docs advertise it to agents. The server is a
// separate project at mcp.tabler.io. `protocolVersion`, `serverInfo` and
// `capabilities` repeat its `initialize` response: update them when it changes.
const origin = 'https://mcp.tabler.io'

export const mcpServer = {
  title: 'Tabler MCP',
  description: 'Search Tabler Icons, Tabler Avatars and the docs of the Tabler UI kit.',
  websiteUrl: origin,
  iconUrl: `${origin}/icon.png`,
  endpoint: `${origin}/mcp`,
  /** the server's own card, in the format of the final spec (SEP-2127) */
  cardUrl: `${origin}/mcp/server-card`,
  protocolVersion: '2025-11-25',
  serverInfo: { name: 'tabler', title: 'Tabler', version: '0.1.0' },
  capabilities: { tools: { listChanged: true }, resources: { listChanged: true } },
}

const { name } = mcpServer.serverInfo
const url = mcpServer.endpoint

/** Links that open an editor and offer to install the server. */
export const mcpInstallUrls = {
  cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=${name}&config=${encodeURIComponent(btoa(JSON.stringify({ url })))}`,
  vscode: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name, type: 'http', url }))}`,
}
