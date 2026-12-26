// The live 3D in the hero: two house keys, and the couple when their picture is available.
import { Group, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import { Damp } from '../../lib/damp'
import { createKeyGeometry, createStage, gold as goldMaterial, orange as orangeMaterial } from '../../lib/three-kit'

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

export async function createHeroScene(canvas: HTMLCanvasElement, { art, onTooSlow }: Options): Promise<HeroScene> {
  const couple = art && (await createCouple(art))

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
  }

  const stage = createStage(canvas, {
    fieldOfView: FIELD_OF_VIEW,
    distance: CAMERA_DISTANCE,
    sun: { color: '#fff3e2', strength: 1.9, from: [-3, 5, 6] },
    onResize: (width, height) => {
      const visible = 2 * Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180)) * CAMERA_DISTANCE
      stage.camera.zoom = visible / Math.max(VIEW_HEIGHT * 1.012, (VIEW_HEIGHT * PICTURE_RATIO * height) / width)
    },
    draw,
    onTooSlow,
  })
  const rig = new Group()
  if (couple) rig.add(couple.mesh)
  const keyGeometry = createKeyGeometry()
  const orangeKey = new Mesh(keyGeometry, orangeMaterial())
  const goldKey = new Mesh(keyGeometry, goldMaterial())
  stage.scene.add(rig, orangeKey, goldKey)

  return {
    look(x, y) {
      turnY.target = x * 0.3
      turnX.target = y * 0.13
    },
    spin() {
      spin.target += Math.PI * 2
    },
    setRunning: stage.setRunning,
    dispose() {
      couple?.dispose()
      stage.dispose()
    },
  }
}
