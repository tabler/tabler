import type { ComponentMeta } from '../lib/component-meta'

export const accordionMeta = {
  component: 'Accordion',
  whenNotToUse: [],
  aliases: ['collapse group', 'faq'],
  replaces: ['.accordion'],
  example: '<Accordion id="faq-billing" tabs><AccordionItem id="faq-billing-1" group="faq-billing" title="Can I change my plan?" open>Yes, at any time.</AccordionItem></Accordion>',
} satisfies ComponentMeta
