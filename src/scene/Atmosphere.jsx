import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Sky dome — a large back-side sphere with a vertical gradient + drifting
// painterly noise. Colours come live from the blended mood palette.
export default function Atmosphere({ palette, mood }) {
  const matRef = useRef()

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTop: { value: new THREE.Color('#16223F') },
      uMid: { value: new THREE.Color('#3B5C7E') },
      uHorizon: { value: new THREE.Color('#E8A07A') },
      uTension: { value: 0 },
    }),
    []
  )

  useFrame((_, dt) => {
    uniforms.uTime.value += dt
    uniforms.uTop.value.copy(palette.skyTop)
    uniforms.uMid.value.copy(palette.skyMid)
    uniforms.uHorizon.value.copy(palette.skyHorizon)
    uniforms.uTension.value = mood.current.tension
  })

  return (
    <mesh scale={[120, 120, 120]}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={VERT}
        fragmentShader={FRAG}
      />
    </mesh>
  )
}

const VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform float uTime;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform float uTension;

  // cheap value noise
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(hash(i+vec2(0,0)), hash(i+vec2(1,0)), u.x),
               mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
  }

  void main() {
    float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
    // two-stop gradient: horizon -> mid -> top
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.5, h));
    col = mix(col, uTop, smoothstep(0.45, 1.0, h));

    // drifting painterly clouds, stronger when tense
    vec2 uv = vDir.xy * 2.0 + vec2(uTime * 0.015, uTime * 0.008);
    float n = noise(uv * 1.5) * 0.5 + noise(uv * 3.0) * 0.3;
    col += (n - 0.4) * (0.04 + uTension * 0.10);

    // subtle vignette toward zenith keeps focus low on the scene
    col *= 0.92 + 0.08 * h;
    gl_FragColor = vec4(col, 1.0);
  }
`
