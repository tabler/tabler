import type { ComponentMeta } from '../lib/component-meta'

export const formFooterMeta = {
  component: 'FormFooter',
  whenNotToUse: [],
  replaces: ['.form-footer'],
  example: '<FormFooter><Button element="button" type="submit" text="Send code" block color="primary" /></FormFooter>',
} satisfies ComponentMeta
