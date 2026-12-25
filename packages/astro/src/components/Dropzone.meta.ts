import type { ComponentMeta } from '../lib/component-meta'

export const dropzoneMeta = {
  component: 'Dropzone',
  whenNotToUse: [],
  aliases: ['file upload'],
  replaces: ['.dropzone'],
  example: '<Dropzone id="dropzone-basic" title="Drop a file here or click to upload" />',
} satisfies ComponentMeta
