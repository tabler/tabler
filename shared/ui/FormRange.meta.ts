import type { ComponentMeta } from '../lib/component-meta'

export const formRangeMeta = {
  component: 'FormRange',
  whenNotToUse: [
    {
      when: 'A range with two or more handles',
      why: 'The Range plugin enhances one input. It has no second handle and nothing that keeps handles from crossing.',
      instead: '`<Range value={[200, 700]} max={1000} step={50} ariaLabel="Price" />`',
    },
    {
      when: 'A value with a prefix or a suffix, a value written into another element, or a tick every N values',
      why: 'These are options of the range slider. Here the bubble text comes only from a `formatter` set in JavaScript, and ticks come only from the listed values.',
      instead: '`<Range value={60} ariaLabel="Zoom" tooltip suffix="%" />`',
    },
  ],
  aliases: ['range input', 'slider', 'value bubble'],
  replaces: ['.form-range-input'],
  example: '<FormRange id="range-combined" value={60} ariaLabel="Volume" bubble ticks={[{ value: 0, label: \'Low\' }, { value: 50 }, { value: 100, label: \'High\' }]} />',
} satisfies ComponentMeta
