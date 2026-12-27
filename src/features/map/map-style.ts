import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'

export const STYLE = 'https://tiles.openfreemap.org/styles/positron'

const sourceOf = (layer: LayerSpecification) => ('source-layer' in layer ? layer['source-layer'] : undefined)

const isShown = (layer: LayerSpecification) =>
  sourceOf(layer) !== 'boundary' && !/country|state/.test(layer.id) && layer.type !== 'raster'

/** The plain grey map in our warm colours, with names in English letters only. */
export function warm(style: StyleSpecification): StyleSpecification {
  return {
    ...style,
    // No borders between countries or states, and no country names: rooms are found by area, and maps differ on borders.
    layers: style.layers.filter(isShown).map((layer) => {
      const source = sourceOf(layer)
      if (layer.type === 'background') return { ...layer, paint: { ...layer.paint, 'background-color': '#fdf4ee' } }
      if (layer.type === 'fill') {
        const colour =
          source === 'water'
            ? '#c9e2f0'
            : source === 'park' || source === 'landcover'
              ? '#dfeed3'
              : source === 'building'
                ? '#f3e2d8'
                : source === 'landuse'
                  ? '#faebe2'
                  : undefined
        return colour ? { ...layer, paint: { ...layer.paint, 'fill-color': colour } } : layer
      }
      if (layer.type === 'line' && source === 'waterway') {
        return { ...layer, paint: { ...layer.paint, 'line-color': '#c9e2f0' } }
      }
      if (layer.type === 'symbol' && layer.layout?.['text-field'] && source !== 'transportation_name') {
        return {
          ...layer,
          layout: { ...layer.layout, 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin']] },
          paint: { ...layer.paint, 'text-color': '#5c4a42', 'text-halo-color': '#fffaf7' },
        }
      }
      return layer
    }),
  }
}
