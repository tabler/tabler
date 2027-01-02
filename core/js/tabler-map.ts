// The map component ships as its own bundle, so pages without a map do not
// carry it. Importing it starts every map in the markup; to create a map from
// code, import `MapView` from `@tabler/core/map`.
import './src/map'

export { default as MapView } from './src/map'
export type { MapConfig, MapConfigInput, MapInstance, MapLibrary, MapMarkerInstance } from './src/map'
