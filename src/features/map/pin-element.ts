import './map.css'

/** A label with a point under it. With a description it is a button, and without one it is only a mark on the map. */
export function pinElement(text: string, description?: string, look: 'room' | 'person' | 'place' = 'room') {
  const element = document.createElement(description ? 'button' : 'div')
  element.className = `map-pin map-pin-${look}`
  if (description) {
    element.setAttribute('type', 'button')
    element.setAttribute('aria-label', description)
  }
  const label = document.createElement('span')
  label.textContent = text
  element.append(label)
  return element
}
