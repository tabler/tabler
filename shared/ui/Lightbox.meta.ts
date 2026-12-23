import type { ComponentMeta } from '../lib/component-meta'

export const lightboxMeta = {
  component: 'Lightbox',
  whenNotToUse: [],
  aliases: ['gallery', 'image viewer', 'photo viewer', 'fslightbox'],
  example: '<Lightbox href={staticPath(`photos/${photo.file}`)} gallery="photos" caption={photo.title}><Photo photo={photo} class="rounded border" ratio="1x1" /></Lightbox>',
} satisfies ComponentMeta
