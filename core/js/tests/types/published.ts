/**
 * Type test of the published declarations only: `pnpm run test:types` compiles
 * it, `pnpm run type-check` does not. It covers what differs from the sources:
 * the entry points in `exports`, and the private members that
 * `.build/strip-private-types.ts` removes from `dist/types`.
 */

import { Dialog, Tooltip } from '@tabler/core'
import { MapView } from '@tabler/core/map'
import type { MapConfigInput } from '@tabler/core/map'
import { VectorMap } from '@tabler/core/vector-map'
import type { VectorMapData } from '@tabler/core/vector-map'
import { Rail } from '@tabler/core/rail'
import { world } from '@tabler/core/maps/world'
import '@tabler/core/theme'

const element = document.createElement('div')

// Every entry point has its declarations
new MapView(element, { zoom: 4 } satisfies MapConfigInput)
new VectorMap(element)
new Rail(element).update()
const map: VectorMapData = world
void map

// Private members are not part of the published types
const dialog = new Dialog(element)
// @ts-expect-error `_config` is private
void dialog._config
// @ts-expect-error `_element` is private
void dialog._element
// @ts-expect-error `_isShown` is private
void dialog._isShown
// @ts-expect-error `_getTipElement()` is private
void new Tooltip(element)._getTipElement

// The public members are still there
void dialog.show()
dialog.dispose()
