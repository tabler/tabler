import { describe, expect, it } from 'vitest'
import { tokenMapDeclarations, tokenMapName } from './scss-token-map'

const snippet = `$badge-tokens: ();
$badge-tokens: defaults(
  (
    --badge-font-size: $badge-font-size,
    --badge-line-height: 1,
    --badge-size: var(--badge-list-size, #{$badge-size}),
  ),
  $badge-tokens
);`

describe('tokenMapName', () => {
  it('returns the variable of the map', () => {
    expect(tokenMapName(snippet)).toBe('$badge-tokens')
  })

  it('returns undefined for plain declarations', () => {
    expect(tokenMapName('--badge-line-height: 1;')).toBeUndefined()
  })
})

describe('tokenMapDeclarations', () => {
  it('turns the entries into declarations and drops the rest', () => {
    expect(tokenMapDeclarations(snippet.split('\n'))).toEqual(['--badge-font-size: #{$badge-font-size};', '--badge-line-height: 1;', '--badge-size: var(--badge-list-size, #{$badge-size});'])
  })
})
