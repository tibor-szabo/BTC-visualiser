import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FEE_RAMP } from '../config/palettes'

// Unconfirmed transactions — glowing motes that gather and queue at the base.
// Count tracks mempool fullness; agitation tracks tension; colour tracks fees.
export default function Mempool({ mood, count = 1400 }) {
  const matRef = useRef()

  const { geometry } = useMemo(() => buildCloud(count), [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uActive: { value: 0 },
      uTotal: { value: count },
      uTension: { value: 0 },
      uFeeHeat: { value: 0 },
      uLow: { value: FEE_RAMP.low.clone() },
      uMid: { value: FEE_RAMP.mid.clone() },
      uHigh: { value: FEE_RAMP.high.clone() },
      uSize: { value: 18 },
    }),
    [count]
  )

  useFrame((state, dt) => {
    uniforms.uTime.value += dt
    const m = mood.current
    // target active count from activity, eased via the material itself
    const target = m.activity * count
    uniforms.uActive.value += (target - uniforms.uActive.value) * Math.min(1, dt * 2)
    uniforms.uTension.value = m.tension
    uniforms.uFeeHeat.value = m.feeHeat
    uniforms.uSize.value = 18 * state.gl.getPixelRatio()
  })

  return (
    <points geometry={geometry} position={[0, -2.6, 0]}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={VERT}
        fragmentShader={FRAG}
      />
    </points>
  )
}

function buildCloud(count) {
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 3)
  const indices = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    // gather on a ring/skirt around the base; denser low and inward
    const angle = Math.random() * Math.PI * 2
    const radius = 3.0 + Math.pow(Math.random(), 0.6) * 4.5
    const y = Math.pow(Math.random(), 1.5) * 1.6
    positions[i * 3 + 0] = Math.cos(angle) * radius
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = Math.sin(angle) * radius

    seeds[i * 3 + 0] = Math.random()
    seeds[i * 3 + 1] = Math.random()
    seeds[i * 3 + 2] = Math.random()
    indices[i] = i
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3))
  geometry.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1))
  return { geometry }
}

const VERT = /* glsl */ `
  precision highp float;
  attribute vec3 aSeed;
  attribute float aIndex;
  uniform float uTime;
  uniform float uActive;
  uniform float uTension;
  uniform float uSize;
  varying float vAlpha;
  varying float vHeat;

  void main() {
    // activation: particles below the active threshold fade in
    float on = clamp(uActive - aIndex, 0.0, 1.0);

    vec3 pos = position;
    float t = uTime + aSeed.x * 100.0;
    // slow orbital drift + bobbing; agitation rises with tension
    float agitate = 0.15 + uTension * 0.6;
    pos.x += sin(t * (0.3 + aSeed.y) ) * agitate;
    pos.z += cos(t * (0.25 + aSeed.z)) * agitate;
    pos.y += sin(t * 0.8 + aSeed.x * 6.28) * (0.1 + uTension * 0.25);

    vHeat = aSeed.y;
    vAlpha = on * (0.5 + 0.5 * sin(t * 2.0 + aSeed.z * 6.28));

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uSize * on * (300.0 / -mv.z) * (0.6 + aSeed.x * 0.8);
    gl_Position = projectionMatrix * mv;
  }
`

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uHigh;
  uniform float uFeeHeat;
  varying float vAlpha;
  varying float vHeat;

  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;
    float glow = smoothstep(0.5, 0.0, r);

    float heat = clamp(uFeeHeat + (vHeat - 0.5) * 0.4, 0.0, 1.0);
    vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.5, heat));
    col = mix(col, uHigh, smoothstep(0.5, 1.0, heat));

    gl_FragColor = vec4(col, glow * vAlpha * 0.9);
  }
`
