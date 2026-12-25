import type { ComponentMeta } from '../lib/component-meta'

export const carouselMeta = {
  component: 'Carousel',
  whenNotToUse: [],
  aliases: ['slider', 'slideshow'],
  replaces: ['.carousel'],
  example: '<Carousel id="carousel-controls" interval={4000}>…</Carousel>',
  allowedClasses: ['carousel-fade'],
} satisfies ComponentMeta
