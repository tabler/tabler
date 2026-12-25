// The agent skills the docs publish under /.well-known/agent-skills/ (Agent
// Skills Discovery RFC 0.2.0, https://github.com/cloudflare/agent-skills-discovery-rfc).
// The markdown lives next to this file; the `${site.*}` tokens in it are resolved
// here so the skill and the rest of the docs quote the same urls and cdn version.
import { createHash } from 'node:crypto'
import { site } from '@shared/lib/site'
import { cdnPackageSnippet } from '@shared/lib/cdn-snippets.ts'

// Every skill is a directory with a SKILL.md and, optionally, markdown files under references/
const sources = import.meta.glob<string>(['./agent-skills/*/SKILL.md', './agent-skills/*/references/**/*.md'], { query: '?raw', import: 'default', eager: true })

export const AGENT_SKILLS_SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json'

const tokens: Record<string, string> = {
  '${site.version}': site.version,
  '${site.docsUrl}': site.docsUrl,
  '${site.cdnUrl}': site.cdnUrl,
  '${site.previewUrl}': site.previewUrl,
  // same tags as the docs and llms.txt, with the SRI attributes when the hashes are current
  '${cdnPackageSnippet()}': cdnPackageSnippet(),
}

const resolveTokens = (text: string) => Object.entries(tokens).reduce((result, [token, value]) => result.replaceAll(token, value), text)

const frontmatterField = (text: string, field: string) => text.match(new RegExp(`^${field}:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? ''

export type AgentSkillFile = {
  /** path inside the skill directory, e.g. `references/spacing.md` */
  path: string
  /** the exact bytes served at `url` */
  content: string
  url: string
}

export type AgentSkill = {
  name: string
  description: string
  /** the exact bytes of SKILL.md served at `url`; the digest is computed over them */
  content: string
  url: string
  digest: string
  /** SKILL.md and every reference file the skill links to */
  files: AgentSkillFile[]
}

const skillUrl = (name: string, path: string) => `/.well-known/agent-skills/${name}/${path}`

const define = (directory: string): AgentSkill => {
  const prefix = `./agent-skills/${directory}/`
  const files = Object.entries(sources)
    .filter(([file]) => file.startsWith(prefix))
    .map(([file, source]) => ({ path: file.slice(prefix.length), content: resolveTokens(source) }))
    .sort((a, b) => a.path.localeCompare(b.path))
  const content = files.find((file) => file.path === 'SKILL.md')?.content ?? ''
  const name = frontmatterField(content, 'name')

  return {
    name,
    description: frontmatterField(content, 'description'),
    content,
    url: skillUrl(name, 'SKILL.md'),
    digest: `sha256:${createHash('sha256').update(content).digest('hex')}`,
    files: files.map((file) => ({ ...file, url: skillUrl(name, file.path) })),
  }
}

const directories = [...new Set(Object.keys(sources).map((file) => file.split('/')[2] ?? ''))].sort()

export const agentSkills: AgentSkill[] = directories.map(define)
