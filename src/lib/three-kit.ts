// What the 3D scenes share: the house key, the light around it, and a stage that fits the canvas and keeps up speed.
import {
  BackSide,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  SphereGeometry,
  WebGLRenderer,
  type Material,
} from 'three'

function createLighting(renderer: WebGLRenderer) {
  const room = new Scene()
  room.add(
    new Mesh(
      new SphereGeometry(12, 24, 12),
      new MeshBasicMaterial({ color: new Color('#f3c3a4').multiplyScalar(0.7), side: BackSide }),
    ),
  )
  const panel = (x: number, y: number, z: number, w: number, h: number, color: string, strength: number) => {
    const mesh = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide }),
    )
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  panel(0, 9, 2, 9, 5, '#fff6ea', 6)
  panel(-8, 3, 5, 2.4, 8, '#ffffff', 6)
  panel(8, 1, 4, 1.6, 7, '#ffd2a8', 5)
  panel(0, -7, 3, 8, 3, '#a8441c', 0.8)
  panel(3, 2, -9, 6, 5, '#ffb48c', 2)
  panel(-4, -2, 8, 1, 6, '#5a2410', 0.6)
  const generator = new PMREMGenerator(renderer)
  const { texture } = generator.fromScene(room, 0.03)
  generator.dispose()
  disposeAll(room)
  return texture
}

// The head of the key is the house from the logo.
export function createKeyGeometry() {
  const s = new Shape()
  s.moveTo(-0.62, 0.1).lineTo(-0.62, 0.62).lineTo(-0.82, 0.62).quadraticCurveTo(-0.93, 0.66, -0.85, 0.78)
  s.lineTo(-0.1, 1.42).quadraticCurveTo(0, 1.5, 0.1, 1.42).lineTo(0.85, 0.78)
  s.quadraticCurveTo(0.93, 0.66, 0.82, 0.62).lineTo(0.62, 0.62).lineTo(0.62, 0.1).quadraticCurveTo(0.62, 0, 0.52, 0)
  s.lineTo(0.17, 0).lineTo(0.17, -1.62).lineTo(0, -1.8).lineTo(-0.17, -1.62).lineTo(-0.17, -1.5).lineTo(-0.46, -1.5)
  s.lineTo(-0.46, -1.24).lineTo(-0.17, -1.24).lineTo(-0.17, -1.02).lineTo(-0.38, -1.02).lineTo(-0.38, -0.78)
  s.lineTo(-0.17, -0.78).lineTo(-0.17, 0).lineTo(-0.52, 0).quadraticCurveTo(-0.62, 0, -0.62, 0.1)
  const door = new Path()
  door.moveTo(-0.24, 0.22).lineTo(-0.24, 0.58).quadraticCurveTo(-0.24, 0.82, 0, 0.82)
  door.quadraticCurveTo(0.24, 0.82, 0.24, 0.58).lineTo(0.24, 0.22).closePath()
  s.holes.push(door)
  const geometry = new ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.055,
    bevelThickness: 0.06,
    bevelSegments: 5,
    curveSegments: 14,
  })
  geometry.translate(0, 0, -0.08)
  return geometry
}

export const orange = () =>
  new MeshPhysicalMaterial({ color: '#ff5208', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.14 })
export const gold = () =>
  new MeshPhysicalMaterial({ color: '#ffc468', roughness: 0.28, metalness: 0.72, clearcoat: 0.5 })

function disposeAll(scene: Scene) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    ;(object.material as Material).dispose()
  })
}

type StageOptions = {
  fieldOfView: number
  distance: number
  sun: { color: string; strength: number; from: [number, number, number] }
  /** Runs before the camera is updated for a new size. */
  onResize: (width: number, height: number) => void
  draw: (seconds: number) => void
  /** Called when even the lowest sharpness is too slow for this device. */
  onTooSlow: () => void
}

export function createStage(canvas: HTMLCanvasElement, options: StageOptions) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  renderer.toneMapping = NeutralToneMapping

  const scene = new Scene()
  const camera = new PerspectiveCamera(options.fieldOfView, 1, 0.1, 60)
  camera.position.z = options.distance
  const environment = createLighting(renderer)
  scene.environment = environment
  scene.environmentIntensity = 0.7
  const sun = new DirectionalLight(options.sun.color, options.sun.strength)
  sun.position.set(...options.sun.from)
  scene.add(sun)

  let width = 0
  let height = 0
  let sharpness = Math.min(window.devicePixelRatio || 1, 2)
  const applySize = () => {
    renderer.setPixelRatio(sharpness)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    options.onResize(width, height)
    camera.updateProjectionMatrix()
  }
  const resizeObserver = new ResizeObserver(([entry]) => {
    const box = entry?.contentRect
    if (!box?.width || !box.height || (box.width === width && box.height === height)) return
    width = box.width
    height = box.height
    applySize()
  })
  resizeObserver.observe(canvas)

  // On a device that can't keep up, lower the sharpness first and give up on live 3D only after that.
  let frames = 0
  let elapsed = 0
  let slowWindows = 0
  const watchSpeed = (seconds: number) => {
    if (seconds > 0.25) return // the tab was in the background
    elapsed += seconds
    if (++frames < 50) return
    const average = elapsed / frames
    frames = elapsed = 0
    if (average > 0.0195 && sharpness > 1) {
      sharpness = Math.max(1, sharpness - 0.35)
      applySize()
    } else if (average > 0.05 && ++slowWindows === 2) {
      options.onTooSlow()
    }
  }

  let request = 0
  let last = 0
  const loop = (now: number) => {
    request = requestAnimationFrame(loop)
    const seconds = last ? (now - last) / 1000 : 1 / 60
    last = now
    if (!width) return
    watchSpeed(seconds)
    options.draw(Math.min(seconds, 0.05))
    renderer.render(scene, camera)
  }

  return {
    scene,
    camera,
    setRunning(running: boolean) {
      cancelAnimationFrame(request)
      last = 0
      if (running) request = requestAnimationFrame(loop)
    },
    dispose() {
      cancelAnimationFrame(request)
      resizeObserver.disconnect()
      environment.dispose()
      disposeAll(scene)
      renderer.dispose()
    },
  }
}
