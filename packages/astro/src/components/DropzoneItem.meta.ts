import type { ComponentMeta } from '../lib/component-meta'

export const dropzoneItemMeta = {
  component: 'DropzoneItem',
  whenNotToUse: [],
  aliases: ['uploaded file'],
  replaces: ['.dropzone-item'],
  example: '<DropzoneItem title="annual-report-2025.pdf" description="3.4 MB" status="uploading" value={62} />',
} satisfies ComponentMeta
