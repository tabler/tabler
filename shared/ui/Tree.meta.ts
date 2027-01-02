import type { ComponentMeta } from '../lib/component-meta'

export const treeMeta = {
  component: 'Tree',
  whenNotToUse: [],
  aliases: ['tree view', 'file tree', 'nested list'],
  replaces: ['.tree', '.tree-node', '.tree-children', '.tree-toggle'],
  example: '<Tree items={[{ label: \'src\', open: true, children: [{ label: \'index.ts\' }] }]} folderIcon="folder" fileIcon="file" aria-label="Project files" />',
} satisfies ComponentMeta
