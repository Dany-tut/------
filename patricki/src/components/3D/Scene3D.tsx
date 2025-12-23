import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Suspense } from 'react'
import BuildingModel from './BuildingModel'

function Scene3D() {
  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        style={{
          width: '100%',
          height: '100%',
        }}
      >
        <Suspense fallback={null}>
          {/* Освещение */}
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <directionalLight position={[-10, -10, -5]} intensity={0.5} />

          {/* Камера */}
          <PerspectiveCamera
            makeDefault
            position={[50, 50, 50]}
            fov={50}
          />

          {/* Управление камерой */}
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={20}
            maxDistance={200}
          />

          {/* 3D Модель зданий */}
          <BuildingModel />
        </Suspense>
      </Canvas>
    </div>
  )
}

export default Scene3D

