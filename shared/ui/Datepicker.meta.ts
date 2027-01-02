import type { ComponentMeta } from '../lib/component-meta'

export const datepickerMeta = {
  component: 'Datepicker',
  whenNotToUse: [],
  aliases: ['date input', 'calendar'],
  example: '<Datepicker layout="icon" id="event-start" value="2020-06-20" />',
} satisfies ComponentMeta
