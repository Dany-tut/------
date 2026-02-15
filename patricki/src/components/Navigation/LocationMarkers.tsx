import { useAppStore } from '../../store/useAppStore'
import { useState } from 'react'

function LocationMarkers() {
  const { markers, selectedMarker, setSelectedMarker } = useAppStore()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  // Заглушка данных
  const defaultMarkers = [
    { id: '1', name: '1.1 Литер', position: [0, 0, 0] as [number, number, number] },
    { id: '2', name: 'Литер 2', position: [10, 0, 10] as [number, number, number] },
  ]

  const displayMarkers = markers.length > 0 ? markers : defaultMarkers

  return (
    <div className="absolute top-4 left-24 z-10">
      {/* Выпадающее меню для выбора меток */}
      <div className="relative">
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg text-sm font-medium text-gray-700 hover:bg-white transition-colors"
        >
          {selectedMarker ? selectedMarker.name : 'Выбрать локацию'}
          <span className="ml-2">▼</span>
        </button>

        {isDropdownOpen && (
          <div className="absolute top-full left-0 mt-2 bg-white rounded-lg shadow-xl min-w-[200px] z-20">
            {displayMarkers.map((marker) => (
              <button
                key={marker.id}
                onClick={() => {
                  setSelectedMarker(marker)
                  setIsDropdownOpen(false)
                }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 first:rounded-t-lg last:rounded-b-lg ${
                  selectedMarker?.id === marker.id ? 'bg-blue-50 text-blue-600' : ''
                }`}
              >
                {marker.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default LocationMarkers



















