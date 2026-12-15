---
name: branch-sync
description: >-
  Bring the long-lived branches up to date with each other by merging them in order: `main` into `dev`, `dev` into `next`, `next` into `v2-dev`. Use whenever the user asks to sync, merge or update the branches, writes a chain such as "main -> dev -> next -> v2-dev", or asks how far one of these branches is behind
  another. Covers the survey, the local sync branches, the conflict rules, the breaks git does not report, the gates for each branch and the push.
metadata:
  internal: true
---

# Branch sync

Changes flow one way: `main` → `dev` → `next` → `v2-dev`. Each step merges the result of the step before it, so a fix on `dev` reaches `v2-dev` through `next` and every conflict is resolved once.

| Branch   | Holds                                                                     |
| -------- | ------------------------------------------------------------------------- |
| `main`   | what docs.tabler.io is built from; may have docs commits that `dev` lacks |
| `dev`    | the next patch of the current minor                                       |
| `next`   | the next minor                                                            |
| `v2-dev` | Tabler 2.0                                                                |

People also say "v2-next" or "v2" for `v2-dev`. Do only the steps the user named; with no chain given, do all three.

## Rules

- **Merge, never rebase or force-push.** All four branches are published.
- **Never merge backwards.** Nothing goes from `v2-dev` to `next` or from `next` to `dev`. `dev` reaches `main` only through `pnpm run release:main`, and `next` reaches `dev` only in a minor release (see `CONTRIBUTING.md`).
- **Work on local sync branches**, never on the long-lived branches themselves. The main checkout may have one of them checked out with a dev server running.
- **Ask before pushing.** Commit the merges locally, report, and push after the user says yes. A request to sync is not that yes.

This skill covers the whole chain, so it wins over the direct `dev` → `v2-dev` route in `.agents/agents/dev-sync.md`. Sections 3 and 4 of that file are still the conflict rules for `v2-dev`.

## 1. Survey

```bash
git fetch origin --prune
git log --oneline origin/dev..origin/main
git log --oneline origin/next..origin/dev
git log --oneline origin/v2-dev..origin/next
git merge-tree --write-tree --name-only origin/next origin/dev
```

- A step with no commits is skipped, unless an earlier step brings some in.
- When the user only asked how far behind a branch is, report the list and stop.
- Look for a release in progress: an open or just merged `chore: update versions` PR on `dev`. Merge after it, or the next sync has to carry the version bump and the deleted changesets separately.
- Right after a release from `dev`, `pnpm run release:main` refreshes the SRI hashes and merges `dev` into `main` and `next`. Say so if it has not run yet. Do not run it yourself unless asked, because it pushes.

## 2. Merge, one branch at a time

```bash
day=$(date +%F)

git switch -c sync-dev-$day --no-track origin/dev
git merge --no-ff origin/main -m "Merge branch 'main' into dev"

git switch -c sync-next-$day --no-track origin/next
git -c merge.conflictstyle=zdiff3 merge --no-ff --no-commit sync-dev-$day
# resolve, run the gates, then
git commit -m "Merge branch 'dev' into next"

git switch -c sync-v2-dev-$day --no-track origin/v2-dev
git -c merge.conflictstyle=zdiff3 merge --no-ff --no-commit sync-next-$day
# resolve, run the gates, then
git commit -m "Merge branch 'next' into v2-dev"
```

Write the date out when each command runs in its own shell, because `$day` is lost between them. When a step is skipped, merge the `origin/` branch instead of the sync branch. Run `pnpm install --frozen-lockfile` after each switch, since the branches have different dependencies. Finish one branch, gates included,
before you start the next: a mistake on `next` would be merged into `v2-dev` too.

## 3. Resolve conflicts

Read both sides before editing: `git diff <merge-base> <source> -- <file>` shows what the source branch changed. **The target wins on structure, the source wins on behavior.** Keep the target's version of the file and apply the source's change to it by hand.

