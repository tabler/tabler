import type { ComponentMeta } from '../lib/component-meta'

export const cardFooterMeta = {
  component: 'CardFooter',
  whenNotToUse: [],
  replaces: ['.card-footer'],
  example: '<CardFooter class="text-end"><Button type="submit" text="Save" color="primary" /></CardFooter>',
  allowedClasses: ['text-center', 'text-end', 'text-secondary', 'bg-transparent'],
} satisfies ComponentMeta
