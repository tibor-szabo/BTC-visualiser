import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useBlockchainStore } from '../store/useBlockchainStore'
import { poolPalette } from '../config/pools'

const SLOTS = 4
const LIFE = 2.6 // seconds per stroke

// When a block is mined, a brush stroke in the mining pool's colours sweeps
// across the frame. We keep a small pool of stroke "slots" and reuse them so
// rapid blocks never allocate or stutter.
export default function BlockStrokes() {
  const { viewport } = useThree()

  const slots = useMemo(
    () =>
      new Array(SLOTS).fill(0).map(() => ({
        t: -1, // <0 = inactive
        mat: makeMaterial(),
      })),
    []
  )

  // claim a free slot on each new block
  useEffect(() => {
    const unsub = useBlockchainStore.subscribe((s, prev) => {
      if (s.blockEvent === prev.blockEvent) return
      const [from, to] = poolPalette(s.latestBlock || {})
      const slot = slots.find((sl) => sl.t < 0) || slots[0]
      slot.t = 0
      slot.mat.uniforms.uFrom.value.set(from)
      slot.mat.uniforms.uTo.value.set(to)
      slot.mat.uniforms.uAngle.value = (Math.random() - 0.5) * 0.5 + 0.3
      slot.mat.uniforms.uSeed.value = Math.random() * 10
    })
    return unsub
  }, [slots])

  useFrame((_, dt) => {
    for (const slot of slots) {
      if (slot.t < 0) continue
      slot.t += dt
      const p = slot.t / LIFE
      if (p >= 1) {
        slot.t = -1
        slot.mat.uniforms.uAlpha.value = 0
        continue
      }
      slot.mat.uniforms.uProgress.value = p
      // alpha envelope: quick rise, slow fall
      slot.mat.uniforms.uAlpha.value = Math.sin(Math.min(p, 1) * Math.PI) * 0.85
    }
  })

  // big planes parked in front of the peak, covering the frame
  const w = Math.max(viewport.width, 30)
  const h = Math.max(viewport.height, 18)

  return (
    <group position={[0, 0, 5]}>
      {slots.map((slot, i) => (
        <mesh key={i} material={slot.mat}>
          <planeGeometry args={[w * 1.6, h * 1.6]} />
        </mesh>
      ))}
    </group>
  )
}

function makeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uAlpha: { value: 0 },
      uAngle: { value: 0.3 },
      uSeed: { value: 0 },
      uFrom: { value: new THREE.Color('#F7931A') },
      uTo: { value: new THREE.Color('#FFD27A') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uProgress;
      uniform float uAlpha;
      uniform float uAngle;
      uniform float uSeed;
      uniform vec3 uFrom;
      uniform vec3 uTo;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
      }

      void main(){
        // rotate uv so the stroke travels at an angle
        vec2 c = vUv - 0.5;
        float ca = cos(uAngle), sa = sin(uAngle);
        vec2 r = vec2(c.x*ca - c.y*sa, c.x*sa + c.y*ca) + 0.5;

        // the leading edge sweeps from left to right with progress
        float head = uProgress * 1.4 - 0.2;
        // soft brush band that has already passed
        float band = smoothstep(head - 0.35, head, r.x) * (1.0 - smoothstep(head, head + 0.05, r.x));

        // painterly texture along the stroke
        float bristle = noise(vec2(r.x * 40.0 + uSeed, r.y * 8.0));
        band *= 0.6 + 0.4 * bristle;
        // ragged vertical falloff so it reads as a stroke not a wall
        band *= smoothstep(0.0, 0.25, r.y) * smoothstep(1.0, 0.75, r.y);

        vec3 col = mix(uFrom, uTo, r.x);
        float a = band * uAlpha;
        if (a < 0.002) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  })
}
