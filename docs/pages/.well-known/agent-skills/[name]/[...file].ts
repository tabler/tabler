// Every file of every agent skill: SKILL.md, byte-identical to what index.json's digest was
// computed over, and the reference files it links to.
import type { APIRoute, GetStaticPaths } from 'astro'
import { agentSkills } from '@lib/agent-skills'

export const prerender = true

export const getStaticPaths: GetStaticPaths = () => agentSkills.flatMap((skill) => skill.files.map((file) => ({ params: { name: skill.name, file: file.path }, props: { content: file.content } })))

export const GET: APIRoute = ({ props }) =>
  new Response(props.content as string, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
