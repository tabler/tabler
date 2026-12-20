import type { ComponentMeta } from '../lib/component-meta'

export const trackingMeta = {
  component: 'Tracking',
  whenNotToUse: [],
  aliases: ['uptime', 'status history'],
  replaces: ['.tracking', '.tracking-block'],
  example: "<Tracking items={[{ status: 'success', label: 'Operational' }, { status: 'danger', label: 'Downtime' }]} aria-label=\"Uptime, last 30 days\" />",
} satisfies ComponentMeta