| File                                                                 | Rule                                                                                                                                                             |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code the target moved or rewrote                                     | Find where it lives now (a mixin, a token map, `shared/lib/`) and apply the change there.                                                                        |
| File the target deleted                                              | Stays deleted. Check that its replacement does not need the same fix.                                                                                            |
| Docs: copy-edit on the source, new content on the target             | Keep the target's content and take the new wording for the lines both have.                                                                                      |
| `version` fields, `CHANGELOG.md`, deleted changesets after a release | Take the source's: the release has happened. Exception: `next` or `v2-dev` already carries a higher version, which stays.                                        |
| `bundlewatch` limits in `core/package.json`                          | Keep the target's. If the build no longer fits, raise them by as much as the source raised its own, and report it. Growth beyond that is for the user to decide. |
| `skills/**`, `docs/lib/agent-skills/**/tokens.md`                    | Generated. Take the target's side, then run `pnpm run generate:agent-skills`.                                                                                    |
| `pnpm-lock.yaml`                                                     | Take the target's, then run `pnpm install`.                                                                                                                      |
| Anything on `v2-dev`                                                 | Also `.agents/agents/dev-sync.md`, sections 3 and 4, and `.agents/rules/v2.mdc` on that branch.                                                                  |

Add resolved files by name, after a search for leftover markers:

```bash
git grep -nE '^(<<<<<<<|>>>>>>>|\|\|\|\|\|\|\|) '
```

## 4. Breaks git does not report

Code that merged cleanly can still use something the target no longer has. On every step, before the merge commit, look at the files the source added:

```bash
git diff --name-only --diff-filter=A HEAD...MERGE_HEAD
```

- On `v2-dev` there is no `window.tabler` global. A new page or component that calls `tabler.Carousel` has to import the class in a module script: see `preview/pages/confetti.astro` there.
- Classes, Sass variables and files the target removed or renamed, such as `.badge-outline` on `v2-dev`.
- Two names for one thing, when both branches solved the same problem. Keep the target's name and report it.

## 5. Gates

Run these on `next` and on `v2-dev` before the merge commit. Never build next to a running dev server in the same checkout.

```bash
pnpm run check
pnpm run build
pnpm run test
pnpm run test:build
pnpm run bundlewatch
pnpm run check:html preview/dist docs/dist --quiet
```

`test:build` exists only on `next` and `v2-dev`, not on `dev`. On `next` also run `pnpm run check:compat`; `v2-dev` removed it on purpose. For the `check:markup-classes` arguments see `.github/workflows/html-checks.yml`. A step that only brings docs into `dev` needs `pnpm run check`.

Fix what the merge broke and make it part of the merge commit. For any other failure, check whether the branch had it before:

```bash
gh run list --branch v2-dev --limit 12
gh run view <id> --log-failed
```

A failure that was already there is reported, not fixed.

## 6. Report and push

Report per branch: the merge commit, how many files had conflicts, the result of the gates, and every decision the user may want to reverse (raised limits, names, files left deleted). Then ask whether to push.

After the yes, push in order and stop at the first rejection:

```bash
git fetch origin
git push origin sync-dev-$day:dev &&
  git push origin sync-next-$day:next &&
  git push origin sync-v2-dev-$day:v2-dev
```

A push is rejected when the branch moved in the meantime. See what came in with `git log sync-dev-$day..origin/dev`, then merge `origin/dev` into the sync branch, carry it through the later sync branches, run the gates again and push. Never force.

Afterwards confirm that each `origin/` branch points at its sync branch, and offer to delete the `sync-*` branches.

## Checklist

- [ ] Each step merged the result of the step before it
- [ ] No conflict markers left, generated files regenerated
- [ ] New files from the source checked against what the target removed
- [ ] Gates run on every branch, old failures told apart from new ones
- [ ] Pushed only after the user agreed, without force
