// Reads a component's token map (`$badge-tokens: defaults((…), $badge-tokens)`)
// out of its SCSS source, so the docs can list the custom properties it sets.

/** The variable a snippet builds with `defaults()`, e.g. `$badge-tokens`; undefined when the snippet is no token map. */
export function tokenMapName(snippet: string): string | undefined {
  return snippet.match(/^(\$[\w-]+-tokens): defaults\($/m)?.[1]
}

/** The entries of a token map as the declarations `tokens()` writes: `--a: $b,` becomes `--a: #{$b};`. */
export function tokenMapDeclarations(lines: string[]): string[] {
  return lines.flatMap((line) => {
    const [, name, value] = line.match(/^\s*(--[\w-]+): (.+),$/) ?? []
    if (!name || !value) return []
    return [`${name}: ${/^\$[\w-]+$/.test(value) ? `#{${value}}` : value};`]
  })
}
