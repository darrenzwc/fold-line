import { Component, useEffect, useLayoutEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import type { Landmark } from '../landmarks'
import { distance, elevation, eyeY, eyeZ, fieldOfView, floorPoint, makeTerrain, relief, sheetHeight, sheetU, terraceUniforms, tilt } from './terrain'
import vertexShader from './paper.vert?raw'
import fragmentShader from './paper.frag?raw'

type AtlasProps = { landmarks: Landmark[]; onReadyChange: (ready: boolean) => void }

function Mark({ landmark, aspect, height }: { landmark: Landmark; aspect: number; height: number }) {
  const { u, v, kind, diameter } = landmark
  const floor = floorPoint(u, v, aspect)
  const atlasU = sheetU(u, aspect)
  const z = relief(elevation(atlasU, v), atlasU, v) + 0.045
  const rayFraction = 1 - z / eyeZ
  const pixelSize = sheetHeight * (1 + floor.y * Math.sin(tilt) / distance) * rayFraction / height
  const r = diameter * pixelSize / 2
  const color = kind === 'target' ? '#ac4329' : kind === 'start' ? '#582d45' : '#968573'
  return (
    <group position={[floor.x * rayFraction, eyeY + (floor.y - eyeY) * rayFraction, z]} rotation={[tilt, 0, 0]}>
      <mesh>
        <circleGeometry args={[kind === 'target' ? r * 0.37 : r, kind === 'nearby' ? 4 : 48]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {kind === 'target' && (
        <mesh>
          <ringGeometry args={[r - 1.7 * pixelSize, r, 64]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

function Sheet({ landmarks, onReadyChange }: AtlasProps) {
  const { camera, gl, size, invalidate } = useThree()
  const aspect = size.width / size.height
  const terrain = useMemo(() => makeTerrain(aspect), [aspect])
  const uniforms = useMemo(() => ({
    ...terraceUniforms, pixelRatio: { value: gl.getPixelRatio() },
  }), [gl, size])

  useLayoutEffect(() => {
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
  }, [camera])

  useEffect(() => () => terrain.dispose(), [terrain])
  useEffect(() => {
    const canvas = gl.domElement
    const lost = (event: Event) => {
      event.preventDefault()
      onReadyChange(false)
    }
    const restored = () => invalidate()
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [gl, invalidate, onReadyChange])

  return (
    <>
      <mesh geometry={terrain} onAfterRender={() => onReadyChange(true)}>
        <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} toneMapped={false} />
      </mesh>
      {landmarks.map(point => <Mark key={point.name} landmark={point} aspect={aspect} height={size.height} />)}
    </>
  )
}

// The printed sheet beneath the canvas is the same terrain, for readers
// running without WebGL. The equation stays a native HTML field in both views.
class CanvasBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function Atlas(props: AtlasProps) {
  return (
    <CanvasBoundary onFailure={() => props.onReadyChange(false)}>
      <Canvas
        camera={{ fov: fieldOfView, position: [0, eyeY, eyeZ], near: 1, far: 80 }}
        frameloop="demand"
        dpr={[1, 2]}
        gl={{ alpha: false, antialias: true, powerPreference: 'low-power' }}
      >
        <Sheet {...props} />
      </Canvas>
    </CanvasBoundary>
  )
}
