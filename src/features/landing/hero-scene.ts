// The live 3D in the hero: two house keys, and the couple when their picture is available.
import {
  BackSide,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { Damp } from './damp'

const PICTURE_RATIO = 1272 / 1140
const VIEW_HEIGHT = 4
const CAMERA_DISTANCE = 11.4
const FIELD_OF_VIEW = 22

export interface HeroScene {
  look(x: number, y: number): void
  spin(): void
  setRunning(running: boolean): void
  dispose(): void
}

interface Options {
  art?: { picture: string; depth: string }
  /** Called when even the lowest sharpness is too slow for this device. */
  onTooSlow(): void
}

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
function createKeyGeometry() {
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

// The picture is wrapped over its own depth, so turning it moves faces, hands and shoulders by different amounts.
async function createCouple({ picture, depth }: NonNullable<Options['art']>) {
  const loader = new TextureLoader()
  const [map, dep] = await Promise.all([loader.loadAsync(picture), loader.loadAsync(depth)])
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  dep.minFilter = LinearFilter
  dep.generateMipmaps = false
  const uniforms = {
    map: { value: map },
    dep: { value: dep },
    breath: { value: 0 },
    sway: { value: 0 },
    light: { value: new Vector3() },
  }
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    toneMapped: false,
    vertexShader: `
      uniform sampler2D dep; uniform float breath, sway;
      varying vec2 v; varying float d;
      void main() {
        v = uv; d = texture2D(dep, uv).r;
        vec3 p = position; float up = uv.y * uv.y;
        p.z += (d - .45) * .62 + breath * .02 * uv.y;
        p.y += breath * up * .022;
        p.x += sway * up * .05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 light;
      varying vec2 v; varying float d;
      void main() {
        vec4 c = texture2D(map, v);
        if (c.a < .004) discard;
        float g = (v.x - .5) * light.x + (v.y - .5) * light.y;
        c.rgb *= 1. + g * .16 + (d - .45) * light.z * .05;
        gl_FragColor = c;
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(VIEW_HEIGHT * PICTURE_RATIO, VIEW_HEIGHT, 150, 134), material)
  return { mesh, uniforms, dispose: () => [map, dep].forEach((t) => t.dispose()) }
}

function disposeAll(scene: Scene) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    ;(object.material as Material).dispose()
  })
}

export async function createHeroScene(canvas: HTMLCanvasElement, { art, onTooSlow }: Options): Promise<HeroScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  renderer.toneMapping = NeutralToneMapping

  let couple: Awaited<ReturnType<typeof createCouple>> | undefined
  try {
    couple = art && (await createCouple(art))
  } catch (error) {
    renderer.dispose()
    throw error
  }

  const scene = new Scene()
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50)
  camera.position.z = CAMERA_DISTANCE
  const environment = createLighting(renderer)
  scene.environment = environment
  scene.environmentIntensity = 0.7
  const sun = new DirectionalLight('#fff3e2', 1.9)
  sun.position.set(-3, 5, 6)
  scene.add(sun)

  const rig = new Group()
  if (couple) rig.add(couple.mesh)
  scene.add(rig)

  const keyGeometry = createKeyGeometry()
  const orangeKey = new Mesh(
    keyGeometry,
    new MeshPhysicalMaterial({ color: '#ff5208', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.14 }),
  )
  const goldKey = new Mesh(
    keyGeometry,
    new MeshPhysicalMaterial({ color: '#ffc468', roughness: 0.28, metalness: 0.72, clearcoat: 0.5 }),
  )
  scene.add(orangeKey, goldKey)

  // Beside the couple the keys are small. On their own they are the picture.
  const layout = couple
    ? {
        orange: { x: 1.58, y: 1.36, z: 0.7, size: 0.205, tilt: -0.42 },
        gold: { x: -1.62, y: 0.95, z: 1, size: 0.14, tilt: 0.5 },
      }
    : {
        orange: { x: 0.62, y: 0.3, z: 0.3, size: 0.82, tilt: -0.3 },
        gold: { x: -0.95, y: -0.15, z: -0.3, size: 0.6, tilt: 0.38 },
      }

  let width = 0
  let height = 0
  let sharpness = Math.min(window.devicePixelRatio || 1, 2)
  const applySize = () => {
    renderer.setPixelRatio(sharpness)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const visible = 2 * Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180)) * CAMERA_DISTANCE
    camera.zoom = visible / Math.max(VIEW_HEIGHT * 1.012, (VIEW_HEIGHT * PICTURE_RATIO) / camera.aspect)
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
      onTooSlow()
    }
  }

  const turnX = new Damp(0, 6.5)
  const turnY = new Damp(0, 6.5)
  const spin = new Damp(0, 3.2)
  const pop = new Damp(0, 7)
  pop.target = 1
  spin.target = Math.PI * 2

  let time = 0
  const draw = (dt: number) => {
    time += dt
    for (const spring of [turnX, turnY, spin, pop]) spring.step(dt)
    const x = turnX.value
    const y = turnY.value
    const idle = Math.sin(time * 0.62) * 0.055

    if (couple) {
      rig.rotation.set(x + Math.sin(time * 0.47 + 1) * 0.018, y + idle, 0)
      rig.position.x = (y + idle) * 0.35
      couple.uniforms.breath.value = Math.sin(time * 1.35)
      couple.uniforms.sway.value = Math.sin(time * 0.7 + 0.6) + turnY.velocity * 0.5
      couple.uniforms.light.value.set(y * 5 + idle * 3, 0.3 - x * 5, 1)
    }

    const float = Math.sin(time * 1.1) * 0.06
    const { orange, gold } = layout
    orangeKey.position.set(orange.x + y * 0.9, orange.y + float - x * 1.2, orange.z)
    orangeKey.scale.setScalar(orange.size * pop.value)
    orangeKey.rotation.set(
      0.12 + x,
      spin.value + Math.sin(time * 0.8) * 0.5 + y * 1.4,
      orange.tilt + Math.sin(time * 0.9) * 0.05,
    )
    goldKey.position.set(gold.x + y * 1.1, gold.y - float * 1.3 - x * 1.6, gold.z)
    goldKey.scale.setScalar(gold.size * pop.value)
    goldKey.rotation.set(0.1, -spin.value + Math.sin(time * 0.7 + 2) * 0.6 - y, gold.tilt)
    renderer.render(scene, camera)
  }

  let request = 0
  let last = 0
  const loop = (now: number) => {
    request = requestAnimationFrame(loop)
    const seconds = last ? (now - last) / 1000 : 1 / 60
    last = now
    if (!width) return
    watchSpeed(seconds)
    draw(Math.min(seconds, 0.05))
  }

  return {
    look(x, y) {
      turnY.target = x * 0.3
      turnX.target = y * 0.13
    },
    spin() {
      spin.target += Math.PI * 2
    },
    setRunning(running) {
      cancelAnimationFrame(request)
      last = 0
      if (running) request = requestAnimationFrame(loop)
    },
    dispose() {
      cancelAnimationFrame(request)
      resizeObserver.disconnect()
      couple?.dispose()
      environment.dispose()
      disposeAll(scene)
      renderer.dispose()
    },
  }
}
