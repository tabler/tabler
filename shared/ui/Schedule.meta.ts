import type { ComponentMeta } from '../lib/component-meta'

export const scheduleMeta = {
  component: 'Schedule',
  whenNotToUse: [
    {
      when: 'a calendar where people change the month, or drag and create events',
      why: 'Schedule only draws the events it gets. It has no JavaScript, no month view and no navigation.',
      instead: '`<Fullcalendar id="team" />` with `pageLibs={[\'fullcalendar\']}` on the layout',
    },
  ],
  aliases: ['day view', 'week view', 'agenda', 'timetable', 'appointments'],
  replaces: ['.schedule'],
  example: "<Schedule from={9} to={12} days={[{ label: 'Thursday', events: [{ title: 'Design review', start: '10:00', end: '11:30' }] }]} />",
} satisfies ComponentMeta
