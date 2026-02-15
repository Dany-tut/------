import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Mesh } from 'three'

// Временная заглушка для 3D модели зданий
// В будущем здесь будет загрузка реальной 3D модели
function BuildingModel() {
  const meshRef = useRef<Mesh>(null)

  useFrame(() => {
    // Анимация или обновления кадра
  })

  return (
    <group>
      {/* Заглушка - простой куб для тестирования */}
      <mesh ref={meshRef} position={[0, 0, 0]}>
        <boxGeometry args={[10, 10, 10]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>
      
      {/* Здесь будут добавлены реальные модели зданий */}
    </group>
  )
}

export default BuildingModel



















