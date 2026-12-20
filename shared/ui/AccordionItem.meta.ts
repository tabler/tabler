import type { ComponentMeta } from '../lib/component-meta'

export const accordionItemMeta = {
  component: 'AccordionItem',
  whenNotToUse: [],
  aliases: ['collapse', 'disclosure'],
  replaces: ['.accordion-item', '.accordion-header', '.accordion-button', '.accordion-collapse', '.accordion-body'],
  example: '<AccordionItem id="faq-billing-1" group="faq-billing" title="Can I change my plan?" open>Yes, at any time.</AccordionItem>',
} satisfies ComponentMeta
