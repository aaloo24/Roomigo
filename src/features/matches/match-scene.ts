// The live 3D of the match moment: two keys fly in, touch, light up and hang together on one ring.
import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  TorusGeometry,
} from 'three'
import { Damp } from '../../lib/damp'
import { createKeyGeometry, createStage, gold, orange } from '../../lib/three-kit'

const FIELD_OF_VIEW = 30
const CAMERA_DISTANCE = 12
/** How far down the screen the keys meet. The page leaves this space free. */
const KEYS_AT = 0.165
const KEY_SIZE = 0.235
const CONFETTI = 90
const colours = ['#ff5a0a', '#ffb020', '#ffd76a', '#c86bd8', '#ef5da8', '#b9d65a', '#ffffff']

export interface MatchScene {
  look(x: number, y: number): void
  dispose(): void
}

type Options = { onTouch: () => void; onTooSlow: () => void }

type Piece = { x: number; y: number; z: number; vx: number; vy: number; a: number; b: number; wa: number; wb: number }

function throwConfetti(y: number): Piece[] {
  return Array.from({ length: CONFETTI }, () => {
    const angle = Math.random() * Math.PI * 2
    const speed = 2.2 + Math.random() * 5.2
    return {
      x: 0,
      y,
      z: (Math.random() - 0.3) * 2,
      vx: Math.cos(angle) * speed * 0.62,
      vy: Math.sin(angle) * speed * 0.8 + 2.6,
      a: Math.random() * 6,
      b: Math.random() * 6,
      wa: 2 + Math.random() * 5,
      wb: 1 + Math.random() * 4,
    }
  })
}

export function createMatchScene(canvas: HTMLCanvasElement, { onTouch, onTooSlow }: Options): MatchScene {
  let halfWidth = 1.6
  let halfHeight = 3
  let keysY = 0

  const flight = new Damp(-1, 6)
  const hang = new Damp(0, 9)
  const light = new Damp(0, 2.4)
  const turnX = new Damp(0, 6)
  const turnY = new Damp(0, 6)
  flight.target = 0

  let time = 0
  let touched = false
  let pieces: Piece[] = []

  const draw = (dt: number) => {
    time += dt
    for (const spring of [flight, hang, light, turnX, turnY]) spring.step(dt)
    if (!touched && flight.value > -0.035) {
      touched = true
      light.value = 1.6
      light.target = 0.62
      hang.target = 1
      pieces = throwConfetti(keysY)
      onTouch()
    }

    const away = -flight.value
    const swing = hang.value
    const sway = Math.sin(time * 1.7) * 0.09 * swing
    const start = away * (halfWidth + 1.6)
    left.rotation.set(0, -away * 7 + 0.25 * swing, -away * 1.5 + 0.42 * swing + sway + 0.1)
    left.position.set(-start + Math.sin(left.rotation.z) * 0.17 * swing, away * away * 1.1 - 0.02, 0.12)
    right.rotation.set(0, away * 7 - 0.25 * swing, away * 1.5 - 0.42 * swing + sway * 0.6 - 0.1)
    right.position.set(start + Math.sin(right.rotation.z) * 0.17 * swing, -away * away * 0.7 - 0.02, -0.12)
    ring.scale.setScalar(Math.max(0.001, swing * 0.5))
    ring.rotation.set(0.3, 0.5 + Math.sin(time) * 0.3, 0)
    pair.position.y = keysY - 0.05
    pair.scale.setScalar(1 + Math.max(0, light.value - 0.62) * 0.28)
    pair.rotation.set(turnY.value, turnX.value + Math.sin(time * 0.9) * 0.28 * swing, 0)
    glow.position.y = keysY
    glow.scale.setScalar(1.5 + light.value * 0.9)
    glowStrength.value = light.value * (1 + Math.sin(time * 2.2) * 0.07)

    if (!pieces.length) return
    confetti.visible = true
    const slow = Math.exp(-1.5 * dt)
    pieces.forEach((piece, index) => {
      piece.vx *= slow
      piece.vy = piece.vy * slow - 3.1 * dt
      piece.x += (piece.vx + Math.sin(time * 1.6 + piece.a) * 0.22) * dt
      piece.y += piece.vy * dt
      piece.a += piece.wa * dt
      piece.b += piece.wb * dt
      if (piece.y < -halfHeight - 0.3 && time < 9) {
        Object.assign(piece, { x: (Math.random() * 2 - 1) * halfWidth, y: halfHeight + 0.3, vx: 0, vy: -0.6 })
      }
      helper.position.set(piece.x, piece.y, piece.z)
      helper.rotation.set(piece.a, piece.b, piece.a * 0.4)
      helper.scale.setScalar(0.5 + (index % 8) * 0.09)
      helper.updateMatrix()
      confetti.setMatrixAt(index, helper.matrix)
    })
    confetti.instanceMatrix.needsUpdate = true
  }

  const stage = createStage(canvas, {
    fieldOfView: FIELD_OF_VIEW,
    distance: CAMERA_DISTANCE,
    sun: { color: '#ffe2c4', strength: 2.2, from: [-2, 5, 6] },
    onResize: (width, height) => {
      halfHeight = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180)) * CAMERA_DISTANCE
      halfWidth = (halfHeight * width) / height
      keysY = halfHeight * (1 - 2 * KEYS_AT)
    },
    draw,
    onTooSlow,
  })

  const keyGeometry = createKeyGeometry()
  const left = new Mesh(keyGeometry, orange())
  const right = new Mesh(keyGeometry, gold())
  left.scale.setScalar(KEY_SIZE)
  right.scale.setScalar(KEY_SIZE)
  const ring = new Mesh(new TorusGeometry(0.42, 0.05, 18, 60), gold())
  ring.position.y = 0.36
  const pair = new Group()
  pair.add(left, right, ring)

  const glowStrength = { value: 0 }
  const glow = new Mesh(
    new CircleGeometry(1, 48),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
      uniforms: { strength: glowStrength },
      vertexShader: `
        varying vec2 v;
        void main() {
          v = uv * 2. - 1.;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform float strength; varying vec2 v;
        void main() {
          float d = max(0., 1. - length(v));
          gl_FragColor = vec4(1., .42, .12, 1.) * d * d * d * strength;
        }`,
    }),
  )
  glow.position.z = -1.5

  const confetti = new InstancedMesh(
    new PlaneGeometry(0.17, 0.12),
    new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }),
    CONFETTI,
  )
  confetti.frustumCulled = false
  confetti.visible = false
  const helper = new Object3D()
  for (let i = 0; i < CONFETTI; i++) confetti.setColorAt(i, new Color(colours[i % colours.length]))

  stage.scene.add(pair, glow, confetti)
  stage.setRunning(true)

  return {
    look(x, y) {
      turnX.target = x * 0.6
      turnY.target = y * 0.35
    },
    dispose() {
      confetti.dispose()
      stage.dispose()
    },
  }
}
