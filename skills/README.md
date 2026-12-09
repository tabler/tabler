# Tabler agent skills

The skills in this directory are for people who build with Tabler. Install them with the [skills](https://skills.sh) CLI:

```sh
npx skills add tabler/tabler
```

- `tabler` - build dashboards and app UIs with Tabler, reading the real docs instead of guessing class names.
- `tabler-design` - lay out pages the way Tabler does: which spacing step, control size and card size to use, with page recipes.
- `tabler-upgrade` - upgrade a project to the latest `@tabler/core` release by following the upgrade guides.

In Claude Code the same skills are a plugin, with the manifest in `.claude-plugin/` here:

```text
/plugin install tabler --marketplace tabler/tabler
```

Do not edit these files. Each skill is generated from `docs/lib/agent-skills/<name>/` by `pnpm run generate:agent-skills`, so the skill quotes the same urls and CDN version as the documentation, which publishes the same file under `https://docs.tabler.io/.well-known/agent-skills/`. The skills for working on this repository live in `.agents/skills/`.
