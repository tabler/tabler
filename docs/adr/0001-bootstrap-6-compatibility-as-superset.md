# Bootstrap 6 compatibility as a superset

Tabler 2.0 started as "v5 class names with v6 architecture", and then took the Bootstrap 6 names
one component at a time (Menu, Dialog, Drawer), which left nobody able to say which Bootstrap 6
markup works on Tabler. On 2026-12-30 we decided that Tabler 2.0 is a superset of Bootstrap 6:
markup and JavaScript written for `bootstrap@6.0.0-alpha.2` work on Tabler without changes, while
the names kept from 1.x and Tabler's own names live next to the v6 ones. A project, a snippet or a
generated page made for Bootstrap 6 can then be moved to Tabler, and a 1.x project still upgrades
without rewriting its markup, apart from the names removed on purpose.

The promise covers names, markup structure and behaviour on three surfaces: classes, the JavaScript
API and the custom properties read at runtime (under `--tblr-`). It does not cover the Sass API, and
it does not cover the values of the scales: `.p-3` is 1rem on Tabler and 0.5rem on Bootstrap 6, and
stays so, because the spacing, radius and breakpoint values are Tabler's design and changing them
would move every existing template.

## Considered Options

- **Identity** — exactly the Bootstrap 6 names, with the v5 ones removed everywhere. Rejected: it
  breaks every 1.x template for no gain to its owner, and it ties Tabler's public names to a
  framework that is still in alpha.
- **Architecture only** — the direction until this decision: the v6 mechanisms under v5 names, with
  a list of v6 names that are not adopted. Dropped: the exceptions kept growing, and "built on
  Bootstrap" stopped being true for anyone who writes Bootstrap 6 markup.
- **The v6 values of the scales as well.** Rejected: one class cannot have two values, so it would
  need a codemod over every template (`p-3` → `p-5`) and would change Tabler's look.

## Consequences

- When a name means one thing in Bootstrap 6 and another in Tabler, Bootstrap 6 wins and Tabler's
  version is renamed. This can break a 1.x class with no alias.
- A 1.x name can also be removed by a decision of its own, when two names for the same thing cost
  more than the rewrite: the Menu, the Dialog, the Drawer and the text colours (`.fg-*` in place of
  the `.text-*` colour classes). Each one has an entry in the upgrade guide.
- The stylesheet grows: second names on existing rules, the full `025`…`975` palette and the tokens
  of every v6 component.
- Bootstrap 6 is still moving. The reference version is pinned, a Gate with a Baseline of
  deviations measures the distance to it, and an empty list of gaps is a condition of the 2.0
  release. A later Bootstrap 6 release is reviewed on its own: new names in a minor, renames behind
  an alias until 3.0.
