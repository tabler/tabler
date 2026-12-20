// What the kitchen sink page reads from the source files, so that no value on it is typed by hand.

/** The value of a Sass variable, with the variables inside it replaced by their own values. */
export function sassValue(source: string, name: string): string {
  const match = new RegExp(`^\\$${name}:\\s*([^;]+?)\\s*(?:!default)?;`, 'm').exec(source)
  if (!match?.[1]) {
    throw new Error(`Sass variable "$${name}" not found`)
  }
  return match[1].replace(/\$([\w-]+)/g, (_, inner: string) => sassValue(source, inner))
}

export interface Timing {
  /** in milliseconds */
  duration: number
  easing: string
}

/** The first duration and the first easing found in the values of the given Sass variables. */
export function sassTiming(source: string, names: readonly string[]): Timing {
  const value = names.map((name) => sassValue(source, name)).join(' ')
  const duration = /(?:^|\s)(\d*\.?\d+)(m?s)\b/.exec(value)
  const easing = /cubic-bezier\([^)]*\)|\b(?:ease-in-out|ease-in|ease-out|ease|linear)\b/.exec(value)
  if (!duration || !easing) {
    throw new Error(`No duration and easing in ${names.map((name) => `$${name}`).join(', ')}: "${value}"`)
  }
  return { duration: Math.round(Number(duration[1]) * (duration[2] === 's' ? 1000 : 1)), easing: easing[0] }
}

/** The steps of the gray scale, each with whether a source uses it outside its own definition. */
export function grayUsage(steps: readonly string[], sources: readonly string[]): { step: string; used: boolean }[] {
  const lines = sources.flatMap((source) => source.split('\n'))
  return steps.map((step) => {
    const name = new RegExp(`gray-${step}(?![\\w-])`)
    const definition = new RegExp(`^\\s*(?:\\$|--|')gray-${step}'?:`)
    return { step, used: lines.some((line) => name.test(line) && !definition.test(line)) }
  })
}

/** Icon names written in the sources as a prop or a data field, once each, in alphabetical order. */
export function usedIcons(sources: readonly string[], known: ReadonlySet<string>): string[] {
  const names = new Set<string>()
  for (const source of sources) {
    for (const [, name] of source.matchAll(/(?:<Icon\s+name|\bicon|\biconEnd|"icon")\s*[=:]\s*["']([a-z0-9-]+)["']/g)) {
      if (name && known.has(name)) names.add(name)
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b))
}
