import { useAppStore } from '../../store/useAppStore'
import { ViewMode } from '../../types'

function ViewModeControls() {
  const { viewMode, setViewMode } = useAppStore()

  const controls = [
    { mode: 'eye' as ViewMode, icon: '👁️', label: 'Режим просмотра' },
    { mode: 'home' as ViewMode, icon: '🏠', label: 'Дом' },
    { mode: 'layers' as ViewMode, icon: '☰', label: 'Слои' },
  ]

  return (
    <div className="flex flex-col gap-2">
      {controls.map((control) => (
        <button
          key={control.mode}
          onClick={() => setViewMode(control.mode)}
          className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-lg transition-all ${
            viewMode === control.mode
              ? 'bg-green-500 text-white'
              : 'bg-gray-200/90 backdrop-blur-sm text-gray-700 hover:bg-gray-300/90'
          }`}
          title={control.label}
        >
          {control.icon}
        </button>
      ))}
    </div>
  )
}

export default ViewModeControls



















