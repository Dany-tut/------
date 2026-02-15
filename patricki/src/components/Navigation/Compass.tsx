import { CompassDirection } from '../../types'

const DIRECTIONS: CompassDirection[] = ['С', 'З', 'В', 'Ю']

function Compass() {
  // TODO: Интеграция с реальным направлением камеры
  const currentDirection: CompassDirection = 'С'

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-full p-3 shadow-lg">
      <div className="relative w-16 h-16">
        {DIRECTIONS.map((direction, index) => {
          const angle = (index * 90) - 90 // Начинаем с Севера (верх)
          const isActive = direction === currentDirection
          
          return (
            <div
              key={direction}
              className={`absolute text-xs font-semibold ${
                isActive ? 'text-blue-600' : 'text-gray-600'
              }`}
              style={{
                top: '50%',
                left: '50%',
                transform: `translate(-50%, -50%) translate(${
                  Math.cos((angle * Math.PI) / 180) * 20
                }px, ${Math.sin((angle * Math.PI) / 180) * 20}px)`,
              }}
            >
              {direction}
            </div>
          )
        })}
        {/* Центральная точка */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-blue-600 rounded-full" />
      </div>
    </div>
  )
}

export default Compass



















