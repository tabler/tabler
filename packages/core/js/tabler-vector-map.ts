// The vector map ships as its own bundle, so pages without a map do not carry
// it. Importing it starts every vector map in the markup; to create one from
// code, import `VectorMap` from `@tabler/core/vector-map`. The maps themselves
// are separate files in `dist/js/maps/`.
import './src/vector-map'

export { default as VectorMap } from './src/vector-map'
export type { VectorMapConfig, VectorMapConfigInput, VectorMapData, VectorMapLine, VectorMapMarker, VectorMapRegion, VectorMapTooltipItem } from './src/vector-map'
