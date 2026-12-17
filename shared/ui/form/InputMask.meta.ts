import type { ComponentMeta } from '../../lib/component-meta'

export const inputMaskMeta = {
  component: 'InputMask',
  whenNotToUse: [],
  aliases: ['formatted input'],
  example: '<InputMask type="number" suffix=" %" scale={1} min={0} max={100} placeholder="0 %" />',
} satisfies ComponentMeta
